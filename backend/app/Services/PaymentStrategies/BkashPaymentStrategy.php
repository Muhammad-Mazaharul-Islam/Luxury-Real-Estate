<?php

namespace App\Services\PaymentStrategies;

use App\Models\Payment;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Cache;

/**
 * bKash Payment Strategy
 * Implements PaymentStrategyInterface for bKash payments
 */
class BkashPaymentStrategy implements PaymentStrategyInterface
{
    private string $baseUrl;
    private string $appKey;
    private string $appSecret;
    private string $username;
    private string $password;

    public function __construct()
    {
        $this->baseUrl = config('services.bkash.base_url');
        $this->appKey = config('services.bkash.app_key');
        $this->appSecret = config('services.bkash.app_secret');
        $this->username = config('services.bkash.username');
        $this->password = config('services.bkash.password');
    }

    /**
     * Process payment using bKash
     */
    public function processPayment(Payment $payment, array $paymentData): array
    {
        try {
            // Get access token
            $token = $this->getAccessToken();
            if (!$token) {
                throw new \Exception('Failed to obtain bKash access token');
            }

            // Create payment
            $response = Http::withHeaders([
                'Authorization' => "Bearer {$token}",
                'X-APP-Key' => $this->appKey,
                'Content-Type' => 'application/json'
            ])->post($this->baseUrl . '/checkout/payment/create', [
                'amount' => $payment->amount,
                'currency' => 'BDT', // bKash only supports BDT
                'intent' => 'sale',
                'merchantInvoiceNumber' => $payment->transaction_id,
                'callbackURL' => $paymentData['callback_url'] ?? config('app.url') . '/api/bkash/callback'
            ]);

            $responseData = $response->json();

            if ($response->successful() && $responseData['statusCode'] === '0000') {
                // Update payment with bKash payment ID
                $payment->update([
                    'external_transaction_id' => $responseData['paymentID'],
                    'status' => Payment::STATUS_PENDING,
                    'metadata' => [
                        'bkash_payment_id' => $responseData['paymentID'],
                        'create_time' => $responseData['createTime'] ?? null
                    ]
                ]);

                return [
                    'success' => true,
                    'payment_id' => $responseData['paymentID'],
                    'bkash_url' => $responseData['bkashURL'],
                    'status' => 'pending'
                ];
            } else {
                throw new \Exception($responseData['statusMessage'] ?? 'bKash payment creation failed');
            }

        } catch (\Exception $e) {
            Log::error('bKash payment failed', [
                'payment_id' => $payment->id,
                'error' => $e->getMessage()
            ]);

            $payment->markAsFailed($e->getMessage());

            return [
                'success' => false,
                'error' => $e->getMessage()
            ];
        }
    }

    /**
     * Process refund using bKash
     */
    public function processRefund(Payment $payment, float $amount = null, string $reason = null): array
    {
        try {
            $refundAmount = $amount ?? $payment->refundable_amount;
            $token = $this->getAccessToken();
            
            if (!$token) {
                throw new \Exception('Failed to obtain bKash access token');
            }

            $response = Http::withHeaders([
                'Authorization' => "Bearer {$token}",
                'X-APP-Key' => $this->appKey,
                'Content-Type' => 'application/json'
            ])->post($this->baseUrl . '/checkout/payment/refund', [
                'paymentID' => $payment->external_transaction_id,
                'amount' => $refundAmount,
                'trxID' => $payment->metadata['bkash_trx_id'] ?? '',
                'sku' => 'booking_refund',
                'reason' => $reason ?? 'Customer requested refund'
            ]);

            $responseData = $response->json();

            if ($response->successful() && $responseData['statusCode'] === '0000') {
                // Update payment record
                $payment->processRefund($refundAmount, $reason);

                return [
                    'success' => true,
                    'refund_id' => $responseData['refundTrxID'],
                    'refund_amount' => $refundAmount,
                    'status' => 'completed'
                ];
            } else {
                throw new \Exception($responseData['statusMessage'] ?? 'bKash refund failed');
            }

        } catch (\Exception $e) {
            Log::error('bKash refund failed', [
                'payment_id' => $payment->id,
                'error' => $e->getMessage()
            ]);

            return [
                'success' => false,
                'error' => $e->getMessage()
            ];
        }
    }

    /**
     * Verify payment status with bKash
     */
    public function verifyPayment(Payment $payment): array
    {
        try {
            $token = $this->getAccessToken();
            if (!$token) {
                throw new \Exception('Failed to obtain bKash access token');
            }

            $response = Http::withHeaders([
                'Authorization' => "Bearer {$token}",
                'X-APP-Key' => $this->appKey,
                'Content-Type' => 'application/json'
            ])->post($this->baseUrl . '/checkout/payment/query', [
                'paymentID' => $payment->external_transaction_id
            ]);

            $responseData = $response->json();

            if ($response->successful() && isset($responseData['transactionStatus'])) {
                $status = $this->mapBkashStatus($responseData['transactionStatus']);
                
                // Update payment status if different
                if ($payment->status !== $status) {
                    if ($status === Payment::STATUS_COMPLETED) {
                        $payment->markAsCompleted($responseData['trxID'], [
                            'bkash_trx_id' => $responseData['trxID'],
                            'customer_msisdn' => $responseData['customerMsisdn'] ?? null,
                            'completion_time' => $responseData['completedTime'] ?? null
                        ]);
                    } elseif ($status === Payment::STATUS_FAILED) {
                        $payment->markAsFailed('Payment verification failed');
                    }
                }

                return [
                    'success' => true,
                    'status' => $status,
                    'transaction_data' => $responseData
                ];
            } else {
                throw new \Exception('Failed to query bKash payment status');
            }

        } catch (\Exception $e) {
            Log::error('bKash payment verification failed', [
                'payment_id' => $payment->id,
                'error' => $e->getMessage()
            ]);

            return [
                'success' => false,
                'error' => $e->getMessage()
            ];
        }
    }

    /**
     * Handle bKash webhook/callback
     */
    public function handleWebhook(array $payload): array
    {
        try {
            // bKash typically sends callbacks via URL parameters
            $paymentId = $payload['paymentID'] ?? null;
            $status = $payload['status'] ?? null;
            
            if (!$paymentId) {
                throw new \Exception('Missing payment ID in callback');
            }

            $payment = Payment::where('external_transaction_id', $paymentId)->first();
            
            if (!$payment) {
                Log::warning('bKash callback for unknown payment', ['payment_id' => $paymentId]);
                return ['success' => false, 'error' => 'Payment not found'];
            }

            // Verify payment status
            $verification = $this->verifyPayment($payment);
            
            return [
                'success' => true,
                'payment_id' => $paymentId,
                'verification' => $verification
            ];

        } catch (\Exception $e) {
            Log::error('bKash webhook handling failed', [
                'error' => $e->getMessage()
            ]);

            return [
                'success' => false,
                'error' => $e->getMessage()
            ];
        }
    }

    /**
     * Get available payment methods for bKash
     */
    public function getAvailablePaymentMethods(): array
    {
        return [
            Payment::METHOD_MOBILE => [
                'name' => 'bKash Mobile Payment',
                'description' => 'Pay using your bKash mobile wallet'
            ]
        ];
    }

    /**
     * Get supported currencies for bKash
     */
    public function getSupportedCurrencies(): array
    {
        return ['BDT']; // bKash only supports Bangladeshi Taka
    }

    /**
     * Calculate bKash processing fee
     */
    public function calculateProcessingFee(float $amount): float
    {
        // bKash charges different rates based on transaction type
        // For merchant payments: 1.85% of transaction amount
        return $amount * 0.0185;
    }

    /**
     * Get bKash access token with caching
     */
    private function getAccessToken(): ?string
    {
        return Cache::remember('bkash_access_token', 3500, function () {
            try {
                $response = Http::withHeaders([
                    'Content-Type' => 'application/json',
                    'Accept' => 'application/json',
                    'username' => $this->username,
                    'password' => $this->password
                ])->post($this->baseUrl . '/checkout/token/grant', [
                    'app_key' => $this->appKey,
                    'app_secret' => $this->appSecret
                ]);

                $data = $response->json();

                if ($response->successful() && isset($data['id_token'])) {
                    return $data['id_token'];
                }

                Log::error('bKash token generation failed', ['response' => $data]);
                return null;

            } catch (\Exception $e) {
                Log::error('bKash token request failed', ['error' => $e->getMessage()]);
                return null;
            }
        });
    }

    /**
     * Map bKash transaction status to internal status
     */
    private function mapBkashStatus(string $bkashStatus): string
    {
        switch (strtolower($bkashStatus)) {
            case 'completed':
                return Payment::STATUS_COMPLETED;
            case 'initiated':
                return Payment::STATUS_PENDING;
            case 'authorized':
                return Payment::STATUS_PROCESSING;
            case 'cancelled':
                return Payment::STATUS_CANCELLED;
            case 'failed':
            default:
                return Payment::STATUS_FAILED;
        }
    }
}
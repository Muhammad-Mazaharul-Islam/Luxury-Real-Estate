<?php

namespace App\Services\PaymentStrategies;

use App\Models\Payment;
use Stripe\Stripe;
use Stripe\PaymentIntent;
use Stripe\Refund;
use Stripe\Webhook;
use Illuminate\Support\Facades\Log;

/**
 * Stripe Payment Strategy
 * Implements PaymentStrategyInterface for Stripe payments
 */
class StripePaymentStrategy implements PaymentStrategyInterface
{
    public function __construct()
    {
        Stripe::setApiKey(config('services.stripe.secret'));
    }

    /**
     * Process payment using Stripe
     */
    public function processPayment(Payment $payment, array $paymentData): array
    {
        try {
            // Create or retrieve payment intent
            $paymentIntent = PaymentIntent::create([
                'amount' => $payment->amount * 100, // Convert to cents
                'currency' => strtolower($payment->currency),
                'payment_method' => $paymentData['payment_method_id'] ?? null,
                'confirmation_method' => 'manual',
                'confirm' => true,
                'return_url' => $paymentData['return_url'] ?? config('app.url') . '/payment/return',
                'metadata' => [
                    'booking_id' => $payment->booking_id,
                    'payment_id' => $payment->id,
                    'user_id' => $payment->user_id
                ]
            ]);

            // Update payment with Stripe payment intent ID
            $payment->update([
                'payment_intent_id' => $paymentIntent->id,
                'external_transaction_id' => $paymentIntent->id,
                'status' => $this->mapStripeStatus($paymentIntent->status)
            ]);

            return [
                'success' => true,
                'payment_intent' => $paymentIntent,
                'client_secret' => $paymentIntent->client_secret,
                'status' => $paymentIntent->status,
                'requires_action' => $paymentIntent->status === 'requires_action'
            ];

        } catch (\Exception $e) {
            Log::error('Stripe payment failed', [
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
     * Process refund using Stripe
     */
    public function processRefund(Payment $payment, float $amount = null, string $reason = null): array
    {
        try {
            $refundAmount = $amount ?? $payment->refundable_amount;
            
            $refund = Refund::create([
                'payment_intent' => $payment->payment_intent_id,
                'amount' => $refundAmount * 100, // Convert to cents
                'reason' => $reason ?? 'requested_by_customer',
                'metadata' => [
                    'payment_id' => $payment->id,
                    'booking_id' => $payment->booking_id
                ]
            ]);

            // Update payment record
            $payment->processRefund($refundAmount, $reason);

            return [
                'success' => true,
                'refund_id' => $refund->id,
                'refund_amount' => $refundAmount,
                'status' => $refund->status
            ];

        } catch (\Exception $e) {
            Log::error('Stripe refund failed', [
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
     * Verify payment status with Stripe
     */
    public function verifyPayment(Payment $payment): array
    {
        try {
            $paymentIntent = PaymentIntent::retrieve($payment->payment_intent_id);
            
            $status = $this->mapStripeStatus($paymentIntent->status);
            
            // Update payment status if different
            if ($payment->status !== $status) {
                if ($status === Payment::STATUS_COMPLETED) {
                    $payment->markAsCompleted($paymentIntent->id);
                } elseif ($status === Payment::STATUS_FAILED) {
                    $payment->markAsFailed($paymentIntent->last_payment_error->message ?? 'Payment failed');
                }
            }

            return [
                'success' => true,
                'status' => $status,
                'payment_intent' => $paymentIntent
            ];

        } catch (\Exception $e) {
            Log::error('Stripe payment verification failed', [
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
     * Handle Stripe webhook
     */
    public function handleWebhook(array $payload): array
    {
        try {
            $sig = $_SERVER['HTTP_STRIPE_SIGNATURE'] ?? '';
            $event = Webhook::constructEvent(
                json_encode($payload),
                $sig,
                config('services.stripe.webhook.secret')
            );

            switch ($event->type) {
                case 'payment_intent.succeeded':
                    $this->handlePaymentIntentSucceeded($event->data->object);
                    break;

                case 'payment_intent.payment_failed':
                    $this->handlePaymentIntentFailed($event->data->object);
                    break;

                case 'charge.dispute.created':
                    $this->handleChargeDispute($event->data->object);
                    break;

                default:
                    Log::info('Unhandled Stripe webhook event', ['type' => $event->type]);
            }

            return [
                'success' => true,
                'event_type' => $event->type
            ];

        } catch (\Exception $e) {
            Log::error('Stripe webhook handling failed', [
                'error' => $e->getMessage()
            ]);

            return [
                'success' => false,
                'error' => $e->getMessage()
            ];
        }
    }

    /**
     * Get available payment methods for Stripe
     */
    public function getAvailablePaymentMethods(): array
    {
        return [
            Payment::METHOD_CARD => [
                'name' => 'Credit/Debit Card',
                'types' => ['visa', 'mastercard', 'amex', 'discover']
            ]
        ];
    }

    /**
     * Get supported currencies for Stripe
     */
    public function getSupportedCurrencies(): array
    {
        return ['USD', 'EUR', 'GBP', 'CAD', 'AUD', 'JPY', 'SGD'];
    }

    /**
     * Calculate Stripe processing fee
     */
    public function calculateProcessingFee(float $amount): float
    {
        // Stripe charges 2.9% + $0.30 per transaction
        return ($amount * 0.029) + 0.30;
    }

    /**
     * Map Stripe status to internal status
     */
    private function mapStripeStatus(string $stripeStatus): string
    {
        switch ($stripeStatus) {
            case 'succeeded':
                return Payment::STATUS_COMPLETED;
            case 'processing':
                return Payment::STATUS_PROCESSING;
            case 'requires_payment_method':
            case 'requires_confirmation':
            case 'requires_action':
                return Payment::STATUS_PENDING;
            case 'canceled':
                return Payment::STATUS_CANCELLED;
            default:
                return Payment::STATUS_FAILED;
        }
    }

    /**
     * Handle successful payment intent
     */
    private function handlePaymentIntentSucceeded($paymentIntent): void
    {
        $payment = Payment::where('payment_intent_id', $paymentIntent->id)->first();
        
        if ($payment) {
            $payment->markAsCompleted($paymentIntent->id, [
                'stripe_charge_id' => $paymentIntent->charges->data[0]->id ?? null,
                'stripe_payment_method' => $paymentIntent->payment_method ?? null
            ]);
        }
    }

    /**
     * Handle failed payment intent
     */
    private function handlePaymentIntentFailed($paymentIntent): void
    {
        $payment = Payment::where('payment_intent_id', $paymentIntent->id)->first();
        
        if ($payment) {
            $payment->markAsFailed(
                $paymentIntent->last_payment_error->message ?? 'Payment failed'
            );
        }
    }

    /**
     * Handle charge dispute
     */
    private function handleChargeDispute($dispute): void
    {
        // Log dispute for manual review
        Log::warning('Stripe charge dispute created', [
            'dispute_id' => $dispute->id,
            'charge_id' => $dispute->charge,
            'amount' => $dispute->amount,
            'reason' => $dispute->reason
        ]);

        // Find payment and mark for review
        $payment = Payment::whereHas('metadata', function ($query) use ($dispute) {
            $query->where('stripe_charge_id', $dispute->charge);
        })->first();

        if ($payment) {
            $metadata = $payment->metadata ?? [];
            $metadata['dispute_id'] = $dispute->id;
            $metadata['dispute_reason'] = $dispute->reason;
            $metadata['dispute_status'] = 'under_review';
            
            $payment->update(['metadata' => $metadata]);
        }
    }
}
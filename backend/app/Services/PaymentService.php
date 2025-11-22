<?php

namespace App\Services;

use App\Models\Payment;
use App\Models\Booking;
use App\Services\PaymentStrategies\PaymentStrategyInterface;
use App\Services\PaymentStrategies\StripePaymentStrategy;
use App\Services\PaymentStrategies\BkashPaymentStrategy;
use Illuminate\Support\Facades\Log;

/**
 * Payment Service implementing Strategy Pattern
 * This is one of the core OOP design patterns required by the project
 */
class PaymentService
{
    private PaymentStrategyInterface $strategy;

    /**
     * Set payment strategy based on provider
     */
    public function setStrategy(string $provider): self
    {
        $this->strategy = $this->createStrategy($provider);
        return $this;
    }

    /**
     * Factory method to create payment strategies
     */
    private function createStrategy(string $provider): PaymentStrategyInterface
    {
        switch ($provider) {
            case Payment::PROVIDER_STRIPE:
                return new StripePaymentStrategy();
            
            case Payment::PROVIDER_BKASH:
                return new BkashPaymentStrategy();
            
            default:
                throw new \InvalidArgumentException("Unsupported payment provider: {$provider}");
        }
    }

    /**
     * Process payment using selected strategy
     */
    public function processPayment(Booking $booking, array $paymentData): array
    {
        try {
            Log::info('Processing payment', [
                'booking_id' => $booking->id,
                'provider' => $paymentData['provider'],
                'amount' => $booking->total_amount
            ]);

            // Create payment record
            $payment = Payment::createPayment([
                'booking_id' => $booking->id,
                'user_id' => $booking->user_id,
                'amount' => $booking->total_amount,
                'payment_provider' => $paymentData['provider'],
                'payment_method' => $paymentData['method'] ?? Payment::METHOD_CARD,
                'status' => Payment::STATUS_PENDING
            ]);

            // Set strategy and process payment
            $this->setStrategy($paymentData['provider']);
            
            $result = $this->strategy->processPayment($payment, $paymentData);

            Log::info('Payment processing result', [
                'payment_id' => $payment->id,
                'success' => $result['success'],
                'status' => $result['status'] ?? null
            ]);

            return $result;

        } catch (\Exception $e) {
            Log::error('Payment processing failed', [
                'booking_id' => $booking->id,
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString()
            ]);

            throw $e;
        }
    }

    /**
     * Process refund using selected strategy
     */
    public function processRefund(Payment $payment, float $amount = null, string $reason = null): array
    {
        try {
            Log::info('Processing refund', [
                'payment_id' => $payment->id,
                'amount' => $amount,
                'reason' => $reason
            ]);

            if (!$payment->canBeRefunded()) {
                throw new \InvalidArgumentException('Payment cannot be refunded');
            }

            $this->setStrategy($payment->payment_provider);
            
            $result = $this->strategy->processRefund($payment, $amount, $reason);

            Log::info('Refund processing result', [
                'payment_id' => $payment->id,
                'success' => $result['success'],
                'refund_amount' => $result['refund_amount'] ?? null
            ]);

            return $result;

        } catch (\Exception $e) {
            Log::error('Refund processing failed', [
                'payment_id' => $payment->id,
                'error' => $e->getMessage()
            ]);

            throw $e;
        }
    }

    /**
     * Verify payment status using selected strategy
     */
    public function verifyPayment(Payment $payment): array
    {
        try {
            $this->setStrategy($payment->payment_provider);
            return $this->strategy->verifyPayment($payment);

        } catch (\Exception $e) {
            Log::error('Payment verification failed', [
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
     * Handle webhook from payment provider
     */
    public function handleWebhook(string $provider, array $payload): array
    {
        try {
            Log::info('Handling webhook', [
                'provider' => $provider,
                'event_type' => $payload['type'] ?? $payload['eventType'] ?? 'unknown'
            ]);

            $this->setStrategy($provider);
            
            $result = $this->strategy->handleWebhook($payload);

            Log::info('Webhook handled successfully', [
                'provider' => $provider,
                'result' => $result
            ]);

            return $result;

        } catch (\Exception $e) {
            Log::error('Webhook handling failed', [
                'provider' => $provider,
                'error' => $e->getMessage()
            ]);

            throw $e;
        }
    }

    /**
     * Get payment methods available for a provider
     */
    public function getAvailablePaymentMethods(string $provider): array
    {
        $this->setStrategy($provider);
        return $this->strategy->getAvailablePaymentMethods();
    }

    /**
     * Get supported currencies for a provider
     */
    public function getSupportedCurrencies(string $provider): array
    {
        $this->setStrategy($provider);
        return $this->strategy->getSupportedCurrencies();
    }

    /**
     * Calculate processing fee for a provider
     */
    public function calculateProcessingFee(string $provider, float $amount): float
    {
        $this->setStrategy($provider);
        return $this->strategy->calculateProcessingFee($amount);
    }

    /**
     * Get payment statistics for dashboard
     */
    public function getPaymentStats(array $filters = []): array
    {
        $query = Payment::query();

        // Apply filters
        if (isset($filters['date_from'])) {
            $query->where('created_at', '>=', $filters['date_from']);
        }

        if (isset($filters['date_to'])) {
            $query->where('created_at', '<=', $filters['date_to']);
        }

        if (isset($filters['provider'])) {
            $query->where('payment_provider', $filters['provider']);
        }

        if (isset($filters['status'])) {
            $query->where('status', $filters['status']);
        }

        // Get basic stats
        $totalPayments = $query->count();
        $totalAmount = $query->completed()->sum('amount');
        $successfulPayments = $query->completed()->count();
        $failedPayments = $query->failed()->count();

        // Success rate
        $successRate = $totalPayments > 0 ? ($successfulPayments / $totalPayments) * 100 : 0;

        // Average transaction value
        $avgTransactionValue = $successfulPayments > 0 ? $totalAmount / $successfulPayments : 0;

        // Payment methods breakdown
        $paymentMethods = Payment::selectRaw('payment_method, COUNT(*) as count, SUM(amount) as total_amount')
            ->completed()
            ->groupBy('payment_method')
            ->get()
            ->keyBy('payment_method')
            ->toArray();

        // Provider breakdown
        $providers = Payment::selectRaw('payment_provider, COUNT(*) as count, SUM(amount) as total_amount')
            ->completed()
            ->groupBy('payment_provider')
            ->get()
            ->keyBy('payment_provider')
            ->toArray();

        return [
            'total_payments' => $totalPayments,
            'successful_payments' => $successfulPayments,
            'failed_payments' => $failedPayments,
            'total_amount' => $totalAmount,
            'success_rate' => round($successRate, 2),
            'avg_transaction_value' => round($avgTransactionValue, 2),
            'payment_methods' => $paymentMethods,
            'providers' => $providers
        ];
    }

    /**
     * Get payment trends for analytics
     */
    public function getPaymentTrends(int $days = 30): array
    {
        $startDate = now()->subDays($days);
        
        $dailyStats = Payment::selectRaw('DATE(created_at) as date, COUNT(*) as count, SUM(amount) as total_amount')
            ->where('created_at', '>=', $startDate)
            ->completed()
            ->groupBy('date')
            ->orderBy('date')
            ->get();

        return $dailyStats->map(function ($stat) {
            return [
                'date' => $stat->date,
                'count' => $stat->count,
                'total_amount' => $stat->total_amount
            ];
        })->toArray();
    }
}
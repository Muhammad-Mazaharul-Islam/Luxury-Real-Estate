<?php

namespace App\Services\PaymentStrategies;

use App\Models\Payment;

/**
 * Payment Strategy Interface
 * Implements the Strategy Pattern for different payment providers
 */
interface PaymentStrategyInterface
{
    /**
     * Process payment transaction
     */
    public function processPayment(Payment $payment, array $paymentData): array;

    /**
     * Process refund transaction
     */
    public function processRefund(Payment $payment, float $amount = null, string $reason = null): array;

    /**
     * Verify payment status
     */
    public function verifyPayment(Payment $payment): array;

    /**
     * Handle webhook from payment provider
     */
    public function handleWebhook(array $payload): array;

    /**
     * Get available payment methods
     */
    public function getAvailablePaymentMethods(): array;

    /**
     * Get supported currencies
     */
    public function getSupportedCurrencies(): array;

    /**
     * Calculate processing fee
     */
    public function calculateProcessingFee(float $amount): float;
}
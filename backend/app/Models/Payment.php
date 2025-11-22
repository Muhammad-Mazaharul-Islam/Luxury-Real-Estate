<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Builder;

class Payment extends Model
{
    use HasFactory, HasUuids;

    /**
     * The attributes that are mass assignable.
     */
    protected $fillable = [
        'booking_id',
        'user_id',
        'amount',
        'currency',
        'payment_method',
        'payment_provider',
        'transaction_id',
        'external_transaction_id',
        'status',
        'payment_intent_id',
        'refund_amount',
        'refunded_at',
        'failure_reason',
        'metadata'
    ];

    /**
     * The attributes that should be cast.
     */
    protected $casts = [
        'amount' => 'decimal:2',
        'refund_amount' => 'decimal:2',
        'refunded_at' => 'datetime',
        'metadata' => 'array'
    ];

    const STATUS_PENDING = 'pending';
    const STATUS_PROCESSING = 'processing';
    const STATUS_COMPLETED = 'completed';
    const STATUS_FAILED = 'failed';
    const STATUS_CANCELLED = 'cancelled';
    const STATUS_REFUNDED = 'refunded';
    const STATUS_PARTIALLY_REFUNDED = 'partially_refunded';

    const STATUSES = [
        self::STATUS_PENDING => 'Pending',
        self::STATUS_PROCESSING => 'Processing',
        self::STATUS_COMPLETED => 'Completed',
        self::STATUS_FAILED => 'Failed',
        self::STATUS_CANCELLED => 'Cancelled',
        self::STATUS_REFUNDED => 'Refunded',
        self::STATUS_PARTIALLY_REFUNDED => 'Partially Refunded'
    ];

    const PROVIDER_STRIPE = 'stripe';
    const PROVIDER_BKASH = 'bkash';

    const PROVIDERS = [
        self::PROVIDER_STRIPE => 'Stripe',
        self::PROVIDER_BKASH => 'bKash'
    ];

    const METHOD_CARD = 'card';
    const METHOD_MOBILE = 'mobile';
    const METHOD_BANK = 'bank';

    const METHODS = [
        self::METHOD_CARD => 'Credit/Debit Card',
        self::METHOD_MOBILE => 'Mobile Payment',
        self::METHOD_BANK => 'Bank Transfer'
    ];

    /**
     * Boot the model
     */
    protected static function boot()
    {
        parent::boot();

        static::creating(function ($payment) {
            // Generate transaction ID if not provided
            if (!$payment->transaction_id) {
                $payment->transaction_id = 'TXN_' . strtoupper(uniqid());
            }

            // Set default currency
            if (!$payment->currency) {
                $payment->currency = config('app.currency', 'USD');
            }
        });

        static::updated(function ($payment) {
            // Update booking status when payment is completed
            if ($payment->isDirty('status') && $payment->status === self::STATUS_COMPLETED) {
                $payment->booking->update(['status' => Booking::STATUS_PAID]);
            }

            // Update booking status when payment fails
            if ($payment->isDirty('status') && $payment->status === self::STATUS_FAILED) {
                $payment->booking->update(['status' => Booking::STATUS_PENDING]);
            }
        });
    }

    /**
     * Get the booking this payment belongs to
     */
    public function booking(): BelongsTo
    {
        return $this->belongsTo(Booking::class);
    }

    /**
     * Get the user who made the payment
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /**
     * Scope for successful payments
     */
    public function scopeCompleted(Builder $query): Builder
    {
        return $query->where('status', self::STATUS_COMPLETED);
    }

    /**
     * Scope for failed payments
     */
    public function scopeFailed(Builder $query): Builder
    {
        return $query->where('status', self::STATUS_FAILED);
    }

    /**
     * Scope for pending payments
     */
    public function scopePending(Builder $query): Builder
    {
        return $query->where('status', self::STATUS_PENDING);
    }

    /**
     * Scope for payments by provider
     */
    public function scopeByProvider(Builder $query, string $provider): Builder
    {
        return $query->where('payment_provider', $provider);
    }

    /**
     * Scope for payments by method
     */
    public function scopeByMethod(Builder $query, string $method): Builder
    {
        return $query->where('payment_method', $method);
    }

    /**
     * Get formatted amount
     */
    public function getFormattedAmountAttribute(): string
    {
        return $this->currency . ' ' . number_format($this->amount, 2);
    }

    /**
     * Get formatted status
     */
    public function getFormattedStatusAttribute(): string
    {
        return self::STATUSES[$this->status] ?? 'Unknown';
    }

    /**
     * Get formatted provider
     */
    public function getFormattedProviderAttribute(): string
    {
        return self::PROVIDERS[$this->payment_provider] ?? $this->payment_provider;
    }

    /**
     * Get formatted method
     */
    public function getFormattedMethodAttribute(): string
    {
        return self::METHODS[$this->payment_method] ?? $this->payment_method;
    }

    /**
     * Check if payment is successful
     */
    public function isCompleted(): bool
    {
        return $this->status === self::STATUS_COMPLETED;
    }

    /**
     * Check if payment has failed
     */
    public function hasFailed(): bool
    {
        return $this->status === self::STATUS_FAILED;
    }

    /**
     * Check if payment is pending
     */
    public function isPending(): bool
    {
        return in_array($this->status, [self::STATUS_PENDING, self::STATUS_PROCESSING]);
    }

    /**
     * Check if payment can be refunded
     */
    public function canBeRefunded(): bool
    {
        if (!$this->isCompleted()) {
            return false;
        }

        if ($this->status === self::STATUS_REFUNDED) {
            return false;
        }

        // Check refund window (e.g., 30 days)
        $refundWindow = config('payment.refund_window_days', 30);
        return $this->created_at->gt(now()->subDays($refundWindow));
    }

    /**
     * Get refundable amount
     */
    public function getRefundableAmountAttribute(): float
    {
        if (!$this->canBeRefunded()) {
            return 0;
        }

        return $this->amount - ($this->refund_amount ?? 0);
    }

    /**
     * Check if payment is fully refunded
     */
    public function isFullyRefunded(): bool
    {
        return $this->status === self::STATUS_REFUNDED;
    }

    /**
     * Check if payment is partially refunded
     */
    public function isPartiallyRefunded(): bool
    {
        return $this->status === self::STATUS_PARTIALLY_REFUNDED;
    }

    /**
     * Get payment gateway configuration based on provider
     */
    public function getGatewayConfig(): array
    {
        switch ($this->payment_provider) {
            case self::PROVIDER_STRIPE:
                return [
                    'secret_key' => config('services.stripe.secret'),
                    'public_key' => config('services.stripe.key'),
                    'webhook_secret' => config('services.stripe.webhook.secret')
                ];
            
            case self::PROVIDER_BKASH:
                return [
                    'app_key' => config('services.bkash.app_key'),
                    'app_secret' => config('services.bkash.app_secret'),
                    'username' => config('services.bkash.username'),
                    'password' => config('services.bkash.password'),
                    'base_url' => config('services.bkash.base_url')
                ];
            
            default:
                return [];
        }
    }

    /**
     * Create payment record with proper validation
     */
    public static function createPayment(array $data): self
    {
        // Validate required fields
        $requiredFields = ['booking_id', 'user_id', 'amount', 'payment_provider'];
        foreach ($requiredFields as $field) {
            if (!isset($data[$field])) {
                throw new \InvalidArgumentException("Field {$field} is required");
            }
        }

        // Set default values
        $data['status'] = $data['status'] ?? self::STATUS_PENDING;
        $data['currency'] = $data['currency'] ?? config('app.currency', 'USD');

        return self::create($data);
    }

    /**
     * Mark payment as completed
     */
    public function markAsCompleted(string $externalTransactionId = null, array $metadata = []): bool
    {
        $updateData = [
            'status' => self::STATUS_COMPLETED
        ];

        if ($externalTransactionId) {
            $updateData['external_transaction_id'] = $externalTransactionId;
        }

        if (!empty($metadata)) {
            $updateData['metadata'] = array_merge($this->metadata ?? [], $metadata);
        }

        return $this->update($updateData);
    }

    /**
     * Mark payment as failed
     */
    public function markAsFailed(string $reason = null, array $metadata = []): bool
    {
        $updateData = [
            'status' => self::STATUS_FAILED,
            'failure_reason' => $reason
        ];

        if (!empty($metadata)) {
            $updateData['metadata'] = array_merge($this->metadata ?? [], $metadata);
        }

        return $this->update($updateData);
    }

    /**
     * Process refund
     */
    public function processRefund(float $amount = null, string $reason = null): bool
    {
        $refundAmount = $amount ?? $this->refundable_amount;

        if ($refundAmount <= 0 || $refundAmount > $this->refundable_amount) {
            throw new \InvalidArgumentException('Invalid refund amount');
        }

        $newRefundAmount = ($this->refund_amount ?? 0) + $refundAmount;
        $isFullRefund = $newRefundAmount >= $this->amount;

        $updateData = [
            'refund_amount' => $newRefundAmount,
            'refunded_at' => now(),
            'status' => $isFullRefund ? self::STATUS_REFUNDED : self::STATUS_PARTIALLY_REFUNDED
        ];

        if ($reason) {
            $metadata = $this->metadata ?? [];
            $metadata['refund_reason'] = $reason;
            $updateData['metadata'] = $metadata;
        }

        return $this->update($updateData);
    }
}
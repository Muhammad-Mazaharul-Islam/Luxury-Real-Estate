<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Database\Eloquent\Builder;
use Carbon\Carbon;

class Booking extends Model
{
    use HasFactory, HasUuids;

    /**
     * The attributes that are mass assignable.
     */
    protected $fillable = [
        'property_id',
        'user_id',
        'booking_date',
        'booking_time',
        'duration_minutes',
        'status',
        'total_amount',
        'booking_fee',
        'notes',
        'cancellation_reason',
        'cancelled_at',
        'confirmed_at'
    ];

    /**
     * The attributes that should be cast.
     */
    protected $casts = [
        'booking_date' => 'date',
        'booking_time' => 'datetime',
        'total_amount' => 'decimal:2',
        'booking_fee' => 'decimal:2',
        'duration_minutes' => 'integer',
        'cancelled_at' => 'datetime',
        'confirmed_at' => 'datetime'
    ];

    const STATUS_PENDING = 'pending';
    const STATUS_CONFIRMED = 'confirmed';
    const STATUS_PAID = 'paid';
    const STATUS_COMPLETED = 'completed';
    const STATUS_CANCELLED = 'cancelled';
    const STATUS_NO_SHOW = 'no_show';

    const STATUSES = [
        self::STATUS_PENDING => 'Pending',
        self::STATUS_CONFIRMED => 'Confirmed',
        self::STATUS_PAID => 'Paid',
        self::STATUS_COMPLETED => 'Completed',
        self::STATUS_CANCELLED => 'Cancelled',
        self::STATUS_NO_SHOW => 'No Show'
    ];

    /**
     * Boot the model
     */
    protected static function boot()
    {
        parent::boot();

        static::creating(function ($booking) {
            // Set default booking fee if not provided
            if (!$booking->booking_fee) {
                $booking->booking_fee = config('booking.default_fee', 50.00);
            }

            // Calculate total amount
            if (!$booking->total_amount) {
                $booking->total_amount = $booking->booking_fee;
            }
        });

        static::updating(function ($booking) {
            // Set confirmed_at timestamp when status changes to confirmed
            if ($booking->isDirty('status') && $booking->status === self::STATUS_CONFIRMED) {
                $booking->confirmed_at = now();
            }

            // Set cancelled_at timestamp when status changes to cancelled
            if ($booking->isDirty('status') && $booking->status === self::STATUS_CANCELLED) {
                $booking->cancelled_at = now();
            }
        });
    }

    /**
     * Get the property being booked
     */
    public function property(): BelongsTo
    {
        return $this->belongsTo(Property::class);
    }

    /**
     * Get the user who made the booking
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /**
     * Get all payments for this booking
     */
    public function payments(): HasMany
    {
        return $this->hasMany(Payment::class);
    }

    /**
     * Get the successful payment
     */
    public function successfulPayment(): HasOne
    {
        return $this->hasOne(Payment::class)->where('status', 'completed');
    }

    /**
     * Scope for pending bookings
     */
    public function scopePending(Builder $query): Builder
    {
        return $query->where('status', self::STATUS_PENDING);
    }

    /**
     * Scope for confirmed bookings
     */
    public function scopeConfirmed(Builder $query): Builder
    {
        return $query->where('status', self::STATUS_CONFIRMED);
    }

    /**
     * Scope for paid bookings
     */
    public function scopePaid(Builder $query): Builder
    {
        return $query->where('status', self::STATUS_PAID);
    }

    /**
     * Scope for active bookings (not cancelled)
     */
    public function scopeActive(Builder $query): Builder
    {
        return $query->whereNotIn('status', [self::STATUS_CANCELLED, self::STATUS_NO_SHOW]);
    }

    /**
     * Scope for upcoming bookings
     */
    public function scopeUpcoming(Builder $query): Builder
    {
        return $query->where('booking_date', '>=', Carbon::today())
                    ->active();
    }

    /**
     * Scope for past bookings
     */
    public function scopePast(Builder $query): Builder
    {
        return $query->where('booking_date', '<', Carbon::today());
    }

    /**
     * Scope for bookings on a specific date
     */
    public function scopeOnDate(Builder $query, Carbon $date): Builder
    {
        return $query->whereDate('booking_date', $date);
    }

    /**
     * Scope for bookings in date range
     */
    public function scopeDateRange(Builder $query, Carbon $start, Carbon $end): Builder
    {
        return $query->whereBetween('booking_date', [$start, $end]);
    }

    /**
     * Get formatted status
     */
    public function getFormattedStatusAttribute(): string
    {
        return self::STATUSES[$this->status] ?? 'Unknown';
    }

    /**
     * Get formatted total amount
     */
    public function getFormattedTotalAmountAttribute(): string
    {
        return '$' . number_format($this->total_amount, 2);
    }

    /**
     * Check if booking can be cancelled
     */
    public function canBeCancelled(): bool
    {
        if (in_array($this->status, [self::STATUS_CANCELLED, self::STATUS_COMPLETED, self::STATUS_NO_SHOW])) {
            return false;
        }

        // Check if booking is within cancellation window (e.g., 24 hours)
        $cancellationWindow = config('booking.cancellation_window_hours', 24);
        $cancellationDeadline = Carbon::parse($this->booking_date . ' ' . $this->booking_time)
            ->subHours($cancellationWindow);

        return now()->lt($cancellationDeadline);
    }

    /**
     * Check if booking can be rescheduled
     */
    public function canBeRescheduled(): bool
    {
        if (in_array($this->status, [self::STATUS_CANCELLED, self::STATUS_COMPLETED, self::STATUS_NO_SHOW])) {
            return false;
        }

        // Check if booking is within rescheduling window (e.g., 48 hours)
        $reschedulingWindow = config('booking.rescheduling_window_hours', 48);
        $reschedulingDeadline = Carbon::parse($this->booking_date . ' ' . $this->booking_time)
            ->subHours($reschedulingWindow);

        return now()->lt($reschedulingDeadline);
    }

    /**
     * Check if booking has been paid
     */
    public function isPaid(): bool
    {
        return in_array($this->status, [self::STATUS_PAID, self::STATUS_COMPLETED]) ||
               $this->successfulPayment()->exists();
    }

    /**
     * Get booking end time
     */
    public function getEndTimeAttribute(): Carbon
    {
        return Carbon::parse($this->booking_date . ' ' . $this->booking_time)
            ->addMinutes($this->duration_minutes ?? 60);
    }

    /**
     * Check if booking is today
     */
    public function isToday(): bool
    {
        return $this->booking_date->isToday();
    }

    /**
     * Check if booking is upcoming
     */
    public function isUpcoming(): bool
    {
        $bookingDateTime = Carbon::parse($this->booking_date . ' ' . $this->booking_time);
        return $bookingDateTime->isFuture();
    }

    /**
     * Check if booking time slot conflicts with existing bookings
     */
    public static function hasConflict(string $propertyId, Carbon $date, Carbon $time, int $duration, ?string $excludeBookingId = null): bool
    {
        $startTime = $time;
        $endTime = $time->copy()->addMinutes($duration);

        $query = self::where('property_id', $propertyId)
            ->where('booking_date', $date->toDateString())
            ->active();

        if ($excludeBookingId) {
            $query->where('id', '!=', $excludeBookingId);
        }

        return $query->where(function ($q) use ($startTime, $endTime) {
            $q->where(function ($subQ) use ($startTime, $endTime) {
                // Check if start time falls within existing booking
                $subQ->where('booking_time', '<=', $startTime)
                     ->whereRaw('DATE_ADD(booking_time, INTERVAL COALESCE(duration_minutes, 60) MINUTE) > ?', [$startTime]);
            })->orWhere(function ($subQ) use ($startTime, $endTime) {
                // Check if end time falls within existing booking
                $subQ->where('booking_time', '<', $endTime)
                     ->whereRaw('DATE_ADD(booking_time, INTERVAL COALESCE(duration_minutes, 60) MINUTE) >= ?', [$endTime]);
            })->orWhere(function ($subQ) use ($startTime, $endTime) {
                // Check if new booking encompasses existing booking
                $subQ->where('booking_time', '>=', $startTime)
                     ->where('booking_time', '<', $endTime);
            });
        })->exists();
    }

    /**
     * Get available time slots for a property on a specific date
     */
    public static function getAvailableSlots(string $propertyId, Carbon $date): array
    {
        $availableSlots = [];
        $workingHours = config('booking.working_hours', ['start' => '09:00', 'end' => '18:00']);
        $slotDuration = config('booking.slot_duration_minutes', 60);
        
        $startTime = Carbon::createFromFormat('Y-m-d H:i', $date->format('Y-m-d') . ' ' . $workingHours['start']);
        $endTime = Carbon::createFromFormat('Y-m-d H:i', $date->format('Y-m-d') . ' ' . $workingHours['end']);

        while ($startTime->lt($endTime)) {
            if (!self::hasConflict($propertyId, $date, $startTime, $slotDuration)) {
                $availableSlots[] = [
                    'time' => $startTime->format('H:i'),
                    'formatted_time' => $startTime->format('g:i A'),
                    'available' => true
                ];
            }
            
            $startTime->addMinutes($slotDuration);
        }

        return $availableSlots;
    }
}
<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Booking;
use App\Models\Property;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class BookingController extends Controller
{
    /**
     * Display a listing of user's bookings
     */
    public function index(Request $request): JsonResponse
    {
        try {
            $user = $request->user();
            
            $query = Booking::with(['property', 'user'])
                ->where('user_id', $user->id);

            // Filter by status if provided
            if ($request->filled('status')) {
                $query->where('status', $request->status);
            }

            // Filter by date range
            if ($request->filled('from_date')) {
                $query->whereDate('booking_date', '>=', $request->from_date);
            }

            if ($request->filled('to_date')) {
                $query->whereDate('booking_date', '<=', $request->to_date);
            }

            $bookings = $query->orderBy('booking_date', 'desc')
                             ->paginate($request->get('per_page', 15));

            return response()->json([
                'success' => true,
                'data' => $bookings
            ]);

        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Failed to fetch bookings',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Store a new booking
     */
    public function store(Request $request): JsonResponse
    {
        try {
            $validated = $request->validate([
                'property_id' => 'required|exists:properties,id',
                'booking_date' => 'required|date|after:today',
                'booking_time' => 'required|date_format:H:i',
                'booking_type' => 'required|in:viewing,consultation,tour',
                'notes' => 'nullable|string|max:500',
                'contact_phone' => 'required|string|max:20',
                'preferred_contact_method' => 'required|in:phone,email,whatsapp'
            ]);

            $user = $request->user();
            $property = Property::findOrFail($validated['property_id']);

            // Check if property is available for booking
            if ($property->status !== 'active') {
                return response()->json([
                    'success' => false,
                    'message' => 'Property is not available for booking'
                ], 400);
            }

            // Check for existing booking at the same time
            $existingBooking = Booking::where('property_id', $validated['property_id'])
                ->whereDate('booking_date', $validated['booking_date'])
                ->whereTime('booking_time', $validated['booking_time'])
                ->whereIn('status', ['confirmed', 'pending'])
                ->first();

            if ($existingBooking) {
                return response()->json([
                    'success' => false,
                    'message' => 'This time slot is already booked. Please choose a different time.'
                ], 409);
            }

            // Check if user has reached daily booking limit
            $dailyBookingCount = Booking::where('user_id', $user->id)
                ->whereDate('booking_date', $validated['booking_date'])
                ->whereIn('status', ['confirmed', 'pending'])
                ->count();

            if ($dailyBookingCount >= 3) {
                return response()->json([
                    'success' => false,
                    'message' => 'You have reached the maximum number of bookings for this day (3).'
                ], 429);
            }

            DB::beginTransaction();

            $booking = Booking::create([
                'user_id' => $user->id,
                'property_id' => $validated['property_id'],
                'booking_date' => $validated['booking_date'],
                'booking_time' => $validated['booking_time'],
                'booking_type' => $validated['booking_type'],
                'status' => 'pending',
                'notes' => $validated['notes'] ?? null,
                'contact_phone' => $validated['contact_phone'],
                'preferred_contact_method' => $validated['preferred_contact_method'],
                'booking_reference' => $this->generateBookingReference()
            ]);

            DB::commit();

            // TODO: Send confirmation email/SMS

            return response()->json([
                'success' => true,
                'message' => 'Booking created successfully',
                'data' => $booking->load(['property', 'user'])
            ], 201);

        } catch (ValidationException $e) {
            return response()->json([
                'success' => false,
                'message' => 'Validation failed',
                'errors' => $e->errors()
            ], 422);

        } catch (\Exception $e) {
            DB::rollBack();
            
            return response()->json([
                'success' => false,
                'message' => 'Failed to create booking',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Display the specified booking
     */
    public function show(Request $request, string $id): JsonResponse
    {
        try {
            $user = $request->user();
            
            $booking = Booking::with(['property', 'user'])
                ->where('id', $id)
                ->where('user_id', $user->id)
                ->firstOrFail();

            return response()->json([
                'success' => true,
                'data' => $booking
            ]);

        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Booking not found',
                'error' => $e->getMessage()
            ], 404);
        }
    }

    /**
     * Update booking status or details
     */
    public function update(Request $request, string $id): JsonResponse
    {
        try {
            $validated = $request->validate([
                'booking_date' => 'sometimes|date|after:today',
                'booking_time' => 'sometimes|date_format:H:i',
                'notes' => 'sometimes|nullable|string|max:500',
                'contact_phone' => 'sometimes|string|max:20',
                'preferred_contact_method' => 'sometimes|in:phone,email,whatsapp'
            ]);

            $user = $request->user();
            
            $booking = Booking::where('id', $id)
                ->where('user_id', $user->id)
                ->firstOrFail();

            // Check if booking can be modified
            if ($booking->status === 'completed' || $booking->status === 'cancelled') {
                return response()->json([
                    'success' => false,
                    'message' => 'Cannot modify a completed or cancelled booking'
                ], 400);
            }

            // Check if booking is within 24 hours
            $bookingDateTime = Carbon::parse($booking->booking_date . ' ' . $booking->booking_time);
            if ($bookingDateTime->diffInHours(now()) < 24) {
                return response()->json([
                    'success' => false,
                    'message' => 'Cannot modify booking within 24 hours of the scheduled time'
                ], 400);
            }

            // If date/time is being changed, check for conflicts
            if (isset($validated['booking_date']) || isset($validated['booking_time'])) {
                $newDate = $validated['booking_date'] ?? $booking->booking_date;
                $newTime = $validated['booking_time'] ?? $booking->booking_time;

                $conflictingBooking = Booking::where('property_id', $booking->property_id)
                    ->where('id', '!=', $booking->id)
                    ->whereDate('booking_date', $newDate)
                    ->whereTime('booking_time', $newTime)
                    ->whereIn('status', ['confirmed', 'pending'])
                    ->first();

                if ($conflictingBooking) {
                    return response()->json([
                        'success' => false,
                        'message' => 'This time slot is already booked'
                    ], 409);
                }
            }

            $booking->update($validated);

            return response()->json([
                'success' => true,
                'message' => 'Booking updated successfully',
                'data' => $booking->load(['property', 'user'])
            ]);

        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Failed to update booking',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Cancel a booking
     */
    public function cancel(Request $request, string $id): JsonResponse
    {
        try {
            $validated = $request->validate([
                'cancellation_reason' => 'required|string|max:255'
            ]);

            $user = $request->user();
            
            $booking = Booking::where('id', $id)
                ->where('user_id', $user->id)
                ->firstOrFail();

            // Check if booking can be cancelled
            if ($booking->status === 'completed' || $booking->status === 'cancelled') {
                return response()->json([
                    'success' => false,
                    'message' => 'Cannot cancel a completed or cancelled booking'
                ], 400);
            }

            $booking->update([
                'status' => 'cancelled',
                'cancellation_reason' => $validated['cancellation_reason'],
                'cancelled_at' => now()
            ]);

            return response()->json([
                'success' => true,
                'message' => 'Booking cancelled successfully',
                'data' => $booking
            ]);

        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Failed to cancel booking',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Get available time slots for a property
     */
    public function getAvailableTimeSlots(Request $request, string $propertyId): JsonResponse
    {
        try {
            $validated = $request->validate([
                'date' => 'required|date|after:today'
            ]);

            $property = Property::findOrFail($propertyId);
            $date = $validated['date'];

            // Define available time slots (9 AM to 6 PM, 1-hour intervals)
            $availableSlots = [];
            $startTime = Carbon::parse($date . ' 09:00:00');
            $endTime = Carbon::parse($date . ' 18:00:00');

            while ($startTime < $endTime) {
                $availableSlots[] = $startTime->format('H:i');
                $startTime->addHour();
            }

            // Get existing bookings for this property on this date
            $existingBookings = Booking::where('property_id', $propertyId)
                ->whereDate('booking_date', $date)
                ->whereIn('status', ['confirmed', 'pending'])
                ->pluck('booking_time')
                ->toArray();

            // Remove booked slots
            $availableTimeSlots = array_diff($availableSlots, $existingBookings);

            return response()->json([
                'success' => true,
                'data' => [
                    'property_id' => $propertyId,
                    'date' => $date,
                    'available_slots' => array_values($availableTimeSlots),
                    'booked_slots' => $existingBookings
                ]
            ]);

        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Failed to fetch available time slots',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Get booking statistics for the user
     */
    public function getBookingStats(Request $request): JsonResponse
    {
        try {
            $user = $request->user();
            
            $stats = [
                'total_bookings' => Booking::where('user_id', $user->id)->count(),
                'pending_bookings' => Booking::where('user_id', $user->id)
                    ->where('status', 'pending')->count(),
                'confirmed_bookings' => Booking::where('user_id', $user->id)
                    ->where('status', 'confirmed')->count(),
                'completed_bookings' => Booking::where('user_id', $user->id)
                    ->where('status', 'completed')->count(),
                'cancelled_bookings' => Booking::where('user_id', $user->id)
                    ->where('status', 'cancelled')->count(),
                'upcoming_bookings' => Booking::where('user_id', $user->id)
                    ->where('booking_date', '>=', now()->toDateString())
                    ->whereIn('status', ['pending', 'confirmed'])
                    ->count()
            ];

            return response()->json([
                'success' => true,
                'data' => $stats
            ]);

        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Failed to fetch booking statistics',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Generate a unique booking reference
     */
    private function generateBookingReference(): string
    {
        do {
            $reference = 'BK' . strtoupper(uniqid()) . rand(1000, 9999);
        } while (Booking::where('booking_reference', $reference)->exists());

        return $reference;
    }
}

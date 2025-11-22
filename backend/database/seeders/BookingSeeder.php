<?php

namespace Database\Seeders;

use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;
use App\Models\Booking;
use App\Models\Property;
use App\Models\User;
use Carbon\Carbon;

class BookingSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $this->command->info('📅 Creating property bookings...');

        $properties = Property::all();
        $customers = User::where('role', 'customer')->get();

        if ($properties->isEmpty() || $customers->isEmpty()) {
            $this->command->warn('⚠️ No properties or customers found. Please run PropertySeeder and UserSeeder first.');
            return;
        }

        $bookingStatuses = ['confirmed', 'pending', 'completed', 'cancelled'];

        $bookingsData = [];

        // Create 20 bookings with realistic scenarios
        for ($i = 0; $i < 20; $i++) {
            $property = $properties->random();
            $customer = $customers->random();
            $status = $this->getRealisticStatus($i);

            // Generate realistic booking dates
            $bookingDate = $this->generateBookingDate($status, $i);
            $bookingTime = $this->generateBookingTime();
            $duration = $this->getBookingDuration();

            $bookingsData[] = [
                'property_id' => $property->id,
                'user_id' => $customer->id,
                'booking_date' => $bookingDate->toDateString(),
                'booking_time' => $bookingTime,
                'duration_minutes' => $duration,
                'status' => $status,
                'notes' => $this->generateBookingNotes($property->name),
                'total_amount' => $this->calculateBookingAmount($property->price),
                'booking_fee' => $this->calculateBookingFee($property->price),
                'confirmed_at' => $status === 'confirmed' ? $bookingDate->copy()->subHours(24) : null,
                'cancelled_at' => $status === 'cancelled' ? $bookingDate->copy()->subHours(12) : null,
                'cancellation_reason' => $status === 'cancelled' ? 'Schedule conflict' : null,
                'created_at' => now()->subDays(rand(1, 30)),
                'updated_at' => now()->subDays(rand(0, 5))
            ];
        }

        // Insert bookings
        foreach ($bookingsData as $bookingData) {
            Booking::create($bookingData);
        }

        $actualCount = Booking::count();
        $this->command->info("✅ Created {$actualCount} property bookings with realistic scenarios");

        // Display booking summary
        $this->displayBookingSummary();
    }

    private function getRealisticStatus($index)
    {
        // Create realistic distribution of booking statuses
        if ($index < 8) return 'confirmed';      // 40% confirmed
        if ($index < 12) return 'completed';     // 20% completed
        if ($index < 16) return 'pending';       // 20% pending
        return 'cancelled';                      // 20% cancelled
    }

    private function generateBookingDate($status, $index)
    {
        $now = Carbon::now();
        
        switch ($status) {
            case 'completed':
                // Past dates
                return $now->copy()->subDays(rand(7, 60))->addHours(rand(9, 17));
            
            case 'confirmed':
                // Future dates
                return $now->copy()->addDays(rand(1, 30))->addHours(rand(9, 17));
            
            case 'pending':
                // Near future dates
                return $now->copy()->addDays(rand(1, 14))->addHours(rand(9, 17));
            
            case 'cancelled':
                // Mix of past and future
                $days = rand(-30, 30);
                return $now->copy()->addDays($days)->addHours(rand(9, 17));
            
            default:
                return $now->copy()->addDays(rand(1, 30))->addHours(rand(9, 17));
        }
    }

    private function generateBookingTime()
    {
        // Generate business hours between 9 AM and 6 PM
        $hour = rand(9, 18);
        $minute = rand(0, 1) * 30; // 0 or 30 minutes
        return sprintf('%02d:%02d:00', $hour, $minute);
    }

    private function getBookingDuration()
    {
        // Duration in minutes: 60, 90, or 120 minutes
        return [60, 90, 120][array_rand([60, 90, 120])];
    }

    private function generateBookingNotes($propertyName)
    {
        $notes = [
            "Client interested in viewing {$propertyName}. First-time luxury property buyer.",
            "Scheduled property viewing for investment opportunity evaluation.",
            "Client specifically requested to see the master suite and outdoor areas.",
            "Follow-up viewing after initial virtual tour. High interest level.",
            "Client looking for move-in ready luxury property in this area."
        ];

        return $notes[array_rand($notes)];
    }

    private function calculateBookingAmount($propertyPrice)
    {
        // Calculate booking fees based on property value
        $baseAmount = 300;

        // Add premium for luxury properties
        if ($propertyPrice > 20000000) {
            $baseAmount *= 2;
        } elseif ($propertyPrice > 10000000) {
            $baseAmount *= 1.5;
        }

        return $baseAmount;
    }

    private function calculateBookingFee($propertyPrice)
    {
        // Booking fee is typically 20% of total amount
        $totalAmount = $this->calculateBookingAmount($propertyPrice);
        return round($totalAmount * 0.2, 2);
    }

    private function generateSpecialRequests()
    {
        $requests = [
            'Private showing without other clients present',
            'Professional photographer to accompany viewing',
            'Interior designer consultation during viewing',
            'Architect consultation for renovation planning',
            'Property manager introduction for rental potential',
            'Neighborhood amenities tour included',
            'Smart home systems demonstration',
            'Wine cellar and storage areas focus',
            'Outdoor spaces and landscaping emphasis',
            'Security systems walkthrough',
            null, // Some bookings have no special requests
            null,
            null
        ];

        return $requests[array_rand($requests)];
    }

    private function generateConfirmationCode()
    {
        return 'LUX-' . strtoupper(substr(md5(uniqid()), 0, 6));
    }

    private function displayBookingSummary()
    {
        $summary = Booking::selectRaw('status, COUNT(*) as count')
            ->groupBy('status')
            ->get();

        $this->command->info("\n📊 Booking Summary:");
        foreach ($summary as $stat) {
            $icon = match($stat->status) {
                'confirmed' => '✅',
                'completed' => '🏁',
                'pending' => '⏳',
                'cancelled' => '❌',
                default => '📄'
            };
            $this->command->info("   {$icon} {$stat->status}: {$stat->count} bookings");
        }

        $totalRevenue = Booking::where('status', '!=', 'cancelled')->sum('total_amount');
        $this->command->info("💰 Total booking revenue: $" . number_format($totalRevenue));
    }
}
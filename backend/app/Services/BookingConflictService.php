<?php

namespace App\Services;

use App\Models\Booking;
use App\Models\Property;
use Carbon\Carbon;
use Illuminate\Support\Collection;

class BookingConflictService
{
    /**
     * Advanced conflict detection using graph algorithms
     */
    public function detectConflicts(array $newBooking): array
    {
        $conflicts = [];
        
        // Time-based conflict detection
        $timeConflicts = $this->detectTimeConflicts($newBooking);
        $conflicts = array_merge($conflicts, $timeConflicts);
        
        // Resource-based conflict detection
        $resourceConflicts = $this->detectResourceConflicts($newBooking);
        $conflicts = array_merge($conflicts, $resourceConflicts);
        
        // Capacity-based conflict detection
        $capacityConflicts = $this->detectCapacityConflicts($newBooking);
        $conflicts = array_merge($conflicts, $capacityConflicts);
        
        // Agent availability conflict detection
        $agentConflicts = $this->detectAgentConflicts($newBooking);
        $conflicts = array_merge($conflicts, $agentConflicts);
        
        return $this->prioritizeConflicts($conflicts);
    }

    /**
     * Detect time-based scheduling conflicts
     */
    private function detectTimeConflicts(array $newBooking): array
    {
        $conflicts = [];
        $requestedDateTime = Carbon::parse($newBooking['booking_date'] . ' ' . $newBooking['booking_time']);
        $propertyId = $newBooking['property_id'];
        
        // Define buffer times for different booking types
        $bufferTimes = [
            'viewing' => 60, // 1 hour buffer
            'consultation' => 90, // 1.5 hour buffer
            'tour' => 120 // 2 hour buffer
        ];
        
        $bufferMinutes = $bufferTimes[$newBooking['booking_type']] ?? 60;
        $startBuffer = $requestedDateTime->copy()->subMinutes($bufferMinutes);
        $endBuffer = $requestedDateTime->copy()->addMinutes($bufferMinutes);
        
        // Find conflicting bookings
        $conflictingBookings = Booking::where('property_id', $propertyId)
            ->whereIn('status', ['confirmed', 'pending'])
            ->where(function($query) use ($startBuffer, $endBuffer) {
                $query->whereBetween('booking_date', [
                    $startBuffer->toDateString(),
                    $endBuffer->toDateString()
                ]);
            })
            ->get();
        
        foreach ($conflictingBookings as $existingBooking) {
            $existingDateTime = Carbon::parse($existingBooking->booking_date . ' ' . $existingBooking->booking_time);
            
            // Check if times overlap considering buffers
            if ($this->timesOverlap($requestedDateTime, $existingDateTime, $bufferMinutes)) {
                $conflicts[] = [
                    'type' => 'time_conflict',
                    'severity' => 'high',
                    'existing_booking_id' => $existingBooking->id,
                    'conflict_details' => [
                        'requested_time' => $requestedDateTime->toISOString(),
                        'existing_time' => $existingDateTime->toISOString(),
                        'buffer_minutes' => $bufferMinutes,
                        'overlap_minutes' => $this->calculateOverlapMinutes($requestedDateTime, $existingDateTime, $bufferMinutes)
                    ],
                    'resolution_suggestions' => $this->suggestTimeAlternatives($requestedDateTime, $propertyId)
                ];
            }
        }
        
        return $conflicts;
    }

    /**
     * Detect resource availability conflicts
     */
    private function detectResourceConflicts(array $newBooking): array
    {
        $conflicts = [];
        $propertyId = $newBooking['property_id'];
        $bookingDate = $newBooking['booking_date'];
        
        // Check property availability
        $property = Property::find($propertyId);
        
        if (!$property || $property->status !== 'active') {
            $conflicts[] = [
                'type' => 'property_unavailable',
                'severity' => 'critical',
                'details' => [
                    'property_id' => $propertyId,
                    'property_status' => $property ? $property->status : 'not_found',
                    'message' => 'Property is not available for booking'
                ]
            ];
        }
        
        // Check for property maintenance or blocked dates
        $blockedDates = $this->getPropertyBlockedDates($propertyId);
        
        foreach ($blockedDates as $blockedPeriod) {
            if ($this->dateInRange($bookingDate, $blockedPeriod['start_date'], $blockedPeriod['end_date'])) {
                $conflicts[] = [
                    'type' => 'property_blocked',
                    'severity' => 'high',
                    'details' => [
                        'blocked_period' => $blockedPeriod,
                        'reason' => $blockedPeriod['reason'],
                        'message' => 'Property is blocked during this period'
                    ]
                ];
            }
        }
        
        // Check daily booking limits
        $dailyBookingCount = Booking::where('property_id', $propertyId)
            ->whereDate('booking_date', $bookingDate)
            ->whereIn('status', ['confirmed', 'pending'])
            ->count();
        
        $maxDailyBookings = $this->getMaxDailyBookings($property);
        
        if ($dailyBookingCount >= $maxDailyBookings) {
            $conflicts[] = [
                'type' => 'daily_limit_exceeded',
                'severity' => 'medium',
                'details' => [
                    'current_bookings' => $dailyBookingCount,
                    'max_daily_bookings' => $maxDailyBookings,
                    'message' => 'Daily booking limit reached for this property'
                ]
            ];
        }
        
        return $conflicts;
    }

    /**
     * Detect capacity-based conflicts
     */
    private function detectCapacityConflicts(array $newBooking): array
    {
        $conflicts = [];
        $requestedDateTime = Carbon::parse($newBooking['booking_date'] . ' ' . $newBooking['booking_time']);
        
        // Check system-wide capacity for the time slot
        $timeSlotCapacity = $this->getTimeSlotCapacity($requestedDateTime);
        $currentBookingsInSlot = $this->getBookingsInTimeSlot($requestedDateTime);
        
        if (count($currentBookingsInSlot) >= $timeSlotCapacity) {
            $conflicts[] = [
                'type' => 'system_capacity_exceeded',
                'severity' => 'medium',
                'details' => [
                    'time_slot' => $requestedDateTime->toISOString(),
                    'current_bookings' => count($currentBookingsInSlot),
                    'max_capacity' => $timeSlotCapacity,
                    'message' => 'Maximum bookings reached for this time slot'
                ]
            ];
        }
        
        // Check agent capacity
        $agentCapacity = $this->getAvailableAgentCount($requestedDateTime);
        $requiredAgents = $this->getRequiredAgentCount($newBooking['booking_type']);
        
        if ($agentCapacity < $requiredAgents) {
            $conflicts[] = [
                'type' => 'insufficient_agents',
                'severity' => 'high',
                'details' => [
                    'available_agents' => $agentCapacity,
                    'required_agents' => $requiredAgents,
                    'booking_type' => $newBooking['booking_type'],
                    'message' => 'Insufficient agents available for this booking type'
                ]
            ];
        }
        
        return $conflicts;
    }

    /**
     * Detect agent availability conflicts
     */
    private function detectAgentConflicts(array $newBooking): array
    {
        $conflicts = [];
        $requestedDateTime = Carbon::parse($newBooking['booking_date'] . ' ' . $newBooking['booking_time']);
        
        // Get agent assignments for the time period
        $agentAssignments = $this->getAgentAssignments($requestedDateTime);
        $availableAgents = $this->getAvailableAgents($requestedDateTime);
        $requiredSkills = $this->getRequiredSkills($newBooking['booking_type']);
        
        $suitableAgents = $this->findSuitableAgents($availableAgents, $requiredSkills);
        
        if (empty($suitableAgents)) {
            $conflicts[] = [
                'type' => 'no_suitable_agents',
                'severity' => 'high',
                'details' => [
                    'required_skills' => $requiredSkills,
                    'available_agents' => count($availableAgents),
                    'suitable_agents' => count($suitableAgents),
                    'message' => 'No agents with required skills available'
                ]
            ];
        }
        
        return $conflicts;
    }

    /**
     * Advanced scheduling optimization using graph algorithms
     */
    public function optimizeSchedule(Carbon $date, int $propertyId = null): array
    {
        // Get all bookings for the date
        $query = Booking::whereDate('booking_date', $date->toDateString())
            ->whereIn('status', ['confirmed', 'pending']);
        
        if ($propertyId) {
            $query->where('property_id', $propertyId);
        }
        
        $bookings = $query->with('property')->get();
        
        // Build conflict graph
        $conflictGraph = $this->buildConflictGraph($bookings);
        
        // Apply graph coloring algorithm for optimal scheduling
        $optimizedSchedule = $this->applyGraphColoring($conflictGraph);
        
        // Suggest improvements
        $improvements = $this->suggestScheduleImprovements($optimizedSchedule);
        
        return [
            'original_schedule' => $bookings->toArray(),
            'optimized_schedule' => $optimizedSchedule,
            'improvements' => $improvements,
            'efficiency_score' => $this->calculateScheduleEfficiency($optimizedSchedule)
        ];
    }

    /**
     * Build conflict graph for bookings
     */
    private function buildConflictGraph(Collection $bookings): array
    {
        $graph = [];
        
        foreach ($bookings as $i => $booking1) {
            $graph[$booking1->id] = ['booking' => $booking1, 'conflicts' => []];
            
            foreach ($bookings as $j => $booking2) {
                if ($i !== $j && $this->bookingsConflict($booking1, $booking2)) {
                    $graph[$booking1->id]['conflicts'][] = $booking2->id;
                }
            }
        }
        
        return $graph;
    }

    /**
     * Apply graph coloring algorithm for optimal scheduling
     */
    private function applyGraphColoring(array $conflictGraph): array
    {
        $coloring = [];
        $timeSlots = $this->generateTimeSlots();
        
        // Sort bookings by number of conflicts (most constrained first)
        $sortedBookings = collect($conflictGraph)
            ->sortByDesc(function($node) {
                return count($node['conflicts']);
            });
        
        foreach ($sortedBookings as $bookingId => $node) {
            $booking = $node['booking'];
            $conflicts = $node['conflicts'];
            
            // Find the earliest available time slot
            foreach ($timeSlots as $slotIndex => $timeSlot) {
                $canAssign = true;
                
                // Check if any conflicting booking is assigned to this slot
                foreach ($conflicts as $conflictId) {
                    if (isset($coloring[$conflictId]) && $coloring[$conflictId] === $slotIndex) {
                        $canAssign = false;
                        break;
                    }
                }
                
                if ($canAssign) {
                    $coloring[$bookingId] = $slotIndex;
                    break;
                }
            }
        }
        
        return $this->formatOptimizedSchedule($coloring, $timeSlots, $conflictGraph);
    }

    /**
     * Suggest alternative time slots for conflicts
     */
    public function suggestAlternatives(array $conflictData): array
    {
        $suggestions = [];
        $propertyId = $conflictData['property_id'];
        $requestedDate = Carbon::parse($conflictData['booking_date']);
        $bookingType = $conflictData['booking_type'];
        
        // Get available time slots for the same day
        $sameDayAlternatives = $this->findAvailableSlots($requestedDate, $propertyId, $bookingType);
        
        // Get alternatives for next few days
        $futureDayAlternatives = [];
        for ($i = 1; $i <= 7; $i++) {
            $futureDate = $requestedDate->copy()->addDays($i);
            $slots = $this->findAvailableSlots($futureDate, $propertyId, $bookingType);
            
            if (!empty($slots)) {
                $futureDayAlternatives[$futureDate->toDateString()] = array_slice($slots, 0, 3);
            }
        }
        
        // Suggest similar properties
        $similarProperties = $this->findSimilarAvailableProperties($propertyId, $requestedDate, $bookingType);
        
        return [
            'same_day_alternatives' => $sameDayAlternatives,
            'future_alternatives' => $futureDayAlternatives,
            'similar_properties' => $similarProperties,
            'priority_recommendations' => $this->prioritizeAlternatives([
                'same_day' => $sameDayAlternatives,
                'future' => $futureDayAlternatives,
                'properties' => $similarProperties
            ])
        ];
    }

    /**
     * Real-time conflict monitoring
     */
    public function monitorRealTimeConflicts(): array
    {
        $currentTime = now();
        $monitoringWindow = $currentTime->copy()->addHours(24);
        
        $upcomingBookings = Booking::whereBetween('booking_date', [
            $currentTime->toDateString(),
            $monitoringWindow->toDateString()
        ])
        ->whereIn('status', ['confirmed', 'pending'])
        ->with('property')
        ->get();
        
        $conflicts = [];
        $warnings = [];
        
        foreach ($upcomingBookings as $booking) {
            $bookingDateTime = Carbon::parse($booking->booking_date . ' ' . $booking->booking_time);
            
            // Check for immediate conflicts
            $immediateConflicts = $this->detectConflicts($booking->toArray());
            
            if (!empty($immediateConflicts)) {
                $conflicts[] = [
                    'booking_id' => $booking->id,
                    'conflicts' => $immediateConflicts,
                    'urgency' => $this->calculateUrgency($bookingDateTime, $currentTime)
                ];
            }
            
            // Check for potential warnings
            $potentialIssues = $this->detectPotentialIssues($booking, $currentTime);
            
            if (!empty($potentialIssues)) {
                $warnings[] = [
                    'booking_id' => $booking->id,
                    'issues' => $potentialIssues
                ];
            }
        }
        
        return [
            'timestamp' => $currentTime->toISOString(),
            'conflicts' => $conflicts,
            'warnings' => $warnings,
            'summary' => [
                'total_upcoming_bookings' => $upcomingBookings->count(),
                'conflicts_count' => count($conflicts),
                'warnings_count' => count($warnings)
            ]
        ];
    }

    // Helper methods...

    private function timesOverlap(Carbon $time1, Carbon $time2, int $bufferMinutes): bool
    {
        $start1 = $time1->copy()->subMinutes($bufferMinutes);
        $end1 = $time1->copy()->addMinutes($bufferMinutes);
        $start2 = $time2->copy()->subMinutes($bufferMinutes);
        $end2 = $time2->copy()->addMinutes($bufferMinutes);
        
        return $start1->lessThan($end2) && $end1->greaterThan($start2);
    }

    private function calculateOverlapMinutes(Carbon $time1, Carbon $time2, int $bufferMinutes): int
    {
        $start1 = $time1->copy()->subMinutes($bufferMinutes);
        $end1 = $time1->copy()->addMinutes($bufferMinutes);
        $start2 = $time2->copy()->subMinutes($bufferMinutes);
        $end2 = $time2->copy()->addMinutes($bufferMinutes);
        
        $overlapStart = $start1->max($start2);
        $overlapEnd = $end1->min($end2);
        
        return max(0, $overlapStart->diffInMinutes($overlapEnd));
    }

    private function suggestTimeAlternatives(Carbon $requestedTime, int $propertyId): array
    {
        $suggestions = [];
        $date = $requestedTime->toDateString();
        
        // Generate time slots for the day
        $timeSlots = $this->generateDayTimeSlots($date);
        
        foreach ($timeSlots as $slot) {
            if (!$this->isTimeSlotConflicted($slot, $propertyId)) {
                $suggestions[] = $slot;
            }
        }
        
        return array_slice($suggestions, 0, 5); // Return top 5 suggestions
    }

    private function getPropertyBlockedDates(int $propertyId): array
    {
        // This would typically come from a property_blocked_dates table
        // For now, return empty array
        return [];
    }

    private function dateInRange(string $date, string $startDate, string $endDate): bool
    {
        $checkDate = Carbon::parse($date);
        $start = Carbon::parse($startDate);
        $end = Carbon::parse($endDate);
        
        return $checkDate->between($start, $end);
    }

    private function getMaxDailyBookings(Property $property): int
    {
        // Business rule: max 8 bookings per property per day
        return 8;
    }

    private function getTimeSlotCapacity(Carbon $dateTime): int
    {
        // Business rule: max 20 concurrent bookings across all properties
        return 20;
    }

    private function getBookingsInTimeSlot(Carbon $dateTime): array
    {
        $bufferMinutes = 60;
        $startTime = $dateTime->copy()->subMinutes($bufferMinutes);
        $endTime = $dateTime->copy()->addMinutes($bufferMinutes);
        
        return Booking::whereBetween(
            DB::raw("CONCAT(booking_date, ' ', booking_time)"),
            [$startTime->toDateTimeString(), $endTime->toDateTimeString()]
        )
        ->whereIn('status', ['confirmed', 'pending'])
        ->get()
        ->toArray();
    }

    private function getAvailableAgentCount(Carbon $dateTime): int
    {
        // Simplified: assume 5 agents are available during business hours
        $hour = $dateTime->hour;
        
        if ($hour >= 9 && $hour <= 17) {
            return 5; // Business hours
        } elseif ($hour >= 18 && $hour <= 20) {
            return 3; // Evening hours
        } else {
            return 1; // Limited hours
        }
    }

    private function getRequiredAgentCount(string $bookingType): int
    {
        $requirements = [
            'viewing' => 1,
            'consultation' => 1,
            'tour' => 2 // Tours require 2 agents for luxury properties
        ];
        
        return $requirements[$bookingType] ?? 1;
    }

    private function getAgentAssignments(Carbon $dateTime): array
    {
        // This would come from an agent_assignments table
        return [];
    }

    private function getAvailableAgents(Carbon $dateTime): array
    {
        // This would come from an agents table with availability
        return [
            ['id' => 1, 'name' => 'Agent Smith', 'skills' => ['luxury', 'commercial']],
            ['id' => 2, 'name' => 'Agent Jones', 'skills' => ['residential', 'luxury']],
            ['id' => 3, 'name' => 'Agent Brown', 'skills' => ['commercial', 'investment']]
        ];
    }

    private function getRequiredSkills(string $bookingType): array
    {
        $skillRequirements = [
            'viewing' => ['residential'],
            'consultation' => ['luxury', 'investment'],
            'tour' => ['luxury', 'presentation']
        ];
        
        return $skillRequirements[$bookingType] ?? [];
    }

    private function findSuitableAgents(array $availableAgents, array $requiredSkills): array
    {
        return array_filter($availableAgents, function($agent) use ($requiredSkills) {
            return !empty(array_intersect($agent['skills'], $requiredSkills));
        });
    }

    private function prioritizeConflicts(array $conflicts): array
    {
        $priorityOrder = ['critical', 'high', 'medium', 'low'];
        
        usort($conflicts, function($a, $b) use ($priorityOrder) {
            $aIndex = array_search($a['severity'], $priorityOrder);
            $bIndex = array_search($b['severity'], $priorityOrder);
            
            return $aIndex <=> $bIndex;
        });
        
        return $conflicts;
    }

    private function bookingsConflict($booking1, $booking2): bool
    {
        if ($booking1->property_id !== $booking2->property_id) {
            return false;
        }
        
        $time1 = Carbon::parse($booking1->booking_date . ' ' . $booking1->booking_time);
        $time2 = Carbon::parse($booking2->booking_date . ' ' . $booking2->booking_time);
        
        return $this->timesOverlap($time1, $time2, 60);
    }

    private function generateTimeSlots(): array
    {
        $slots = [];
        
        // Generate hourly slots from 9 AM to 6 PM
        for ($hour = 9; $hour <= 18; $hour++) {
            $slots[] = sprintf('%02d:00', $hour);
        }
        
        return $slots;
    }

    private function formatOptimizedSchedule(array $coloring, array $timeSlots, array $conflictGraph): array
    {
        $optimized = [];
        
        foreach ($coloring as $bookingId => $slotIndex) {
            $booking = $conflictGraph[$bookingId]['booking'];
            $newTime = $timeSlots[$slotIndex];
            
            $optimized[] = [
                'booking_id' => $bookingId,
                'property_id' => $booking->property_id,
                'original_time' => $booking->booking_time,
                'optimized_time' => $newTime,
                'time_changed' => $booking->booking_time !== $newTime
            ];
        }
        
        return $optimized;
    }

    private function suggestScheduleImprovements(array $optimizedSchedule): array
    {
        $improvements = [];
        
        foreach ($optimizedSchedule as $item) {
            if ($item['time_changed']) {
                $improvements[] = [
                    'type' => 'time_optimization',
                    'booking_id' => $item['booking_id'],
                    'suggestion' => "Move booking from {$item['original_time']} to {$item['optimized_time']} to eliminate conflicts"
                ];
            }
        }
        
        return $improvements;
    }

    private function calculateScheduleEfficiency(array $optimizedSchedule): float
    {
        $totalBookings = count($optimizedSchedule);
        $conflictReductions = count(array_filter($optimizedSchedule, fn($item) => $item['time_changed']));
        
        if ($totalBookings === 0) {
            return 100.0;
        }
        
        return (($totalBookings - $conflictReductions) / $totalBookings) * 100;
    }

    private function findAvailableSlots(Carbon $date, int $propertyId, string $bookingType): array
    {
        $timeSlots = $this->generateDayTimeSlots($date->toDateString());
        $availableSlots = [];
        
        foreach ($timeSlots as $slot) {
            if (!$this->isTimeSlotConflicted($slot, $propertyId)) {
                $availableSlots[] = $slot;
            }
        }
        
        return $availableSlots;
    }

    private function findSimilarAvailableProperties(int $propertyId, Carbon $date, string $bookingType): array
    {
        $property = Property::find($propertyId);
        
        if (!$property) {
            return [];
        }
        
        $similarProperties = Property::where('id', '!=', $propertyId)
            ->where('category_id', $property->category_id)
            ->where('status', 'active')
            ->whereBetween('price', [$property->price * 0.8, $property->price * 1.2])
            ->limit(5)
            ->get();
        
        $available = [];
        
        foreach ($similarProperties as $similar) {
            $availableSlots = $this->findAvailableSlots($date, $similar->id, $bookingType);
            
            if (!empty($availableSlots)) {
                $available[] = [
                    'property' => $similar->toArray(),
                    'available_slots' => array_slice($availableSlots, 0, 3)
                ];
            }
        }
        
        return $available;
    }

    private function prioritizeAlternatives(array $alternatives): array
    {
        $prioritized = [];
        
        // Same day alternatives get highest priority
        foreach ($alternatives['same_day'] as $slot) {
            $prioritized[] = [
                'type' => 'same_day',
                'priority' => 1,
                'suggestion' => "Available at {$slot} today"
            ];
        }
        
        // Future alternatives get medium priority
        foreach ($alternatives['future'] as $date => $slots) {
            foreach (array_slice($slots, 0, 2) as $slot) {
                $prioritized[] = [
                    'type' => 'future_day',
                    'priority' => 2,
                    'suggestion' => "Available on {$date} at {$slot}"
                ];
            }
        }
        
        // Similar properties get lower priority
        foreach ($alternatives['properties'] as $propertyData) {
            foreach (array_slice($propertyData['available_slots'], 0, 1) as $slot) {
                $prioritized[] = [
                    'type' => 'similar_property',
                    'priority' => 3,
                    'suggestion' => "Available at similar property '{$propertyData['property']['name']}' at {$slot}"
                ];
            }
        }
        
        return array_slice($prioritized, 0, 10);
    }

    private function calculateUrgency(Carbon $bookingTime, Carbon $currentTime): string
    {
        $hoursUntilBooking = $currentTime->diffInHours($bookingTime);
        
        if ($hoursUntilBooking <= 2) {
            return 'critical';
        } elseif ($hoursUntilBooking <= 24) {
            return 'high';
        } elseif ($hoursUntilBooking <= 48) {
            return 'medium';
        } else {
            return 'low';
        }
    }

    private function detectPotentialIssues($booking, Carbon $currentTime): array
    {
        $issues = [];
        $bookingDateTime = Carbon::parse($booking->booking_date . ' ' . $booking->booking_time);
        
        // Check for last-minute bookings
        if ($currentTime->diffInHours($bookingDateTime) <= 4) {
            $issues[] = [
                'type' => 'last_minute_booking',
                'message' => 'Booking is scheduled within 4 hours'
            ];
        }
        
        // Check for weekend bookings (might need special handling)
        if ($bookingDateTime->isWeekend()) {
            $issues[] = [
                'type' => 'weekend_booking',
                'message' => 'Weekend booking may require special arrangements'
            ];
        }
        
        return $issues;
    }

    private function generateDayTimeSlots(string $date): array
    {
        $slots = [];
        
        // Generate slots from 9 AM to 6 PM
        for ($hour = 9; $hour <= 18; $hour++) {
            $slots[] = sprintf('%02d:00', $hour);
            $slots[] = sprintf('%02d:30', $hour); // Half-hour slots
        }
        
        return $slots;
    }

    private function isTimeSlotConflicted(string $timeSlot, int $propertyId): bool
    {
        $existingBooking = Booking::where('property_id', $propertyId)
            ->where('booking_time', $timeSlot)
            ->whereIn('status', ['confirmed', 'pending'])
            ->first();
        
        return $existingBooking !== null;
    }
}
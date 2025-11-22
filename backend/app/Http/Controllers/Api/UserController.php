<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Models\UserProfile;
use App\Models\Property;
use App\Models\Booking;
use App\Models\Payment;
use App\Services\MongoDBService;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\ValidationException;
use Illuminate\Support\Facades\DB;

class UserController extends Controller
{
    protected $mongoService;

    public function __construct(MongoDBService $mongoService)
    {
        $this->mongoService = $mongoService;
    }

    /**
     * Get user profile
     */
    public function getProfile(Request $request): JsonResponse
    {
        try {
            $user = $request->user()->load(['profile', 'favorites']);

            return response()->json([
                'success' => true,
                'data' => $user
            ]);

        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Failed to fetch profile',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Update user profile
     */
    public function updateProfile(Request $request): JsonResponse
    {
        try {
            $validated = $request->validate([
                'first_name' => 'sometimes|string|max:50',
                'last_name' => 'sometimes|string|max:50',
                'email' => 'sometimes|email|unique:users,email,' . $request->user()->id,
                'phone' => 'sometimes|nullable|string|max:20',
                'date_of_birth' => 'sometimes|nullable|date|before:today',
                'gender' => 'sometimes|nullable|in:male,female,other',
                'address' => 'sometimes|nullable|string|max:255',
                'city' => 'sometimes|nullable|string|max:100',
                'state' => 'sometimes|nullable|string|max:100',
                'country' => 'sometimes|nullable|string|max:100',
                'postal_code' => 'sometimes|nullable|string|max:20',
                'avatar' => 'sometimes|nullable|image|mimes:jpeg,jpg,png|max:2048',
                'bio' => 'sometimes|nullable|string|max:500',
                'website' => 'sometimes|nullable|url|max:255',
                'linkedin_url' => 'sometimes|nullable|url|max:255',
                'twitter_url' => 'sometimes|nullable|url|max:255'
            ]);

            $user = $request->user();

            DB::beginTransaction();

            // Update user basic info
            $userFields = collect($validated)->only([
                'first_name', 'last_name', 'email'
            ])->toArray();

            if (!empty($userFields)) {
                $user->update($userFields);
            }

            // Handle avatar upload
            if ($request->hasFile('avatar')) {
                // Delete old avatar if exists
                if ($user->profile && $user->profile->avatar) {
                    Storage::disk('public')->delete('avatars/' . $user->profile->avatar);
                }

                $avatarFile = $request->file('avatar');
                $avatarName = time() . '_' . $avatarFile->getClientOriginalName();
                $avatarPath = $avatarFile->storeAs('avatars', $avatarName, 'public');
                $validated['avatar'] = $avatarName;
            }

            // Update or create profile
            $profileFields = collect($validated)->except([
                'first_name', 'last_name', 'email'
            ])->toArray();

            if (!empty($profileFields)) {
                if ($user->profile) {
                    $user->profile->update($profileFields);
                } else {
                    $user->profile()->create($profileFields);
                }
            }

            DB::commit();

            return response()->json([
                'success' => true,
                'message' => 'Profile updated successfully',
                'data' => $user->fresh()->load('profile')
            ]);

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
                'message' => 'Failed to update profile',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Change user password
     */
    public function changePassword(Request $request): JsonResponse
    {
        try {
            $validated = $request->validate([
                'current_password' => 'required|string',
                'new_password' => 'required|string|min:8|confirmed'
            ]);

            $user = $request->user();

            // Verify current password
            if (!Hash::check($validated['current_password'], $user->password)) {
                return response()->json([
                    'success' => false,
                    'message' => 'Current password is incorrect'
                ], 400);
            }

            // Update password
            $user->update([
                'password' => Hash::make($validated['new_password'])
            ]);

            return response()->json([
                'success' => true,
                'message' => 'Password changed successfully'
            ]);

        } catch (ValidationException $e) {
            return response()->json([
                'success' => false,
                'message' => 'Validation failed',
                'errors' => $e->errors()
            ], 422);

        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Failed to change password',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Add property to favorites
     */
    public function addToFavorites(Request $request, string $propertyId): JsonResponse
    {
        try {
            $property = Property::findOrFail($propertyId);
            $user = $request->user();

            // Check if already in favorites
            if ($user->favorites()->where('property_id', $propertyId)->exists()) {
                return response()->json([
                    'success' => false,
                    'message' => 'Property already in favorites'
                ], 400);
            }

            $user->favorites()->attach($propertyId, [
                'created_at' => now(),
                'updated_at' => now()
            ]);

            // Track user activity
            $this->mongoService->trackUserActivity([
                'user_id' => $user->id,
                'action' => 'add_to_favorites',
                'property_id' => $propertyId,
                'timestamp' => now(),
                'ip_address' => $request->ip()
            ]);

            return response()->json([
                'success' => true,
                'message' => 'Property added to favorites'
            ]);

        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Failed to add to favorites',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Remove property from favorites
     */
    public function removeFromFavorites(Request $request, string $propertyId): JsonResponse
    {
        try {
            $user = $request->user();
            
            $removed = $user->favorites()->detach($propertyId);

            if ($removed === 0) {
                return response()->json([
                    'success' => false,
                    'message' => 'Property not in favorites'
                ], 404);
            }

            // Track user activity
            $this->mongoService->trackUserActivity([
                'user_id' => $user->id,
                'action' => 'remove_from_favorites',
                'property_id' => $propertyId,
                'timestamp' => now(),
                'ip_address' => $request->ip()
            ]);

            return response()->json([
                'success' => true,
                'message' => 'Property removed from favorites'
            ]);

        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Failed to remove from favorites',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Get user's favorite properties
     */
    public function getFavorites(Request $request): JsonResponse
    {
        try {
            $user = $request->user();
            
            $favorites = $user->favorites()
                ->with(['category', 'images'])
                ->where('status', 'active')
                ->orderBy('user_favorites.created_at', 'desc')
                ->paginate($request->get('per_page', 12));

            return response()->json([
                'success' => true,
                'data' => $favorites
            ]);

        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Failed to fetch favorites',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Get user's recent activity
     */
    public function getRecentActivity(Request $request): JsonResponse
    {
        try {
            $user = $request->user();
            $limit = $request->get('limit', 20);

            $activities = $this->mongoService->getUserRecentActivity($user->id, $limit);

            return response()->json([
                'success' => true,
                'data' => $activities
            ]);

        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Failed to fetch recent activity',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Get user dashboard data
     */
    public function getDashboardData(Request $request): JsonResponse
    {
        try {
            $user = $request->user();
            
            $data = [
                'profile_completion' => $this->calculateProfileCompletion($user),
                'favorites_count' => $user->favorites()->count(),
                'bookings_count' => Booking::where('user_id', $user->id)->count(),
                'upcoming_bookings' => Booking::where('user_id', $user->id)
                    ->where('booking_date', '>=', now()->toDateString())
                    ->whereIn('status', ['pending', 'confirmed'])
                    ->count(),
                'total_payments' => Payment::where('user_id', $user->id)
                    ->where('status', 'completed')
                    ->sum('amount'),
                'recent_bookings' => Booking::where('user_id', $user->id)
                    ->with(['property'])
                    ->orderBy('created_at', 'desc')
                    ->limit(5)
                    ->get(),
                'recommended_properties' => $this->getRecommendedProperties($user, 6),
                'recent_viewed_properties' => $this->getRecentViewedProperties($user, 8)
            ];

            return response()->json([
                'success' => true,
                'data' => $data
            ]);

        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Failed to fetch dashboard data',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Delete user account
     */
    public function deleteAccount(Request $request): JsonResponse
    {
        try {
            $validated = $request->validate([
                'password' => 'required|string',
                'confirmation' => 'required|in:DELETE_MY_ACCOUNT'
            ]);

            $user = $request->user();

            // Verify password
            if (!Hash::check($validated['password'], $user->password)) {
                return response()->json([
                    'success' => false,
                    'message' => 'Password is incorrect'
                ], 400);
            }

            // Check for active bookings
            $activeBookings = Booking::where('user_id', $user->id)
                ->whereIn('status', ['pending', 'confirmed'])
                ->where('booking_date', '>=', now()->toDateString())
                ->count();

            if ($activeBookings > 0) {
                return response()->json([
                    'success' => false,
                    'message' => 'Cannot delete account with active bookings'
                ], 400);
            }

            DB::beginTransaction();

            // Delete user avatar if exists
            if ($user->profile && $user->profile->avatar) {
                Storage::disk('public')->delete('avatars/' . $user->profile->avatar);
            }

            // Revoke all tokens
            $user->tokens()->delete();

            // Soft delete the user (or hard delete if preferred)
            $user->delete();

            DB::commit();

            return response()->json([
                'success' => true,
                'message' => 'Account deleted successfully'
            ]);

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
                'message' => 'Failed to delete account',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Update user preferences
     */
    public function updatePreferences(Request $request): JsonResponse
    {
        try {
            $validated = $request->validate([
                'email_notifications' => 'sometimes|boolean',
                'sms_notifications' => 'sometimes|boolean',
                'marketing_emails' => 'sometimes|boolean',
                'preferred_language' => 'sometimes|string|in:en,es,fr,de',
                'preferred_currency' => 'sometimes|string|in:USD,EUR,GBP',
                'timezone' => 'sometimes|string|max:50',
                'price_range_min' => 'sometimes|nullable|numeric|min:0',
                'price_range_max' => 'sometimes|nullable|numeric|gt:price_range_min',
                'preferred_property_types' => 'sometimes|array',
                'preferred_property_types.*' => 'string|in:house,apartment,condo,villa,penthouse,townhouse',
                'preferred_locations' => 'sometimes|array',
                'preferred_locations.*' => 'string|max:100'
            ]);

            $user = $request->user();

            // Ensure profile exists
            if (!$user->profile) {
                $user->profile()->create([]);
            }

            // Update preferences in profile
            $preferences = $user->profile->preferences ?? [];
            $preferences = array_merge($preferences, $validated);

            $user->profile->update([
                'preferences' => $preferences
            ]);

            return response()->json([
                'success' => true,
                'message' => 'Preferences updated successfully',
                'data' => $preferences
            ]);

        } catch (ValidationException $e) {
            return response()->json([
                'success' => false,
                'message' => 'Validation failed',
                'errors' => $e->errors()
            ], 422);

        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Failed to update preferences',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Calculate profile completion percentage
     */
    private function calculateProfileCompletion(User $user): int
    {
        $fields = [
            'first_name', 'last_name', 'email', // User fields
            'phone', 'date_of_birth', 'address', 'city', 
            'state', 'country', 'bio', 'avatar' // Profile fields
        ];

        $completed = 0;
        $total = count($fields);

        // Check user fields
        if ($user->first_name) $completed++;
        if ($user->last_name) $completed++;
        if ($user->email) $completed++;

        // Check profile fields
        if ($user->profile) {
            if ($user->profile->phone) $completed++;
            if ($user->profile->date_of_birth) $completed++;
            if ($user->profile->address) $completed++;
            if ($user->profile->city) $completed++;
            if ($user->profile->state) $completed++;
            if ($user->profile->country) $completed++;
            if ($user->profile->bio) $completed++;
            if ($user->profile->avatar) $completed++;
        }

        return round(($completed / $total) * 100);
    }

    /**
     * Get recommended properties for user
     */
    private function getRecommendedProperties(User $user, int $limit = 6)
    {
        // Simple recommendation based on user's favorites and viewed properties
        $favoritePropertyIds = $user->favorites()->pluck('property_id')->toArray();
        $recentViews = $this->mongoService->getUserRecentPropertyViews($user->id, 20);

        $viewedPropertyIds = collect($recentViews)->pluck('property_id')->toArray();
        $allInteractedProperties = array_unique(array_merge($favoritePropertyIds, $viewedPropertyIds));

        if (empty($allInteractedProperties)) {
            // Return featured properties for new users
            return Property::where('status', 'active')
                ->where('is_featured', true)
                ->with(['category', 'images'])
                ->limit($limit)
                ->get();
        }

        // Get categories and locations from interacted properties
        $interactedProperties = Property::whereIn('id', $allInteractedProperties)->get();
        $preferredCategories = $interactedProperties->pluck('category_id')->unique()->toArray();
        $preferredLocations = $interactedProperties->pluck('location')->unique()->toArray();

        return Property::where('status', 'active')
            ->whereNotIn('id', $allInteractedProperties)
            ->where(function($query) use ($preferredCategories, $preferredLocations) {
                $query->whereIn('category_id', $preferredCategories);
                foreach ($preferredLocations as $location) {
                    $query->orWhere('location', 'LIKE', '%' . explode(',', $location)[0] . '%');
                }
            })
            ->with(['category', 'images'])
            ->inRandomOrder()
            ->limit($limit)
            ->get();
    }

    /**
     * Get recently viewed properties for user
     */
    private function getRecentViewedProperties(User $user, int $limit = 8)
    {
        $recentViews = $this->mongoService->getUserRecentPropertyViews($user->id, $limit);
        $propertyIds = collect($recentViews)->pluck('property_id')->unique()->toArray();

        if (empty($propertyIds)) {
            return collect([]);
        }

        $properties = Property::whereIn('id', $propertyIds)
            ->where('status', 'active')
            ->with(['category', 'images'])
            ->get();

        // Order properties by view recency
        $orderedProperties = collect($propertyIds)->map(function($propertyId) use ($properties) {
            return $properties->where('id', $propertyId)->first();
        })->filter();

        return $orderedProperties;
    }
}

<?php

namespace App\Services;

use App\Models\Property;
use App\Models\User;
use App\Models\Booking;
use App\Services\MongoDBService;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Carbon\Carbon;

class RecommendationService
{
    private MongoDBService $mongoService;
    
    public function __construct(MongoDBService $mongoService)
    {
        $this->mongoService = $mongoService;
    }

    /**
     * Get personalized property recommendations for a user
     */
    public function getPersonalizedRecommendations(int $userId, int $limit = 10): Collection
    {
        $user = User::with('profile')->find($userId);
        
        if (!$user) {
            return collect();
        }

        // Get user's interaction data
        $userInteractions = $this->getUserInteractionData($userId);
        
        // Calculate recommendation scores using multiple algorithms
        $contentBasedScore = $this->getContentBasedRecommendations($user, $userInteractions, $limit * 2);
        $collaborativeScore = $this->getCollaborativeFilteringRecommendations($userId, $limit * 2);
        $popularityScore = $this->getPopularityBasedRecommendations($limit);
        $locationBasedScore = $this->getLocationBasedRecommendations($user, $limit);
        
        // Hybrid recommendation: combine all approaches with weights
        $hybridScores = $this->combineRecommendationScores([
            'content_based' => ['weight' => 0.4, 'scores' => $contentBasedScore],
            'collaborative' => ['weight' => 0.3, 'scores' => $collaborativeScore],
            'popularity' => ['weight' => 0.2, 'scores' => $popularityScore],
            'location' => ['weight' => 0.1, 'scores' => $locationBasedScore]
        ]);

        // Get top recommendations
        $topPropertyIds = $hybridScores->keys()->take($limit);
        
        return Property::whereIn('id', $topPropertyIds)
            ->where('status', 'active')
            ->with(['category', 'images'])
            ->get()
            ->sortBy(function ($property) use ($hybridScores) {
                return $hybridScores->get($property->id, 0) * -1; // Sort descending
            });
    }

    /**
     * Content-based filtering using property attributes and user preferences
     */
    private function getContentBasedRecommendations(User $user, array $userInteractions, int $limit): Collection
    {
        $scores = collect();
        
        // Get user preferences from profile and interactions
        $preferredCategories = $this->extractPreferredCategories($userInteractions);
        $preferredPriceRange = $this->extractPreferredPriceRange($user, $userInteractions);
        $preferredLocations = $this->extractPreferredLocations($userInteractions);
        $preferredPropertyTypes = $this->extractPreferredPropertyTypes($userInteractions);
        
        // Get properties excluding already interacted ones
        $excludePropertyIds = collect($userInteractions['viewed_properties'])
            ->merge($userInteractions['favorite_properties'])
            ->pluck('property_id')
            ->unique();
            
        $properties = Property::where('status', 'active')
            ->whereNotIn('id', $excludePropertyIds)
            ->with('category')
            ->get();

        foreach ($properties as $property) {
            $score = 0;
            
            // Category preference score
            if ($preferredCategories->has($property->category_id)) {
                $score += $preferredCategories->get($property->category_id) * 0.3;
            }
            
            // Price range score
            $priceScore = $this->calculatePriceScore($property->price, $preferredPriceRange);
            $score += $priceScore * 0.25;
            
            // Location score
            $locationScore = $this->calculateLocationScore($property->location, $preferredLocations);
            $score += $locationScore * 0.2;
            
            // Property type score
            if ($preferredPropertyTypes->has($property->property_type)) {
                $score += $preferredPropertyTypes->get($property->property_type) * 0.15;
            }
            
            // Feature similarity score
            $featureScore = $this->calculateFeatureScore($property, $userInteractions);
            $score += $featureScore * 0.1;
            
            $scores->put($property->id, $score);
        }
        
        return $scores->sortDesc()->take($limit);
    }

    /**
     * Collaborative filtering using user similarity
     */
    private function getCollaborativeFilteringRecommendations(int $userId, int $limit): Collection
    {
        $scores = collect();
        
        // Find similar users based on property interactions
        $similarUsers = $this->findSimilarUsers($userId, 50);
        
        if ($similarUsers->isEmpty()) {
            return $scores;
        }
        
        // Get properties liked by similar users
        $similarUserIds = $similarUsers->pluck('user_id');
        $userInteractions = $this->getUserInteractionData($userId);
        $excludePropertyIds = collect($userInteractions['viewed_properties'])
            ->merge($userInteractions['favorite_properties'])
            ->pluck('property_id')
            ->unique();
        
        // Get properties from similar users' favorites and views
        $recommendedProperties = collect();
        
        foreach ($similarUserIds as $similarUserId) {
            $similarUserData = $this->getUserInteractionData($similarUserId);
            
            foreach ($similarUserData['favorite_properties'] as $favorite) {
                if (!$excludePropertyIds->contains($favorite['property_id'])) {
                    $similarityScore = $similarUsers->firstWhere('user_id', $similarUserId)['similarity'];
                    $currentScore = $recommendedProperties->get($favorite['property_id'], 0);
                    $recommendedProperties->put($favorite['property_id'], $currentScore + ($similarityScore * 2));
                }
            }
            
            foreach ($similarUserData['viewed_properties'] as $view) {
                if (!$excludePropertyIds->contains($view['property_id'])) {
                    $similarityScore = $similarUsers->firstWhere('user_id', $similarUserId)['similarity'];
                    $currentScore = $recommendedProperties->get($view['property_id'], 0);
                    $recommendedProperties->put($view['property_id'], $currentScore + ($similarityScore * 1));
                }
            }
        }
        
        return $recommendedProperties->sortDesc()->take($limit);
    }

    /**
     * Popularity-based recommendations
     */
    private function getPopularityBasedRecommendations(int $limit): Collection
    {
        $scores = collect();
        
        // Get popular properties from MongoDB analytics
        $popularProperties = $this->mongoService->getPopularProperties($limit * 2);
        
        foreach ($popularProperties as $popular) {
            $propertyId = $popular['property_id'];
            $viewCount = $popular['view_count'];
            $uniqueViewers = $popular['unique_viewer_count'];
            
            // Calculate popularity score
            $score = ($viewCount * 0.6) + ($uniqueViewers * 0.4);
            $scores->put($propertyId, $score);
        }
        
        return $scores->sortDesc()->take($limit);
    }

    /**
     * Location-based recommendations
     */
    private function getLocationBasedRecommendations(User $user, int $limit): Collection
    {
        $scores = collect();
        
        // Get user's location from profile or interaction history
        $userLocation = $user->profile->city ?? null;
        
        if (!$userLocation) {
            // Try to infer from interaction history
            $userInteractions = $this->getUserInteractionData($user->id);
            $viewedLocations = collect($userInteractions['viewed_properties'])
                ->pluck('location')
                ->countBy()
                ->sortDesc();
                
            $userLocation = $viewedLocations->keys()->first();
        }
        
        if (!$userLocation) {
            return $scores;
        }
        
        $properties = Property::where('status', 'active')->get();
        
        foreach ($properties as $property) {
            $locationScore = $this->calculateLocationProximityScore($userLocation, $property->location);
            $scores->put($property->id, $locationScore);
        }
        
        return $scores->sortDesc()->take($limit);
    }

    /**
     * Matrix factorization for advanced collaborative filtering
     */
    public function getMatrixFactorizationRecommendations(int $userId, int $limit = 10): Collection
    {
        // Simplified matrix factorization implementation
        $userItemMatrix = $this->buildUserItemMatrix();
        
        if ($userItemMatrix->isEmpty()) {
            return collect();
        }
        
        // Perform SVD-like decomposition (simplified version)
        $recommendations = $this->performMatrixDecomposition($userItemMatrix, $userId);
        
        return $recommendations->sortDesc()->take($limit);
    }

    /**
     * Deep learning-based recommendations (simplified neural network approach)
     */
    public function getDeepLearningRecommendations(int $userId, int $limit = 10): Collection
    {
        // This is a simplified implementation
        // In production, you would use TensorFlow, PyTorch, or similar
        
        $userFeatures = $this->extractUserFeatureVector($userId);
        $propertyFeatures = $this->extractPropertyFeatureVectors();
        
        $scores = collect();
        
        foreach ($propertyFeatures as $propertyId => $features) {
            // Calculate cosine similarity between user and property features
            $similarity = $this->calculateCosineSimilarity($userFeatures, $features);
            $scores->put($propertyId, $similarity);
        }
        
        return $scores->sortDesc()->take($limit);
    }

    /**
     * Real-time recommendations based on current session activity
     */
    public function getRealTimeRecommendations(int $userId, array $sessionActivity): Collection
    {
        $scores = collect();
        
        // Analyze current session for immediate preferences
        $currentInterests = $this->analyzeSessionActivity($sessionActivity);
        
        // Weight recent activity more heavily
        $properties = Property::where('status', 'active')->get();
        
        foreach ($properties as $property) {
            $score = 0;
            
            // Session-based category interest
            if ($currentInterests['categories']->has($property->category_id)) {
                $score += $currentInterests['categories']->get($property->category_id) * 0.5;
            }
            
            // Session-based price range interest
            $priceScore = $this->calculatePriceScore($property->price, $currentInterests['price_range']);
            $score += $priceScore * 0.3;
            
            // Session-based location interest
            $locationScore = $this->calculateLocationScore($property->location, $currentInterests['locations']);
            $score += $locationScore * 0.2;
            
            $scores->put($property->id, $score);
        }
        
        return $scores->sortDesc()->take(10);
    }

    /**
     * Get property recommendations for similar properties
     */
    public function getSimilarProperties(int $propertyId, int $limit = 6): Collection
    {
        $property = Property::find($propertyId);
        
        if (!$property) {
            return collect();
        }
        
        $scores = collect();
        $properties = Property::where('id', '!=', $propertyId)
            ->where('status', 'active')
            ->get();
        
        foreach ($properties as $candidateProperty) {
            $score = 0;
            
            // Category similarity
            if ($candidateProperty->category_id === $property->category_id) {
                $score += 0.3;
            }
            
            // Price similarity (within 30% range)
            $priceDiff = abs($candidateProperty->price - $property->price) / $property->price;
            if ($priceDiff <= 0.3) {
                $score += (1 - $priceDiff) * 0.25;
            }
            
            // Location similarity
            $locationScore = $this->calculateLocationScore(
                $candidateProperty->location, 
                collect([$property->location])
            );
            $score += $locationScore * 0.2;
            
            // Feature similarity (bedrooms, bathrooms, sqft)
            $featureSimilarity = $this->calculatePropertyFeatureSimilarity($property, $candidateProperty);
            $score += $featureSimilarity * 0.25;
            
            $scores->put($candidateProperty->id, $score);
        }
        
        return $scores->sortDesc()->take($limit);
    }

    // Helper methods...
    
    private function getUserInteractionData(int $userId): array
    {
        $user = User::find($userId);
        
        return [
            'favorite_properties' => $user->favorites()->get()->toArray(),
            'viewed_properties' => $this->mongoService->getUserRecentPropertyViews($userId, 100),
            'bookings' => Booking::where('user_id', $userId)->with('property')->get()->toArray(),
            'search_history' => [] // Could be implemented from MongoDB
        ];
    }

    private function extractPreferredCategories(array $interactions): Collection
    {
        $categoryPreferences = collect();
        
        // Weight favorites higher than views
        foreach ($interactions['favorite_properties'] as $favorite) {
            $categoryId = $favorite['category_id'];
            $currentScore = $categoryPreferences->get($categoryId, 0);
            $categoryPreferences->put($categoryId, $currentScore + 3);
        }
        
        foreach ($interactions['viewed_properties'] as $view) {
            if (isset($view['property_id'])) {
                $property = Property::find($view['property_id']);
                if ($property) {
                    $categoryId = $property->category_id;
                    $currentScore = $categoryPreferences->get($categoryId, 0);
                    $categoryPreferences->put($categoryId, $currentScore + 1);
                }
            }
        }
        
        return $categoryPreferences;
    }

    private function extractPreferredPriceRange(User $user, array $interactions): array
    {
        $prices = collect();
        
        // Get prices from user interactions
        foreach ($interactions['favorite_properties'] as $favorite) {
            $prices->push($favorite['price']);
        }
        
        foreach ($interactions['viewed_properties'] as $view) {
            if (isset($view['property_id'])) {
                $property = Property::find($view['property_id']);
                if ($property) {
                    $prices->push($property->price);
                }
            }
        }
        
        // Check user profile preferences
        if ($user->profile && $user->profile->preferences) {
            $preferences = $user->profile->preferences;
            if (isset($preferences['price_range_min']) || isset($preferences['price_range_max'])) {
                return [
                    'min' => $preferences['price_range_min'] ?? 0,
                    'max' => $preferences['price_range_max'] ?? PHP_INT_MAX
                ];
            }
        }
        
        if ($prices->isEmpty()) {
            return ['min' => 0, 'max' => PHP_INT_MAX];
        }
        
        $avg = $prices->avg();
        $std = $this->calculateStandardDeviation($prices);
        
        return [
            'min' => max(0, $avg - $std),
            'max' => $avg + $std
        ];
    }

    private function extractPreferredLocations(array $interactions): Collection
    {
        $locationPreferences = collect();
        
        foreach ($interactions['viewed_properties'] as $view) {
            if (isset($view['property_id'])) {
                $property = Property::find($view['property_id']);
                if ($property) {
                    $location = explode(',', $property->location)[0]; // Get city part
                    $currentScore = $locationPreferences->get($location, 0);
                    $locationPreferences->put($location, $currentScore + 1);
                }
            }
        }
        
        return $locationPreferences;
    }

    private function extractPreferredPropertyTypes(array $interactions): Collection
    {
        $typePreferences = collect();
        
        foreach ($interactions['viewed_properties'] as $view) {
            if (isset($view['property_id'])) {
                $property = Property::find($view['property_id']);
                if ($property) {
                    $type = $property->property_type;
                    $currentScore = $typePreferences->get($type, 0);
                    $typePreferences->put($type, $currentScore + 1);
                }
            }
        }
        
        return $typePreferences;
    }

    private function calculatePriceScore(float $propertyPrice, array $preferredRange): float
    {
        if ($propertyPrice >= $preferredRange['min'] && $propertyPrice <= $preferredRange['max']) {
            return 1.0;
        }
        
        $midPoint = ($preferredRange['min'] + $preferredRange['max']) / 2;
        $distance = abs($propertyPrice - $midPoint);
        $maxDistance = max($midPoint - $preferredRange['min'], $preferredRange['max'] - $midPoint);
        
        return max(0, 1 - ($distance / $maxDistance));
    }

    private function calculateLocationScore(string $propertyLocation, Collection $preferredLocations): float
    {
        if ($preferredLocations->isEmpty()) {
            return 0;
        }
        
        $propertyCity = explode(',', $propertyLocation)[0];
        
        foreach ($preferredLocations as $location => $count) {
            if (stripos($propertyCity, $location) !== false || stripos($location, $propertyCity) !== false) {
                return min(1.0, $count / 10); // Normalize by dividing by max expected count
            }
        }
        
        return 0;
    }

    private function calculateFeatureScore(Property $property, array $interactions): float
    {
        $avgBedrooms = 0;
        $avgBathrooms = 0;
        $count = 0;
        
        foreach ($interactions['viewed_properties'] as $view) {
            if (isset($view['property_id'])) {
                $viewedProperty = Property::find($view['property_id']);
                if ($viewedProperty) {
                    $avgBedrooms += $viewedProperty->bedrooms;
                    $avgBathrooms += $viewedProperty->bathrooms;
                    $count++;
                }
            }
        }
        
        if ($count === 0) {
            return 0;
        }
        
        $avgBedrooms /= $count;
        $avgBathrooms /= $count;
        
        $bedroomScore = 1 - min(1, abs($property->bedrooms - $avgBedrooms) / max(1, $avgBedrooms));
        $bathroomScore = 1 - min(1, abs($property->bathrooms - $avgBathrooms) / max(1, $avgBathrooms));
        
        return ($bedroomScore + $bathroomScore) / 2;
    }

    private function combineRecommendationScores(array $algorithms): Collection
    {
        $combinedScores = collect();
        
        foreach ($algorithms as $algorithm => $data) {
            $weight = $data['weight'];
            $scores = $data['scores'];
            
            foreach ($scores as $propertyId => $score) {
                $currentScore = $combinedScores->get($propertyId, 0);
                $combinedScores->put($propertyId, $currentScore + ($score * $weight));
            }
        }
        
        return $combinedScores->sortDesc();
    }

    private function findSimilarUsers(int $userId, int $limit): Collection
    {
        // Simplified user similarity calculation
        $userInteractions = $this->getUserInteractionData($userId);
        $userFavorites = collect($userInteractions['favorite_properties'])->pluck('property_id');
        
        if ($userFavorites->isEmpty()) {
            return collect();
        }
        
        $similarUsers = collect();
        
        // Find users with similar favorites
        $otherUsers = User::where('id', '!=', $userId)->get();
        
        foreach ($otherUsers as $otherUser) {
            $otherFavorites = $otherUser->favorites()->pluck('property_id');
            $intersection = $userFavorites->intersect($otherFavorites);
            $union = $userFavorites->merge($otherFavorites)->unique();
            
            if ($intersection->isNotEmpty() && $union->isNotEmpty()) {
                $jaccardSimilarity = $intersection->count() / $union->count();
                
                if ($jaccardSimilarity > 0.1) { // Minimum similarity threshold
                    $similarUsers->push([
                        'user_id' => $otherUser->id,
                        'similarity' => $jaccardSimilarity
                    ]);
                }
            }
        }
        
        return $similarUsers->sortByDesc('similarity')->take($limit);
    }

    private function calculateLocationProximityScore(string $userLocation, string $propertyLocation): float
    {
        // Simple string similarity for location
        similar_text(strtolower($userLocation), strtolower($propertyLocation), $similarity);
        return $similarity / 100;
    }

    private function calculateStandardDeviation(Collection $values): float
    {
        $mean = $values->avg();
        $variance = $values->map(function ($value) use ($mean) {
            return pow($value - $mean, 2);
        })->avg();
        
        return sqrt($variance);
    }

    private function buildUserItemMatrix(): Collection
    {
        // Build user-item interaction matrix for matrix factorization
        $matrix = collect();
        
        $users = User::all();
        foreach ($users as $user) {
            $userInteractions = $this->getUserInteractionData($user->id);
            $userRow = collect();
            
            $allProperties = Property::pluck('id');
            foreach ($allProperties as $propertyId) {
                $rating = 0;
                
                // Check if user favorited this property
                foreach ($userInteractions['favorite_properties'] as $favorite) {
                    if ($favorite['property_id'] == $propertyId) {
                        $rating = 5; // High rating for favorites
                        break;
                    }
                }
                
                // Check if user viewed this property
                if ($rating == 0) {
                    foreach ($userInteractions['viewed_properties'] as $view) {
                        if (isset($view['property_id']) && $view['property_id'] == $propertyId) {
                            $rating = 3; // Medium rating for views
                            break;
                        }
                    }
                }
                
                $userRow->put($propertyId, $rating);
            }
            
            $matrix->put($user->id, $userRow);
        }
        
        return $matrix;
    }

    private function performMatrixDecomposition(Collection $matrix, int $userId): Collection
    {
        // Simplified matrix factorization
        $recommendations = collect();
        
        if (!$matrix->has($userId)) {
            return $recommendations;
        }
        
        $userRow = $matrix->get($userId);
        $zeroRatedProperties = $userRow->filter(function ($rating) {
            return $rating == 0;
        });
        
        foreach ($zeroRatedProperties as $propertyId => $rating) {
            $score = 0;
            $similaritySum = 0;
            
            // Find similar users and predict rating
            foreach ($matrix as $otherUserId => $otherUserRow) {
                if ($otherUserId != $userId && $otherUserRow->get($propertyId, 0) > 0) {
                    $similarity = $this->calculateUserSimilarity($userRow, $otherUserRow);
                    $score += $similarity * $otherUserRow->get($propertyId);
                    $similaritySum += abs($similarity);
                }
            }
            
            if ($similaritySum > 0) {
                $predictedRating = $score / $similaritySum;
                $recommendations->put($propertyId, $predictedRating);
            }
        }
        
        return $recommendations;
    }

    private function calculateUserSimilarity(Collection $user1, Collection $user2): float
    {
        $commonProperties = $user1->keys()->intersect($user2->keys());
        
        if ($commonProperties->isEmpty()) {
            return 0;
        }
        
        $sum1 = $sum2 = $sum1Sq = $sum2Sq = $sumProducts = 0;
        $n = $commonProperties->count();
        
        foreach ($commonProperties as $propertyId) {
            $rating1 = $user1->get($propertyId, 0);
            $rating2 = $user2->get($propertyId, 0);
            
            $sum1 += $rating1;
            $sum2 += $rating2;
            $sum1Sq += pow($rating1, 2);
            $sum2Sq += pow($rating2, 2);
            $sumProducts += $rating1 * $rating2;
        }
        
        $numerator = $sumProducts - (($sum1 * $sum2) / $n);
        $denominator = sqrt(($sum1Sq - pow($sum1, 2) / $n) * ($sum2Sq - pow($sum2, 2) / $n));
        
        return $denominator == 0 ? 0 : $numerator / $denominator;
    }

    private function extractUserFeatureVector(int $userId): array
    {
        $user = User::with('profile')->find($userId);
        $interactions = $this->getUserInteractionData($userId);
        
        // Create feature vector representing user preferences
        return [
            'avg_price_preference' => $this->calculateAvgPricePreference($interactions),
            'preferred_bedrooms' => $this->calculateAvgBedroomPreference($interactions),
            'preferred_bathrooms' => $this->calculateAvgBathroomPreference($interactions),
            'location_diversity' => $this->calculateLocationDiversity($interactions),
            'category_diversity' => $this->calculateCategoryDiversity($interactions),
            'booking_frequency' => count($interactions['bookings']),
            'favorites_count' => count($interactions['favorite_properties'])
        ];
    }

    private function extractPropertyFeatureVectors(): array
    {
        $vectors = [];
        $properties = Property::with('category')->get();
        
        foreach ($properties as $property) {
            $vectors[$property->id] = [
                'price_normalized' => $this->normalizePrice($property->price),
                'bedrooms' => $property->bedrooms,
                'bathrooms' => $property->bathrooms,
                'sqft_normalized' => $this->normalizeSqft($property->sqft),
                'is_featured' => $property->is_featured ? 1 : 0,
                'category_id' => $property->category_id,
                'location_hash' => crc32($property->location) % 1000 // Simple location encoding
            ];
        }
        
        return $vectors;
    }

    private function calculateCosineSimilarity(array $vector1, array $vector2): float
    {
        $dotProduct = 0;
        $norm1 = $norm2 = 0;
        
        foreach ($vector1 as $key => $value) {
            if (isset($vector2[$key])) {
                $dotProduct += $value * $vector2[$key];
                $norm1 += pow($value, 2);
                $norm2 += pow($vector2[$key], 2);
            }
        }
        
        $norm1 = sqrt($norm1);
        $norm2 = sqrt($norm2);
        
        return ($norm1 * $norm2) == 0 ? 0 : $dotProduct / ($norm1 * $norm2);
    }

    private function analyzeSessionActivity(array $sessionActivity): array
    {
        return [
            'categories' => collect($sessionActivity['viewed_categories'] ?? []),
            'price_range' => $sessionActivity['price_range'] ?? ['min' => 0, 'max' => PHP_INT_MAX],
            'locations' => collect($sessionActivity['searched_locations'] ?? [])
        ];
    }

    private function calculatePropertyFeatureSimilarity(Property $property1, Property $property2): float
    {
        $bedroomSimilarity = 1 - abs($property1->bedrooms - $property2->bedrooms) / max($property1->bedrooms, $property2->bedrooms, 1);
        $bathroomSimilarity = 1 - abs($property1->bathrooms - $property2->bathrooms) / max($property1->bathrooms, $property2->bathrooms, 1);
        $sqftSimilarity = 1 - abs($property1->sqft - $property2->sqft) / max($property1->sqft, $property2->sqft, 1);
        
        return ($bedroomSimilarity + $bathroomSimilarity + $sqftSimilarity) / 3;
    }

    // Additional helper methods for feature extraction...
    
    private function calculateAvgPricePreference(array $interactions): float
    {
        $prices = collect();
        
        foreach ($interactions['favorite_properties'] as $favorite) {
            $prices->push($favorite['price']);
        }
        
        return $prices->isEmpty() ? 0 : $prices->avg();
    }

    private function calculateAvgBedroomPreference(array $interactions): float
    {
        $bedrooms = collect();
        
        foreach ($interactions['viewed_properties'] as $view) {
            if (isset($view['property_id'])) {
                $property = Property::find($view['property_id']);
                if ($property) {
                    $bedrooms->push($property->bedrooms);
                }
            }
        }
        
        return $bedrooms->isEmpty() ? 0 : $bedrooms->avg();
    }

    private function calculateAvgBathroomPreference(array $interactions): float
    {
        $bathrooms = collect();
        
        foreach ($interactions['viewed_properties'] as $view) {
            if (isset($view['property_id'])) {
                $property = Property::find($view['property_id']);
                if ($property) {
                    $bathrooms->push($property->bathrooms);
                }
            }
        }
        
        return $bathrooms->isEmpty() ? 0 : $bathrooms->avg();
    }

    private function calculateLocationDiversity(array $interactions): int
    {
        $locations = collect();
        
        foreach ($interactions['viewed_properties'] as $view) {
            if (isset($view['property_id'])) {
                $property = Property::find($view['property_id']);
                if ($property) {
                    $locations->push($property->location);
                }
            }
        }
        
        return $locations->unique()->count();
    }

    private function calculateCategoryDiversity(array $interactions): int
    {
        $categories = collect();
        
        foreach ($interactions['viewed_properties'] as $view) {
            if (isset($view['property_id'])) {
                $property = Property::find($view['property_id']);
                if ($property) {
                    $categories->push($property->category_id);
                }
            }
        }
        
        return $categories->unique()->count();
    }

    private function normalizePrice(float $price): float
    {
        // Normalize price to 0-1 range based on min/max in database
        $minPrice = Property::min('price') ?: 0;
        $maxPrice = Property::max('price') ?: 1;
        
        return ($price - $minPrice) / ($maxPrice - $minPrice);
    }

    private function normalizeSqft(float $sqft): float
    {
        // Normalize sqft to 0-1 range
        $minSqft = Property::min('sqft') ?: 0;
        $maxSqft = Property::max('sqft') ?: 1;
        
        return ($sqft - $minSqft) / ($maxSqft - $minSqft);
    }
}
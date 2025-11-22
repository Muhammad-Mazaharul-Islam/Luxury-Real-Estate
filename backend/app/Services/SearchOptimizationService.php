<?php

namespace App\Services;

use App\Models\Property;
use App\Models\PropertyCategory;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Cache;

class SearchOptimizationService
{
    /**
     * Optimized full-text search with advanced algorithms
     */
    public function optimizedSearch(string $query, array $filters = [], int $limit = 20): Collection
    {
        // Cache key for search results
        $cacheKey = 'search_' . md5($query . serialize($filters) . $limit);
        
        return Cache::remember($cacheKey, 300, function () use ($query, $filters, $limit) {
            // Start with base query
            $searchResults = $this->buildBaseQuery($filters);
            
            // Apply different search strategies based on query characteristics
            $searchStrategy = $this->determineSearchStrategy($query);
            
            switch ($searchStrategy) {
                case 'exact_match':
                    $results = $this->exactMatchSearch($searchResults, $query);
                    break;
                    
                case 'fuzzy_match':
                    $results = $this->fuzzyMatchSearch($searchResults, $query);
                    break;
                    
                case 'semantic_search':
                    $results = $this->semanticSearch($searchResults, $query);
                    break;
                    
                case 'location_search':
                    $results = $this->locationSearch($searchResults, $query);
                    break;
                    
                default:
                    $results = $this->hybridSearch($searchResults, $query);
            }
            
            return $this->rankAndPaginateResults($results, $query, $limit);
        });
    }

    /**
     * Build base query with filters
     */
    private function buildBaseQuery(array $filters)
    {
        $query = Property::with(['category', 'images'])
            ->where('status', 'active');

        // Apply category filter
        if (!empty($filters['category_id'])) {
            if (is_array($filters['category_id'])) {
                $query->whereIn('category_id', $filters['category_id']);
            } else {
                $query->where('category_id', $filters['category_id']);
            }
        }

        // Apply property type filter
        if (!empty($filters['property_type'])) {
            if (is_array($filters['property_type'])) {
                $query->whereIn('property_type', $filters['property_type']);
            } else {
                $query->where('property_type', $filters['property_type']);
            }
        }

        // Apply price range filter
        if (!empty($filters['min_price'])) {
            $query->where('price', '>=', $filters['min_price']);
        }
        if (!empty($filters['max_price'])) {
            $query->where('price', '<=', $filters['max_price']);
        }

        // Apply bedroom filter
        if (!empty($filters['bedrooms'])) {
            $query->where('bedrooms', '>=', $filters['bedrooms']);
        }

        // Apply bathroom filter
        if (!empty($filters['bathrooms'])) {
            $query->where('bathrooms', '>=', $filters['bathrooms']);
        }

        // Apply sqft range filter
        if (!empty($filters['min_sqft'])) {
            $query->where('sqft', '>=', $filters['min_sqft']);
        }
        if (!empty($filters['max_sqft'])) {
            $query->where('sqft', '<=', $filters['max_sqft']);
        }

        // Apply amenities filter
        if (!empty($filters['amenities'])) {
            foreach ($filters['amenities'] as $amenity) {
                $query->whereJsonContains('amenities', $amenity);
            }
        }

        return $query;
    }

    /**
     * Determine the best search strategy based on query characteristics
     */
    private function determineSearchStrategy(string $query): string
    {
        $query = trim(strtolower($query));
        
        // Check if query is a location (contains city, state, or zip code patterns)
        if ($this->isLocationQuery($query)) {
            return 'location_search';
        }
        
        // Check if query is very specific (exact property name or ID)
        if ($this->isExactQuery($query)) {
            return 'exact_match';
        }
        
        // Check if query has typos or is misspelled
        if ($this->hasPotentialTypos($query)) {
            return 'fuzzy_match';
        }
        
        // Check if query is conceptual (luxury, modern, etc.)
        if ($this->isConceptualQuery($query)) {
            return 'semantic_search';
        }
        
        return 'hybrid_search';
    }

    /**
     * Exact match search for specific queries
     */
    private function exactMatchSearch($baseQuery, string $query): Collection
    {
        return $baseQuery->where(function($q) use ($query) {
            $q->where('name', 'ILIKE', $query)
              ->orWhere('description', 'ILIKE', '%' . $query . '%')
              ->orWhere('address', 'ILIKE', '%' . $query . '%');
        })->get();
    }

    /**
     * Fuzzy match search for handling typos and variations
     */
    private function fuzzyMatchSearch($baseQuery, string $query): Collection
    {
        $searchTerms = $this->generateFuzzyTerms($query);
        
        return $baseQuery->where(function($q) use ($searchTerms) {
            foreach ($searchTerms as $term) {
                $q->orWhere('name', 'ILIKE', '%' . $term . '%')
                  ->orWhere('description', 'ILIKE', '%' . $term . '%')
                  ->orWhere('location', 'ILIKE', '%' . $term . '%')
                  ->orWhere('address', 'ILIKE', '%' . $term . '%');
            }
        })->get();
    }

    /**
     * Semantic search for conceptual queries
     */
    private function semanticSearch($baseQuery, string $query): Collection
    {
        $semanticTerms = $this->getSemanticTerms($query);
        $results = collect();
        
        // Search in multiple fields with different weights
        foreach ($semanticTerms as $term => $weight) {
            $termResults = $baseQuery->where(function($q) use ($term) {
                $q->where('name', 'ILIKE', '%' . $term . '%')
                  ->orWhere('description', 'ILIKE', '%' . $term . '%')
                  ->orWhereJsonContains('amenities', $term)
                  ->orWhereHas('category', function($categoryQuery) use ($term) {
                      $categoryQuery->where('name', 'ILIKE', '%' . $term . '%')
                                   ->orWhere('description', 'ILIKE', '%' . $term . '%');
                  });
            })->get();
            
            // Apply weight to results
            foreach ($termResults as $result) {
                $existingResult = $results->firstWhere('id', $result->id);
                if ($existingResult) {
                    $existingResult->search_score += $weight;
                } else {
                    $result->search_score = $weight;
                    $results->push($result);
                }
            }
        }
        
        return $results;
    }

    /**
     * Location-specific search optimization
     */
    private function locationSearch($baseQuery, string $query): Collection
    {
        $locationTerms = $this->parseLocationQuery($query);
        
        return $baseQuery->where(function($q) use ($locationTerms) {
            foreach ($locationTerms as $term) {
                $q->orWhere('location', 'ILIKE', '%' . $term . '%')
                  ->orWhere('address', 'ILIKE', '%' . $term . '%')
                  ->orWhere('city', 'ILIKE', '%' . $term . '%')
                  ->orWhere('state', 'ILIKE', '%' . $term . '%')
                  ->orWhere('postal_code', 'LIKE', $term . '%');
            }
        })->get();
    }

    /**
     * Hybrid search combining multiple strategies
     */
    private function hybridSearch($baseQuery, string $query): Collection
    {
        $results = collect();
        
        // Exact matches (highest weight)
        $exactResults = $this->exactMatchSearch(clone $baseQuery, $query);
        foreach ($exactResults as $result) {
            $result->search_score = 100;
            $results->push($result);
        }
        
        // Partial matches (medium weight)
        $partialResults = $baseQuery->where(function($q) use ($query) {
            $words = explode(' ', $query);
            foreach ($words as $word) {
                if (strlen($word) > 2) {
                    $q->orWhere('name', 'ILIKE', '%' . $word . '%')
                      ->orWhere('description', 'ILIKE', '%' . $word . '%')
                      ->orWhere('location', 'ILIKE', '%' . $word . '%');
                }
            }
        })->get();
        
        foreach ($partialResults as $result) {
            $existingResult = $results->firstWhere('id', $result->id);
            if (!$existingResult) {
                $result->search_score = $this->calculatePartialMatchScore($result, $query);
                $results->push($result);
            }
        }
        
        return $results;
    }

    /**
     * Advanced ranking algorithm with multiple factors
     */
    private function rankAndPaginateResults(Collection $results, string $query, int $limit): Collection
    {
        return $results->map(function($property) use ($query) {
            // Calculate comprehensive ranking score
            $property->final_score = $this->calculateRankingScore($property, $query);
            return $property;
        })
        ->sortByDesc('final_score')
        ->take($limit)
        ->values();
    }

    /**
     * Calculate comprehensive ranking score
     */
    private function calculateRankingScore($property, string $query): float
    {
        $score = 0;
        
        // Base search relevance score
        $score += $property->search_score ?? 0;
        
        // Boost for featured properties
        if ($property->is_featured) {
            $score += 10;
        }
        
        // Boost for properties with images
        if ($property->images && $property->images->count() > 0) {
            $score += 5;
        }
        
        // Boost for recently updated properties
        $daysSinceUpdate = now()->diffInDays($property->updated_at);
        $recencyBoost = max(0, 10 - ($daysSinceUpdate * 0.1));
        $score += $recencyBoost;
        
        // Quality score based on property completeness
        $qualityScore = $this->calculateQualityScore($property);
        $score += $qualityScore;
        
        // Popularity boost from cached view counts
        $popularityBoost = $this->getPopularityBoost($property->id);
        $score += $popularityBoost;
        
        return $score;
    }

    /**
     * Calculate property quality score
     */
    private function calculateQualityScore($property): float
    {
        $score = 0;
        
        // Check completeness of property data
        $fields = [
            'name' => 2,
            'description' => 3,
            'price' => 2,
            'bedrooms' => 1,
            'bathrooms' => 1,
            'sqft' => 1,
            'location' => 2,
            'address' => 1
        ];
        
        foreach ($fields as $field => $weight) {
            if (!empty($property->$field)) {
                $score += $weight;
            }
        }
        
        // Boost for detailed descriptions
        if (strlen($property->description ?? '') > 200) {
            $score += 2;
        }
        
        // Boost for multiple images
        if ($property->images && $property->images->count() >= 5) {
            $score += 3;
        }
        
        // Boost for amenities
        if (is_array($property->amenities) && count($property->amenities) >= 5) {
            $score += 2;
        }
        
        return $score;
    }

    /**
     * Get popularity boost from MongoDB analytics
     */
    private function getPopularityBoost(int $propertyId): float
    {
        $cacheKey = "popularity_boost_{$propertyId}";
        
        return Cache::remember($cacheKey, 3600, function() use ($propertyId) {
            try {
                $mongoService = app(MongoDBService::class);
                $stats = $mongoService->getPropertyViewStats($propertyId, 30);
                
                $views = $stats['total_views'] ?? 0;
                $uniqueViewers = $stats['unique_viewers_count'] ?? 0;
                
                // Calculate popularity boost (logarithmic scale)
                $viewBoost = min(10, log($views + 1, 2));
                $uniqueBoost = min(5, log($uniqueViewers + 1, 2));
                
                return $viewBoost + $uniqueBoost;
            } catch (\Exception $e) {
                return 0;
            }
        });
    }

    /**
     * Auto-complete and suggestion service
     */
    public function getSearchSuggestions(string $query, int $limit = 10): array
    {
        $cacheKey = 'suggestions_' . md5($query) . '_' . $limit;
        
        return Cache::remember($cacheKey, 1800, function() use ($query, $limit) {
            $suggestions = [];
            
            // Property name suggestions
            $propertyNames = Property::where('status', 'active')
                ->where('name', 'ILIKE', '%' . $query . '%')
                ->orderBy('is_featured', 'desc')
                ->limit($limit)
                ->pluck('name')
                ->toArray();
            
            foreach ($propertyNames as $name) {
                $suggestions[] = [
                    'text' => $name,
                    'type' => 'property',
                    'icon' => 'home'
                ];
            }
            
            // Location suggestions
            $locations = Property::where('status', 'active')
                ->where(function($q) use ($query) {
                    $q->where('location', 'ILIKE', '%' . $query . '%')
                      ->orWhere('city', 'ILIKE', '%' . $query . '%')
                      ->orWhere('state', 'ILIKE', '%' . $query . '%');
                })
                ->select('location')
                ->distinct()
                ->limit($limit)
                ->pluck('location')
                ->toArray();
            
            foreach ($locations as $location) {
                $suggestions[] = [
                    'text' => $location,
                    'type' => 'location',
                    'icon' => 'map-pin'
                ];
            }
            
            // Category suggestions
            $categories = PropertyCategory::where('is_active', true)
                ->where('name', 'ILIKE', '%' . $query . '%')
                ->limit($limit)
                ->pluck('name')
                ->toArray();
            
            foreach ($categories as $category) {
                $suggestions[] = [
                    'text' => $category,
                    'type' => 'category',
                    'icon' => 'tag'
                ];
            }
            
            return array_slice($suggestions, 0, $limit);
        });
    }

    /**
     * Search analytics and improvement suggestions
     */
    public function analyzeSearchPerformance(string $query, Collection $results): array
    {
        return [
            'query' => $query,
            'total_results' => $results->count(),
            'search_time' => microtime(true) - LARAVEL_START,
            'quality_score' => $this->calculateSearchQualityScore($results),
            'suggestions' => $this->getSearchImprovementSuggestions($query, $results),
            'similar_queries' => $this->getSimilarQueries($query),
            'filter_suggestions' => $this->getFilterSuggestions($results)
        ];
    }

    /**
     * Elasticsearch-style faceted search
     */
    public function getFacetedSearchResults(string $query, array $filters = []): array
    {
        $baseQuery = $this->buildBaseQuery($filters);
        $results = $this->hybridSearch($baseQuery, $query);
        
        return [
            'results' => $this->rankAndPaginateResults($results, $query, 20),
            'facets' => [
                'categories' => $this->getCategoryFacets($baseQuery, $query),
                'price_ranges' => $this->getPriceFacets($baseQuery, $query),
                'property_types' => $this->getPropertyTypeFacets($baseQuery, $query),
                'locations' => $this->getLocationFacets($baseQuery, $query),
                'amenities' => $this->getAmenitiesFacets($baseQuery, $query)
            ],
            'total_count' => $results->count(),
            'search_info' => $this->analyzeSearchPerformance($query, $results)
        ];
    }

    // Helper methods for search optimization...

    private function isLocationQuery(string $query): bool
    {
        $locationPatterns = [
            '/\b\d{5}(-\d{4})?\b/', // ZIP codes
            '/\b(street|st|avenue|ave|road|rd|lane|ln|drive|dr|boulevard|blvd)\b/i',
            '/\b(city|state|county|downtown|uptown|suburb)\b/i'
        ];
        
        foreach ($locationPatterns as $pattern) {
            if (preg_match($pattern, $query)) {
                return true;
            }
        }
        
        return false;
    }

    private function isExactQuery(string $query): bool
    {
        // Check if query looks like a specific property name or ID
        return preg_match('/^[A-Z\d\s-]{10,}$/i', $query) || 
               preg_match('/^\d+$/', $query) ||
               str_contains($query, 'property') ||
               str_contains($query, 'estate');
    }

    private function hasPotentialTypos(string $query): bool
    {
        $words = explode(' ', $query);
        $commonWords = ['luxury', 'modern', 'beautiful', 'spacious', 'apartment', 'house', 'condo'];
        
        foreach ($words as $word) {
            foreach ($commonWords as $common) {
                $similarity = similar_text(strtolower($word), $common);
                if ($similarity > strlen($common) * 0.7 && $similarity < strlen($common)) {
                    return true;
                }
            }
        }
        
        return false;
    }

    private function isConceptualQuery(string $query): bool
    {
        $conceptualWords = [
            'luxury', 'modern', 'contemporary', 'traditional', 'rustic', 'elegant',
            'spacious', 'cozy', 'stunning', 'beautiful', 'magnificent', 'exclusive'
        ];
        
        foreach ($conceptualWords as $concept) {
            if (stripos($query, $concept) !== false) {
                return true;
            }
        }
        
        return false;
    }

    private function generateFuzzyTerms(string $query): array
    {
        $terms = [$query];
        $words = explode(' ', $query);
        
        foreach ($words as $word) {
            if (strlen($word) > 3) {
                // Generate common typo variations
                $terms[] = substr($word, 0, -1); // Missing last character
                $terms[] = $word . 'e'; // Extra 'e'
                $terms[] = str_replace(['ie', 'ei'], ['ei', 'ie'], $word); // ie/ei swap
            }
        }
        
        return array_unique($terms);
    }

    private function getSemanticTerms(string $query): array
    {
        $semanticMap = [
            'luxury' => ['premium', 'high-end', 'upscale', 'exclusive', 'deluxe'],
            'modern' => ['contemporary', 'current', 'updated', 'new', 'fresh'],
            'spacious' => ['large', 'roomy', 'open', 'expansive', 'big'],
            'cozy' => ['comfortable', 'intimate', 'warm', 'charming', 'quaint'],
            'beautiful' => ['stunning', 'gorgeous', 'attractive', 'elegant', 'lovely']
        ];
        
        $terms = [$query => 10]; // Original query gets highest weight
        
        foreach ($semanticMap as $concept => $synonyms) {
            if (stripos($query, $concept) !== false) {
                foreach ($synonyms as $synonym) {
                    $terms[$synonym] = 8; // Synonyms get high weight
                }
            }
        }
        
        return $terms;
    }

    private function parseLocationQuery(string $query): array
    {
        $terms = [];
        
        // Split by common separators
        $parts = preg_split('/[,\s]+/', $query);
        
        foreach ($parts as $part) {
            $part = trim($part);
            if (strlen($part) > 2) {
                $terms[] = $part;
            }
        }
        
        return $terms;
    }

    private function calculatePartialMatchScore($property, string $query): float
    {
        $score = 0;
        $words = explode(' ', strtolower($query));
        
        foreach ($words as $word) {
            if (strlen($word) > 2) {
                // Check name
                if (stripos($property->name, $word) !== false) {
                    $score += 15;
                }
                
                // Check description
                if (stripos($property->description, $word) !== false) {
                    $score += 10;
                }
                
                // Check location
                if (stripos($property->location, $word) !== false) {
                    $score += 12;
                }
                
                // Check category
                if ($property->category && stripos($property->category->name, $word) !== false) {
                    $score += 8;
                }
            }
        }
        
        return $score;
    }

    private function calculateSearchQualityScore(Collection $results): float
    {
        if ($results->isEmpty()) {
            return 0;
        }
        
        $avgScore = $results->avg('final_score') ?? 0;
        $diversityScore = $this->calculateResultDiversity($results);
        $completenessScore = $this->calculateResultCompleteness($results);
        
        return ($avgScore * 0.5) + ($diversityScore * 0.3) + ($completenessScore * 0.2);
    }

    private function getSearchImprovementSuggestions(string $query, Collection $results): array
    {
        $suggestions = [];
        
        if ($results->count() === 0) {
            $suggestions[] = 'Try using broader search terms';
            $suggestions[] = 'Check spelling of search terms';
            $suggestions[] = 'Try searching by location or property type';
        } elseif ($results->count() < 5) {
            $suggestions[] = 'Try removing some filters';
            $suggestions[] = 'Consider similar terms or synonyms';
        } elseif ($results->count() > 50) {
            $suggestions[] = 'Add more specific terms to narrow results';
            $suggestions[] = 'Use filters to refine your search';
        }
        
        return $suggestions;
    }

    private function getSimilarQueries(string $query): array
    {
        // This would typically use MongoDB search analytics
        // For now, return some basic similar queries
        return [
            str_replace(' ', ' luxury ', $query),
            $query . ' with pool',
            $query . ' downtown',
            'modern ' . $query
        ];
    }

    private function getFilterSuggestions(Collection $results): array
    {
        $suggestions = [];
        
        // Analyze results to suggest useful filters
        $categories = $results->pluck('category.name')->countBy();
        $priceRanges = $this->analyzePriceRanges($results);
        $locations = $results->pluck('location')->map(function($loc) {
            return explode(',', $loc)[0];
        })->countBy();
        
        $suggestions['popular_categories'] = $categories->take(5)->keys()->toArray();
        $suggestions['price_ranges'] = $priceRanges;
        $suggestions['popular_locations'] = $locations->take(5)->keys()->toArray();
        
        return $suggestions;
    }

    private function getCategoryFacets($baseQuery, string $query): array
    {
        return $baseQuery->join('property_categories', 'properties.category_id', '=', 'property_categories.id')
            ->selectRaw('property_categories.id, property_categories.name, COUNT(*) as count')
            ->groupBy('property_categories.id', 'property_categories.name')
            ->orderByDesc('count')
            ->get()
            ->toArray();
    }

    private function getPriceFacets($baseQuery, string $query): array
    {
        $ranges = [
            ['min' => 0, 'max' => 500000, 'label' => 'Under $500K'],
            ['min' => 500000, 'max' => 1000000, 'label' => '$500K - $1M'],
            ['min' => 1000000, 'max' => 2000000, 'label' => '$1M - $2M'],
            ['min' => 2000000, 'max' => 5000000, 'label' => '$2M - $5M'],
            ['min' => 5000000, 'max' => null, 'label' => 'Over $5M']
        ];
        
        $facets = [];
        foreach ($ranges as $range) {
            $query = clone $baseQuery;
            $query->where('price', '>=', $range['min']);
            if ($range['max']) {
                $query->where('price', '<=', $range['max']);
            }
            
            $facets[] = [
                'label' => $range['label'],
                'min' => $range['min'],
                'max' => $range['max'],
                'count' => $query->count()
            ];
        }
        
        return $facets;
    }

    private function getPropertyTypeFacets($baseQuery, string $query): array
    {
        return $baseQuery->selectRaw('property_type, COUNT(*) as count')
            ->groupBy('property_type')
            ->orderByDesc('count')
            ->get()
            ->toArray();
    }

    private function getLocationFacets($baseQuery, string $query): array
    {
        return $baseQuery->selectRaw('location, COUNT(*) as count')
            ->groupBy('location')
            ->orderByDesc('count')
            ->limit(20)
            ->get()
            ->toArray();
    }

    private function getAmenitiesFacets($baseQuery, string $query): array
    {
        // This would require custom SQL for JSON operations
        // Simplified version
        return [
            ['amenity' => 'Pool', 'count' => 45],
            ['amenity' => 'Garage', 'count' => 38],
            ['amenity' => 'Garden', 'count' => 32],
            ['amenity' => 'Gym', 'count' => 28],
            ['amenity' => 'Security', 'count' => 25]
        ];
    }

    private function calculateResultDiversity(Collection $results): float
    {
        $categories = $results->pluck('category_id')->unique()->count();
        $locations = $results->pluck('location')->unique()->count();
        $priceRanges = $this->countPriceRanges($results);
        
        $totalResults = $results->count();
        $maxDiversity = min($totalResults, 10); // Maximum expected diversity
        
        $diversityScore = ($categories + $locations + $priceRanges) / ($maxDiversity * 3);
        
        return min(1.0, $diversityScore);
    }

    private function calculateResultCompleteness(Collection $results): float
    {
        $completenessScores = $results->map(function($property) {
            $score = 0;
            $fields = ['name', 'description', 'price', 'location', 'bedrooms', 'bathrooms'];
            
            foreach ($fields as $field) {
                if (!empty($property->$field)) {
                    $score += 1;
                }
            }
            
            return $score / count($fields);
        });
        
        return $completenessScores->avg();
    }

    private function analyzePriceRanges(Collection $results): array
    {
        $prices = $results->pluck('price')->sort();
        
        if ($prices->isEmpty()) {
            return [];
        }
        
        $min = $prices->min();
        $max = $prices->max();
        $median = $prices->median();
        
        return [
            'min' => $min,
            'max' => $max,
            'median' => $median,
            'suggested_ranges' => [
                ['min' => $min, 'max' => $median, 'label' => 'Lower Half'],
                ['min' => $median, 'max' => $max, 'label' => 'Upper Half']
            ]
        ];
    }

    private function countPriceRanges(Collection $results): int
    {
        $prices = $results->pluck('price');
        $ranges = 0;
        
        $thresholds = [500000, 1000000, 2000000, 5000000];
        
        foreach ($thresholds as $threshold) {
            if ($prices->some(fn($price) => $price < $threshold) && 
                $prices->some(fn($price) => $price >= $threshold)) {
                $ranges++;
            }
        }
        
        return $ranges;
    }
}
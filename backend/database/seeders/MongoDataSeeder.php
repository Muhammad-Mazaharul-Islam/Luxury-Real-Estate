<?php

namespace Database\Seeders;

use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;
use App\Services\MongoDBService;
use App\Models\Property;
use App\Models\User;
use Carbon\Carbon;

class MongoDataSeeder extends Seeder
{
    protected $mongoService;

    public function __construct()
    {
        $this->mongoService = new MongoDBService();
    }

    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $this->command->info('🍃 Creating MongoDB analytics and flexible data...');

        $properties = Property::all();
        $users = User::where('role', 'customer')->get();

        if ($properties->isEmpty() || $users->isEmpty()) {
            $this->command->warn('⚠️ No properties or users found. Please run PropertySeeder and UserSeeder first.');
            return;
        }

        // Create property analytics data
        $this->createPropertyAnalytics($properties, $users);
        
        // Create search analytics
        $this->createSearchAnalytics($users);
        
        // Create user activity logs
        $this->createUserActivityLogs($users, $properties);
        
        // Create property metadata
        $this->createPropertyMetadata($properties);

        $this->command->info('✅ Successfully populated MongoDB with analytics and flexible data');
        $this->displayMongoSummary();
    }

    private function createPropertyAnalytics($properties, $users)
    {
        $this->command->info('📊 Creating property view analytics...');

        foreach ($properties as $property) {
            // Generate views over the last 3 months
            $viewCount = rand(50, 500);
            
            for ($i = 0; $i < $viewCount; $i++) {
                $user = $users->random();
                $viewDate = now()->subDays(rand(1, 90));
                
                $this->mongoService->trackPropertyView($property->id, $user->id, [
                    'user_location' => $this->getRandomLocation(),
                    'device_type' => $this->getRandomDevice(),
                    'browser' => $this->getRandomBrowser(),
                    'source' => $this->getRandomSource(),
                    'session_duration' => rand(30, 600), // 30 seconds to 10 minutes
                    'pages_viewed' => rand(1, 8),
                    'viewed_images' => rand(1, 6),
                    'viewed_3d_model' => rand(0, 1) === 1,
                    'contacted_agent' => rand(0, 10) === 1, // 10% contact rate
                    'added_to_favorites' => rand(0, 20) === 1, // 5% favorite rate
                    'timestamp' => $viewDate,
                    'ip_address' => $this->getRandomIpAddress(),
                    'referrer' => $this->getRandomReferrer()
                ]);
            }
        }

        $this->command->info('✅ Created property view analytics');
    }

    private function createSearchAnalytics($users)
    {
        $this->command->info('🔍 Creating search analytics...');

        $searchTerms = [
            'luxury villa', 'waterfront property', 'penthouse', 'beach house',
            'mansion', 'estate', 'condo', 'apartment', 'townhouse',
            'Beverly Hills', 'Manhattan', 'Miami Beach', 'Malibu',
            'pool', 'ocean view', 'mountain view', 'modern',
            'contemporary', 'traditional', 'new construction'
        ];

        $locations = [
            'Beverly Hills, CA', 'Manhattan, NY', 'Miami Beach, FL',
            'Malibu, CA', 'San Francisco, CA', 'Aspen, CO',
            'Hamptons, NY', 'Newport Beach, CA'
        ];

        // Generate 200 searches
        for ($i = 0; $i < 200; $i++) {
            $user = $users->random();
            $searchDate = now()->subDays(rand(1, 60));
            
            $searchData = [
                'user_id' => $user->id,
                'query' => $searchTerms[array_rand($searchTerms)],
                'location' => rand(0, 1) ? $locations[array_rand($locations)] : null,
                'price_min' => rand(0, 1) ? rand(1000000, 5000000) : null,
                'price_max' => rand(0, 1) ? rand(10000000, 50000000) : null,
                'bedrooms' => rand(0, 1) ? rand(2, 8) : null,
                'bathrooms' => rand(0, 1) ? rand(2, 6) : null,
                'property_type' => rand(0, 1) ? ['house', 'condo', 'villa', 'penthouse'][array_rand(['house', 'condo', 'villa', 'penthouse'])] : null,
                'session_id' => 'session_' . substr(md5(uniqid()), 0, 16),
                'search_duration' => rand(10, 180), // 10 seconds to 3 minutes
                'device_type' => $this->getRandomDevice(),
                'timestamp' => $searchDate
            ];
            
            $resultsCount = rand(5, 50);

            $this->mongoService->trackSearchQuery($searchData, $resultsCount, $user->id);
        }

        $this->command->info('✅ Created search analytics');
    }

    private function createUserActivityLogs($users, $properties)
    {
        $this->command->info('👥 Creating user activity logs...');

        $activities = [
            'login', 'logout', 'profile_update', 'password_change',
            'property_view', 'property_like', 'property_share',
            'search_performed', 'filter_applied', 'contact_agent',
            'booking_created', 'payment_made', 'tour_scheduled'
        ];

        foreach ($users as $user) {
            $activityCount = rand(10, 50);
            
            for ($i = 0; $i < $activityCount; $i++) {
                $activity = $activities[array_rand($activities)];
                $activityDate = now()->subDays(rand(1, 30));
                
                $activityData = [
                    'user_id' => $user->id,
                    'activity_type' => $activity,
                    'activity_data' => $this->getActivityData($activity, $properties),
                    'ip_address' => $this->getRandomIpAddress(),
                    'user_agent' => $this->getRandomUserAgent(),
                    'timestamp' => $activityDate,
                    'session_id' => 'session_' . substr(md5(uniqid()), 0, 16)
                ];

                $this->mongoService->insert('user_activity', $activityData);
            }
        }

        $this->command->info('✅ Created user activity logs');
    }

    private function createPropertyMetadata($properties)
    {
        $this->command->info('🏠 Creating property metadata...');

        foreach ($properties as $property) {
            $metadata = [
                'seo_title' => $property->name . ' - Luxury Real Estate',
                'seo_description' => substr($property->description, 0, 160),
                'seo_keywords' => $this->generateSeoKeywords($property),
                'virtual_tour_config' => [
                    'initial_view' => ['x' => 0, 'y' => 0, 'z' => 5],
                    'hotspots' => $this->generateVirtualTourHotspots(),
                    'background_music' => rand(0, 1) === 1,
                    'narration' => rand(0, 1) === 1
                ],
                'marketing_tags' => $this->generateMarketingTags($property),
                'investment_analysis' => [
                    'estimated_appreciation' => rand(3, 12) . '%',
                    'rental_yield' => rand(2, 8) . '%',
                    'market_demand' => ['High', 'Medium', 'Very High'][array_rand(['High', 'Medium', 'Very High'])],
                    'comparable_sales' => rand(3, 8),
                    'days_on_market_avg' => rand(30, 180)
                ],
                'energy_efficiency' => [
                    'rating' => ['A+', 'A', 'B+', 'B'][array_rand(['A+', 'A', 'B+', 'B'])],
                    'solar_panels' => rand(0, 1) === 1,
                    'smart_home_score' => rand(60, 100),
                    'sustainability_features' => $this->getSustainabilityFeatures()
                ],
                'neighborhood_data' => [
                    'walkability_score' => rand(50, 100),
                    'transit_score' => rand(30, 90),
                    'school_rating' => rand(7, 10),
                    'crime_rate' => ['Very Low', 'Low', 'Average'][array_rand(['Very Low', 'Low', 'Average'])],
                    'nearby_amenities' => $this->getNearbyAmenities()
                ],
                'last_updated' => now(),
                'view_preferences' => [
                    'most_viewed_rooms' => ['master_bedroom', 'living_room', 'kitchen'],
                    'popular_features' => ['pool', 'view', 'smart_home'],
                    'avg_viewing_time' => rand(180, 600) // seconds
                ]
            ];

            $this->mongoService->storePropertyMetadata($property->id, $metadata);
        }

        $this->command->info('✅ Created property metadata');
    }

    private function getRandomLocation()
    {
        $locations = [
            'Los Angeles, CA', 'New York, NY', 'Miami, FL', 'San Francisco, CA',
            'Chicago, IL', 'Houston, TX', 'Boston, MA', 'Seattle, WA',
            'Denver, CO', 'Austin, TX', 'London, UK', 'Toronto, Canada',
            'Sydney, Australia', 'Tokyo, Japan'
        ];

        return $locations[array_rand($locations)];
    }

    private function getRandomDevice()
    {
        return ['desktop', 'mobile', 'tablet'][array_rand(['desktop', 'mobile', 'tablet'])];
    }

    private function getRandomBrowser()
    {
        return ['Chrome', 'Safari', 'Firefox', 'Edge'][array_rand(['Chrome', 'Safari', 'Firefox', 'Edge'])];
    }

    private function getRandomSource()
    {
        return ['direct', 'google', 'facebook', 'instagram', 'email', 'referral'][array_rand(['direct', 'google', 'facebook', 'instagram', 'email', 'referral'])];
    }

    private function getRandomIpAddress()
    {
        return rand(1, 255) . '.' . rand(1, 255) . '.' . rand(1, 255) . '.' . rand(1, 255);
    }

    private function getRandomReferrer()
    {
        $referrers = [
            'https://google.com', 'https://facebook.com', 'https://instagram.com',
            'https://luxuryrealestate.com', 'https://realtor.com', 'direct'
        ];

        return $referrers[array_rand($referrers)];
    }

    private function getRandomUserAgent()
    {
        $userAgents = [
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
            'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36',
            'Mozilla/5.0 (iPhone; CPU iPhone OS 14_7_1 like Mac OS X) AppleWebKit/605.1.15',
            'Mozilla/5.0 (Android 11; Mobile; rv:68.0) Gecko/68.0 Firefox/88.0'
        ];

        return $userAgents[array_rand($userAgents)];
    }

    private function getActivityData($activity, $properties)
    {
        switch ($activity) {
            case 'property_view':
                return ['property_id' => $properties->random()->id];
            case 'property_like':
                return ['property_id' => $properties->random()->id, 'action' => 'like'];
            case 'property_share':
                return ['property_id' => $properties->random()->id, 'platform' => ['facebook', 'twitter', 'email'][array_rand(['facebook', 'twitter', 'email'])]];
            case 'search_performed':
                return ['query' => 'luxury villa', 'results_count' => rand(5, 50)];
            case 'contact_agent':
                return ['property_id' => $properties->random()->id, 'message_sent' => true];
            default:
                return [];
        }
    }

    private function generateSeoKeywords($property)
    {
        $baseKeywords = [
            'luxury real estate', 'premium property', $property->location,
            $property->property_type, 'luxury home', 'high-end property'
        ];

        if (in_array('pool', $property->amenities ?? [])) {
            $baseKeywords[] = 'property with pool';
        }

        if (in_array('ocean_views', $property->features ?? [])) {
            $baseKeywords[] = 'ocean view property';
        }

        return implode(', ', array_slice($baseKeywords, 0, 8));
    }

    private function generateVirtualTourHotspots()
    {
        return [
            ['name' => 'Living Room', 'x' => 10, 'y' => 5, 'z' => 0],
            ['name' => 'Kitchen', 'x' => -5, 'y' => 8, 'z' => 0],
            ['name' => 'Master Bedroom', 'x' => 15, 'y' => -10, 'z' => 5],
            ['name' => 'Pool Area', 'x' => 0, 'y' => 20, 'z' => -2]
        ];
    }

    private function generateMarketingTags($property)
    {
        $allTags = [
            'luxury', 'exclusive', 'premium', 'waterfront', 'modern',
            'contemporary', 'spacious', 'elegant', 'sophisticated',
            'prime location', 'investment opportunity', 'move-in ready'
        ];

        return array_slice($allTags, 0, rand(4, 8));
    }

    private function getSustainabilityFeatures()
    {
        $features = [
            'LED lighting', 'energy efficient appliances', 'smart thermostats',
            'low flow fixtures', 'sustainable materials', 'green roof',
            'rainwater harvesting', 'electric vehicle charging'
        ];

        return array_slice($features, 0, rand(3, 6));
    }

    private function getNearbyAmenities()
    {
        $amenities = [
            'shopping centers', 'restaurants', 'parks', 'schools',
            'hospitals', 'airports', 'beaches', 'golf courses',
            'fitness centers', 'cultural attractions'
        ];

        return array_slice($amenities, 0, rand(4, 7));
    }

    private function displayMongoSummary()
    {
        $this->command->info("\n🍃 MongoDB Data Summary:");
        $this->command->info("   📊 Property Analytics: View tracking and engagement metrics");
        $this->command->info("   🔍 Search Analytics: User search patterns and preferences");
        $this->command->info("   👥 User Activity: Comprehensive activity logging");
        $this->command->info("   🏠 Property Metadata: SEO, virtual tours, and market data");
        $this->command->info("   ✅ All MongoDB collections populated successfully");
    }
}
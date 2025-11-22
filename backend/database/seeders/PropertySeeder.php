<?php

namespace Database\Seeders;

use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;
use App\Models\Property;
use App\Models\PropertyCategory;
use App\Models\PropertyImage;
use App\Models\Property3DModel;

class PropertySeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $this->command->info('🏡 Creating luxury properties...');

        $categories = PropertyCategory::all();
        
        $luxuryProperties = [
            // Beverly Hills Properties
            [
                'name' => 'Beverly Hills Modern Masterpiece',
                'description' => 'Stunning contemporary estate featuring floor-to-ceiling windows, infinity pool, and breathtaking city views. This architectural marvel spans 12,000 sq ft with 7 bedrooms, 9 bathrooms, and a 3-car garage. Features include a wine cellar, home theater, gym, and smart home automation throughout.',
                'location' => 'Beverly Hills, CA',
                'address' => '1234 Mulholland Drive, Beverly Hills, CA 90210',
                'latitude' => 34.0901,
                'longitude' => -118.4065,
                'price' => 15750000,
                'bedrooms' => 7,
                'bathrooms' => 9.5,
                'sqft' => 12000,
                'lot_size' => 35000,
                'year_built' => 2021,
                'property_type' => 'house',
                'amenities' => ['pool', 'gym', 'wine_cellar', 'home_theater', 'smart_home', 'security_system'],
                'features' => ['city_views', 'modern_architecture', 'eco_friendly', 'guest_house', 'outdoor_kitchen'],
                'is_featured' => true,
                'virtual_tour_url' => 'https://example.com/virtual-tours/beverly-hills-masterpiece'
            ],
            // Manhattan Penthouse
            [
                'name' => 'Manhattan Sky Palace Penthouse',
                'description' => 'Extraordinary penthouse offering panoramic views of Central Park and the Manhattan skyline. This 8,500 sq ft residence features 5 bedrooms, 6 bathrooms, 14-foot ceilings, and a private rooftop terrace. Includes private elevator access, chef\'s kitchen, library, and concierge services.',
                'location' => 'Manhattan, NY',
                'address' => '432 Park Avenue, New York, NY 10022',
                'latitude' => 40.7614,
                'longitude' => -73.9776,
                'price' => 28500000,
                'bedrooms' => 5,
                'bathrooms' => 6.5,
                'sqft' => 8500,
                'lot_size' => null,
                'year_built' => 2020,
                'property_type' => 'penthouse',
                'amenities' => ['concierge', 'doorman', 'gym', 'rooftop_terrace', 'private_elevator', 'wine_storage'],
                'features' => ['park_views', 'skyline_views', 'luxury_finishes', 'smart_home', 'library'],
                'is_featured' => true,
                'virtual_tour_url' => 'https://example.com/virtual-tours/manhattan-penthouse'
            ],
            // Miami Waterfront Villa
            [
                'name' => 'Miami Beach Waterfront Estate',
                'description' => 'Spectacular waterfront villa on exclusive Star Island with 150 feet of water frontage. This 10,000 sq ft estate features 6 bedrooms, 8 bathrooms, resort-style pool, private dock, and panoramic bay views. Includes guest house, wine cellar, and lush tropical landscaping.',
                'location' => 'Miami Beach, FL',
                'address' => '567 N Bay Road, Miami Beach, FL 33154',
                'latitude' => 25.7617,
                'longitude' => -80.1918,
                'price' => 22000000,
                'bedrooms' => 6,
                'bathrooms' => 8.0,
                'sqft' => 10000,
                'lot_size' => 28000,
                'year_built' => 2019,
                'property_type' => 'villa',
                'amenities' => ['private_dock', 'pool', 'spa', 'wine_cellar', 'guest_house', 'tropical_gardens'],
                'features' => ['waterfront', 'bay_views', 'resort_style', 'private_beach', 'boat_access'],
                'is_featured' => true,
                'virtual_tour_url' => 'https://example.com/virtual-tours/miami-waterfront'
            ],
            // Malibu Beach House
            [
                'name' => 'Malibu Oceanfront Sanctuary',
                'description' => 'Contemporary beachfront home with unobstructed ocean views and direct beach access. This 6,500 sq ft residence features 4 bedrooms, 5 bathrooms, floor-to-ceiling windows, and seamless indoor-outdoor living. Includes infinity pool, outdoor kitchen, and private beach.',
                'location' => 'Malibu, CA',
                'address' => '789 Pacific Coast Highway, Malibu, CA 90265',
                'latitude' => 34.0259,
                'longitude' => -118.7798,
                'price' => 18900000,
                'bedrooms' => 4,
                'bathrooms' => 5.0,
                'sqft' => 6500,
                'lot_size' => 12000,
                'year_built' => 2018,
                'property_type' => 'house',
                'amenities' => ['private_beach', 'infinity_pool', 'outdoor_kitchen', 'spa', 'wine_cellar'],
                'features' => ['ocean_views', 'beach_access', 'contemporary_design', 'floor_to_ceiling_windows'],
                'is_featured' => true
            ],
            // San Francisco Victorian
            [
                'name' => 'Pacific Heights Grand Victorian',
                'description' => 'Meticulously restored Victorian mansion in prestigious Pacific Heights. This 9,200 sq ft home features 6 bedrooms, 7 bathrooms, original architectural details, modern amenities, and Golden Gate Bridge views. Includes formal gardens, wine cellar, and 3-car garage.',
                'location' => 'San Francisco, CA',
                'address' => '2345 Pacific Avenue, San Francisco, CA 94115',
                'latitude' => 37.7749,
                'longitude' => -122.4194,
                'price' => 12500000,
                'bedrooms' => 6,
                'bathrooms' => 7.0,
                'sqft' => 9200,
                'lot_size' => 8500,
                'year_built' => 1895,
                'property_type' => 'house',
                'amenities' => ['formal_gardens', 'wine_cellar', 'library', 'original_details', 'garage'],
                'features' => ['bridge_views', 'victorian_architecture', 'historic_character', 'prestigious_location'],
                'is_featured' => false
            ]
        ];

        // Add more properties for variety
        $additionalProperties = [
            [
                'name' => 'Aspen Mountain Chalet',
                'description' => 'Luxury ski-in/ski-out chalet with panoramic mountain views.',
                'location' => 'Aspen, CO',
                'address' => '1111 Snowmass Village, Aspen, CO 81615',
                'latitude' => 39.1911,
                'longitude' => -106.8175,
                'price' => 9750000,
                'bedrooms' => 5,
                'bathrooms' => 6.0,
                'sqft' => 7500,
                'lot_size' => 15000,
                'year_built' => 2017,
                'property_type' => 'house',
                'amenities' => ['ski_access', 'fireplace', 'hot_tub', 'garage', 'mountain_views'],
                'features' => ['ski_in_out', 'mountain_views', 'luxury_finishes'],
                'is_featured' => false
            ],
            [
                'name' => 'Hamptons Estate Compound',
                'description' => 'Sprawling estate compound with main house, guest cottages, and private beach.',
                'location' => 'East Hampton, NY',
                'address' => '456 Gin Lane, Southampton, NY 11968',
                'latitude' => 40.8843,
                'longitude' => -72.3937,
                'price' => 32000000,
                'bedrooms' => 12,
                'bathrooms' => 15.0,
                'sqft' => 18000,
                'lot_size' => 125000,
                'year_built' => 2015,
                'property_type' => 'house',
                'amenities' => ['private_beach', 'tennis_court', 'pool', 'guest_houses', 'stables'],
                'features' => ['ocean_access', 'estate_grounds', 'multiple_buildings'],
                'is_featured' => true
            ]
        ];

        $allProperties = array_merge($luxuryProperties, $additionalProperties);

        foreach ($allProperties as $propertyData) {
            // Find appropriate category
            $category = $this->findCategoryForProperty($propertyData, $categories);
            
            $property = Property::create(array_merge($propertyData, [
                'category_id' => $category->id,
                'status' => 'active',
                'is_available_for_viewing' => true,
            ]));

            // Add property images
            $this->createPropertyImages($property);

            // Add 3D model (for featured properties)
            if ($property->is_featured) {
                $this->create3DModel($property);
            }
        }

        $this->command->info('✅ Created ' . count($allProperties) . ' luxury properties with images and 3D models');
    }

    private function findCategoryForProperty($propertyData, $categories)
    {
        $type = $propertyData['property_type'];
        
        switch ($type) {
            case 'penthouse':
                return $categories->where('slug', 'penthouses')->first() 
                    ?? $categories->where('slug', 'residential')->first();
            case 'villa':
                if (isset($propertyData['amenities']) && in_array('private_beach', $propertyData['amenities'])) {
                    return $categories->where('slug', 'waterfront-villas')->first()
                        ?? $categories->where('slug', 'villas')->first();
                }
                return $categories->where('slug', 'villas')->first()
                    ?? $categories->where('slug', 'residential')->first();
            case 'house':
            default:
                return $categories->where('slug', 'luxury-homes')->first() 
                    ?? $categories->where('slug', 'residential')->first();
        }
    }

    private function createPropertyImages($property)
    {
        $imageCount = rand(3, 8);
        $imageTypes = ['exterior', 'living_room', 'kitchen', 'master_bedroom', 'bathroom', 'pool', 'garden', 'dining_room'];
        
        for ($i = 0; $i < $imageCount; $i++) {
            PropertyImage::create([
                'property_id' => $property->id,
                'image' => 'property_' . $property->id . '_image_' . ($i + 1) . '.jpg',
                'alt_text' => $property->name . ' - ' . ucfirst($imageTypes[$i % count($imageTypes)]),
                'caption' => $this->getImageCaption($imageTypes[$i % count($imageTypes)]),
                'is_primary' => $i === 0,
                'sort_order' => $i + 1
            ]);
        }
    }

    private function create3DModel($property)
    {
        Property3DModel::create([
            'property_id' => $property->id,
            'model_file' => 'property_' . $property->id . '_model.gltf',
            'model_type' => 'gltf',
            'thumbnail' => 'property_' . $property->id . '_3d_thumb.jpg',
            'description' => 'Interactive 3D model of ' . $property->name,
            'file_size' => rand(50000000, 200000000), // 50MB to 200MB
            'is_active' => true
        ]);
    }

    private function getImageCaption($type)
    {
        $captions = [
            'exterior' => 'Stunning exterior architecture and landscaping',
            'living_room' => 'Spacious living area with luxury finishes',
            'kitchen' => 'Gourmet kitchen with premium appliances',
            'master_bedroom' => 'Master suite with panoramic views',
            'bathroom' => 'Spa-like bathroom with luxury fixtures',
            'pool' => 'Resort-style pool and entertainment area',
            'garden' => 'Beautifully manicured gardens and outdoor space',
            'dining_room' => 'Elegant dining area perfect for entertaining'
        ];

        return $captions[$type] ?? 'Beautiful interior space';
    }
}
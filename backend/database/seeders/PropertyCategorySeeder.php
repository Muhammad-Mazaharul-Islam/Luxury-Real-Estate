<?php

namespace Database\Seeders;

use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;
use App\Models\PropertyCategory;

class PropertyCategorySeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $this->command->info('🏠 Creating property categories...');

        // Root Categories
        $residential = PropertyCategory::create([
            'name' => 'Residential',
            'slug' => 'residential',
            'description' => 'Luxury residential properties for comfortable living',
            'is_active' => true,
            'sort_order' => 1,
            'icon' => 'home',
            'meta_title' => 'Luxury Residential Properties',
            'meta_description' => 'Discover premium residential properties including villas, penthouses, and luxury homes.'
        ]);

        $commercial = PropertyCategory::create([
            'name' => 'Commercial',
            'slug' => 'commercial',
            'description' => 'Premium commercial real estate opportunities',
            'is_active' => true,
            'sort_order' => 2,
            'icon' => 'building',
            'meta_title' => 'Luxury Commercial Properties',
            'meta_description' => 'Explore high-end commercial real estate including office buildings, retail spaces, and mixed-use developments.'
        ]);

        $land = PropertyCategory::create([
            'name' => 'Land & Development',
            'slug' => 'land-development',
            'description' => 'Prime land parcels and development opportunities',
            'is_active' => true,
            'sort_order' => 3,
            'icon' => 'map',
            'meta_title' => 'Premium Land & Development Opportunities',
            'meta_description' => 'Exclusive land parcels and development opportunities in prime locations.'
        ]);

        // Residential Subcategories
        $luxuryHomes = PropertyCategory::create([
            'name' => 'Luxury Homes',
            'slug' => 'luxury-homes',
            'description' => 'Exclusive luxury homes with premium amenities',
            'parent_id' => $residential->id,
            'is_active' => true,
            'sort_order' => 1,
            'icon' => 'home-modern',
            'meta_title' => 'Luxury Homes for Sale',
            'meta_description' => 'Browse our collection of luxury homes featuring exceptional architecture and premium amenities.'
        ]);

        $penthouses = PropertyCategory::create([
            'name' => 'Penthouses',
            'slug' => 'penthouses',
            'description' => 'Sky-high luxury penthouses with panoramic views',
            'parent_id' => $residential->id,
            'is_active' => true,
            'sort_order' => 2,
            'icon' => 'building-skyscraper',
            'meta_title' => 'Luxury Penthouses',
            'meta_description' => 'Exclusive penthouse apartments with breathtaking city views and world-class amenities.'
        ]);

        $villas = PropertyCategory::create([
            'name' => 'Villas',
            'slug' => 'villas',
            'description' => 'Private villas with extensive grounds and luxury features',
            'parent_id' => $residential->id,
            'is_active' => true,
            'sort_order' => 3,
            'icon' => 'home-city',
            'meta_title' => 'Luxury Villas',
            'meta_description' => 'Stunning luxury villas with private grounds, pools, and exceptional privacy.'
        ]);

        $condos = PropertyCategory::create([
            'name' => 'Luxury Condos',
            'slug' => 'luxury-condos',
            'description' => 'High-end condominium units in prestigious buildings',
            'parent_id' => $residential->id,
            'is_active' => true,
            'sort_order' => 4,
            'icon' => 'building',
            'meta_title' => 'Luxury Condominiums',
            'meta_description' => 'Premium condominium units in exclusive buildings with concierge services and amenities.'
        ]);

        // Villa Subcategories
        PropertyCategory::create([
            'name' => 'Waterfront Villas',
            'slug' => 'waterfront-villas',
            'description' => 'Stunning villas with direct water access',
            'parent_id' => $villas->id,
            'is_active' => true,
            'sort_order' => 1,
            'icon' => 'waves',
            'meta_title' => 'Waterfront Luxury Villas',
            'meta_description' => 'Exclusive waterfront villas with private beaches and marina access.'
        ]);

        PropertyCategory::create([
            'name' => 'Mountain Villas',
            'slug' => 'mountain-villas',
            'description' => 'Secluded villas with mountain views and privacy',
            'parent_id' => $villas->id,
            'is_active' => true,
            'sort_order' => 2,
            'icon' => 'mountain',
            'meta_title' => 'Mountain Luxury Villas',
            'meta_description' => 'Private mountain villas with spectacular views and ultimate tranquility.'
        ]);

        PropertyCategory::create([
            'name' => 'Estate Villas',
            'slug' => 'estate-villas',
            'description' => 'Grand estate villas with extensive acreage',
            'parent_id' => $villas->id,
            'is_active' => true,
            'sort_order' => 3,
            'icon' => 'castle',
            'meta_title' => 'Luxury Estate Villas',
            'meta_description' => 'Magnificent estate villas with extensive grounds and exceptional privacy.'
        ]);

        // Commercial Subcategories
        PropertyCategory::create([
            'name' => 'Office Buildings',
            'slug' => 'office-buildings',
            'description' => 'Premium office buildings in prime locations',
            'parent_id' => $commercial->id,
            'is_active' => true,
            'sort_order' => 1,
            'icon' => 'building-office',
            'meta_title' => 'Luxury Office Buildings',
            'meta_description' => 'Prime commercial office buildings with modern amenities and prestigious addresses.'
        ]);

        PropertyCategory::create([
            'name' => 'Retail Spaces',
            'slug' => 'retail-spaces',
            'description' => 'High-end retail and shopping destinations',
            'parent_id' => $commercial->id,
            'is_active' => true,
            'sort_order' => 2,
            'icon' => 'storefront',
            'meta_title' => 'Premium Retail Spaces',
            'meta_description' => 'Exclusive retail spaces in high-traffic luxury shopping districts.'
        ]);

        PropertyCategory::create([
            'name' => 'Mixed-Use Developments',
            'slug' => 'mixed-use',
            'description' => 'Integrated residential and commercial developments',
            'parent_id' => $commercial->id,
            'is_active' => true,
            'sort_order' => 3,
            'icon' => 'building-community',
            'meta_title' => 'Luxury Mixed-Use Developments',
            'meta_description' => 'Sophisticated mixed-use developments combining residential, commercial, and retail spaces.'
        ]);

        // Land Categories
        PropertyCategory::create([
            'name' => 'Development Land',
            'slug' => 'development-land',
            'description' => 'Prime land parcels ready for development',
            'parent_id' => $land->id,
            'is_active' => true,
            'sort_order' => 1,
            'icon' => 'blueprint',
            'meta_title' => 'Prime Development Land',
            'meta_description' => 'Exclusive development opportunities in premium locations with full approvals.'
        ]);

        PropertyCategory::create([
            'name' => 'Private Islands',
            'slug' => 'private-islands',
            'description' => 'Exclusive private island properties',
            'parent_id' => $land->id,
            'is_active' => true,
            'sort_order' => 2,
            'icon' => 'island',
            'meta_title' => 'Private Island Properties',
            'meta_description' => 'Ultimate privacy and exclusivity with private island ownership opportunities.'
        ]);

        $this->command->info('✅ Created hierarchical property categories with DFS structure');
    }
}
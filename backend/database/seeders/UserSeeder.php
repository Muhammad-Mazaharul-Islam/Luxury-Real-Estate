<?php

namespace Database\Seeders;

use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;
use App\Models\User;
use App\Models\UserProfile;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

class UserSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $this->command->info('🔑 Creating users and profiles...');

        // Create Admin User
        $admin = User::create([
            'name' => 'Admin User',
            'email' => 'admin@luxuryrealestate.com',
            'email_verified_at' => now(),
            'password' => Hash::make('admin123'),
            'role' => 'admin',
            'phone' => '+1-555-0001',
        ]);

        UserProfile::create([
            'user_id' => $admin->id,
            'first_name' => 'Admin',
            'last_name' => 'User',
            'address' => '123 Admin Street',
            'city' => 'New York',
            'state' => 'NY',
            'country' => 'USA',
            'postal_code' => '10001',
            'bio' => 'System administrator for the luxury real estate platform.',
            'preferences' => [
                'theme' => 'dark',
                'dashboard_layout' => 'grid',
                'notifications_frequency' => 'immediate'
            ],
            'notification_settings' => [
                'new_bookings' => true,
                'payment_updates' => true,
                'property_updates' => true
            ]
        ]);

        // Create Customer Users
        $customers = [
            [
                'name' => 'John Anderson',
                'email' => 'john.anderson@email.com',
                'first_name' => 'John',
                'last_name' => 'Anderson',
                'phone' => '+1-555-0101',
                'city' => 'Los Angeles',
                'state' => 'CA',
                'budget_range' => [2000000, 5000000]
            ],
            [
                'name' => 'Emily Thompson',
                'email' => 'emily.thompson@email.com',
                'first_name' => 'Emily',
                'last_name' => 'Thompson',
                'phone' => '+1-555-0102',
                'city' => 'Miami',
                'state' => 'FL',
                'budget_range' => [1500000, 3500000]
            ],
            [
                'name' => 'Michael Davis',
                'email' => 'michael.davis@email.com',
                'first_name' => 'Michael',
                'last_name' => 'Davis',
                'phone' => '+1-555-0103',
                'city' => 'Chicago',
                'state' => 'IL',
                'budget_range' => [3000000, 8000000]
            ],
            [
                'name' => 'Sarah Wilson',
                'email' => 'sarah.wilson@email.com',
                'first_name' => 'Sarah',
                'last_name' => 'Wilson',
                'phone' => '+1-555-0104',
                'city' => 'San Francisco',
                'state' => 'CA',
                'budget_range' => [4000000, 12000000]
            ],
            [
                'name' => 'David Brown',
                'email' => 'david.brown@email.com',
                'first_name' => 'David',
                'last_name' => 'Brown',
                'phone' => '+1-555-0105',
                'city' => 'Boston',
                'state' => 'MA',
                'budget_range' => [2500000, 6000000]
            ],
        ];

        foreach ($customers as $customerData) {
            $user = User::create([
                'name' => $customerData['name'],
                'email' => $customerData['email'],
                'email_verified_at' => now(),
                'password' => Hash::make('password'),
                'role' => 'customer',
                'phone' => $customerData['phone'],
            ]);

            UserProfile::create([
                'user_id' => $user->id,
                'first_name' => $customerData['first_name'],
                'last_name' => $customerData['last_name'],
                'address' => fake()->streetAddress(),
                'city' => $customerData['city'],
                'state' => $customerData['state'],
                'country' => 'USA',
                'postal_code' => fake()->postcode(),
                'date_of_birth' => fake()->dateTimeBetween('-50 years', '-25 years'),
                'gender' => fake()->randomElement(['male', 'female']),
                'bio' => fake()->paragraph(2),
                'preferences' => [
                    'property_types' => fake()->randomElements(['villa', 'penthouse', 'house', 'condo'], 2),
                    'min_bedrooms' => fake()->numberBetween(3, 6),
                    'max_price' => $customerData['budget_range'][1],
                    'min_price' => $customerData['budget_range'][0],
                    'preferred_locations' => [$customerData['city'], fake()->city()],
                    'amenities' => fake()->randomElements([
                        'pool', 'gym', 'spa', 'garden', 'garage', 'security',
                        'view', 'terrace', 'fireplace', 'wine_cellar'
                    ], 4)
                ],
                'notification_settings' => [
                    'email_notifications' => true,
                    'sms_notifications' => fake()->boolean(60),
                    'marketing_emails' => fake()->boolean(40),
                    'property_alerts' => true,
                    'price_drops' => true,
                    'new_listings' => fake()->boolean(80)
                ]
            ]);
        }

        $this->command->info('✅ Created ' . (count($customers) + 1) . ' users with profiles');
    }
}
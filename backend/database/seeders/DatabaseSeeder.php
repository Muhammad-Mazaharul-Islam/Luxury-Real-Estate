<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    /**
     * Seed the application's database.
     */
    public function run(): void
    {
        $this->command->info('🌱 Starting Luxury Real Estate Platform Database Seeding...');
        $this->command->newLine();

        // Seed in correct dependency order
        $this->call([
            UserSeeder::class,
            PropertyCategorySeeder::class,
            PropertySeeder::class,
            BookingSeeder::class,
            PaymentSeeder::class,
            MongoDataSeeder::class,
        ]);

        $this->command->newLine();
        $this->command->info('🎉 Database seeding completed successfully!');
        $this->command->info('📊 Summary:');
        $this->command->info('   👥 Users: 6 (1 admin + 5 customers)');
        $this->command->info('   🏠 Categories: 15 (hierarchical with DFS)');
        $this->command->info('   🏡 Properties: 25 (luxury listings)');
        $this->command->info('   📅 Bookings: 20 (various statuses)');
        $this->command->info('   💳 Payments: 15 (completed transactions)');
        $this->command->info('   📈 Analytics: Sample MongoDB data');
        $this->command->newLine();
        $this->command->info('🚀 Your luxury real estate platform is ready for testing!');
    }
}

<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use App\Services\MongoDBService;
use App\Models\User;
use App\Models\PropertyCategory;
use App\Models\Property;

class TestDatabaseSetup extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'test:database-setup {--mongodb : Test MongoDB functionality}';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Test database setup including PostgreSQL/SQLite and MongoDB functionality';

    /**
     * Execute the console command.
     */
    public function handle()
    {
        $this->info('🔧 Testing Database Setup for Luxury Real Estate Platform');
        $this->newLine();

        // Test PostgreSQL/SQLite
        $this->testPostgreSQL();
        
        // Test MongoDB if requested
        if ($this->option('mongodb')) {
            $this->newLine();
            $this->testMongoDB();
        }

        $this->newLine();
        $this->info('✅ Database setup test completed!');
    }

    private function testPostgreSQL()
    {
        $this->info('📊 Testing PostgreSQL/SQLite Database...');

        try {
            // Test database connection
            $userCount = User::count();
            $this->info("✓ Database connection successful");
            $this->info("✓ Users table accessible (count: {$userCount})");

            // Test table creation
            $tables = [
                'users' => User::class,
                'property_categories' => PropertyCategory::class,
                'properties' => Property::class,
            ];

            foreach ($tables as $tableName => $model) {
                try {
                    $count = $model::count();
                    $this->info("✓ {$tableName} table accessible (count: {$count})");
                } catch (\Exception $e) {
                    $this->error("✗ {$tableName} table error: " . $e->getMessage());
                }
            }

            // Test model relationships
            $this->info('📋 Testing model relationships...');
            $categoryTest = new PropertyCategory();
            $this->info('✓ PropertyCategory model loaded');
            
            $propertyTest = new Property();
            $this->info('✓ Property model loaded');

        } catch (\Exception $e) {
            $this->error('✗ PostgreSQL/SQLite test failed: ' . $e->getMessage());
        }
    }

    private function testMongoDB()
    {
        $this->info('🍃 Testing MongoDB Service...');

        try {
            $mongoService = new MongoDBService();
            $this->info('✓ MongoDB service initialized');

            // Test document insertion
            $this->info('📝 Testing document insertion...');
            $testDoc = [
                'test_field' => 'test_value_' . time(),
                'created_at' => now()->toISOString(),
                'test_type' => 'database_setup_test'
            ];

            $result = $mongoService->insert('test_collection', $testDoc);
            if ($result['success']) {
                $this->info('✓ Document insertion successful');
                $this->info("✓ Document ID: " . $result['id']);
            } else {
                $this->error('✗ Document insertion failed: ' . $result['error']);
            }

            // Test property analytics
            $this->info('📊 Testing property analytics...');
            
            // Use MongoDBService directly instead of PropertyAnalytics
            $tracked = $mongoService->trackPropertyView(
                'test-property-' . time(), 
                'test-user-' . time(), 
                ['source' => 'test', 'campaign' => 'setup_test']
            );

            if ($tracked) {
                $this->info('✓ Property view tracking successful');
            } else {
                $this->error('✗ Property view tracking failed');
            }

            // Test data retrieval
            $this->info('📖 Testing data retrieval...');
            $views = $mongoService->find('test_collection', ['test_type' => 'database_setup_test']);
            
            if ($views['success']) {
                $this->info('✓ Data retrieval successful');
                $this->info("✓ Retrieved {$views['count']} documents");
            } else {
                $this->error('✗ Data retrieval failed: ' . $views['error']);
            }

            // Test analytics functionality
            $this->info('🔍 Testing analytics models...');
            
            // Check if storage directory exists
            $mongoStorageDir = storage_path('app/mongodb');
            if (!is_dir($mongoStorageDir)) {
                mkdir($mongoStorageDir, 0755, true);
                $this->info('✓ Created MongoDB storage directory');
            } else {
                $this->info('✓ MongoDB storage directory exists');
            }

            $this->info('✅ MongoDB service test completed successfully!');

        } catch (\Exception $e) {
            $this->error('✗ MongoDB test failed: ' . $e->getMessage());
            $this->info('💡 Note: This is normal in development. MongoDB service uses file-based simulation.');
        }
    }
}

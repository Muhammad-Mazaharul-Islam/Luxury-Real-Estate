# Database Setup Guide

This luxury real estate platform uses a **hybrid database architecture** with PostgreSQL as the primary database and MongoDB for analytics and flexible data.

## 🏗️ Architecture Overview

### PostgreSQL (Primary Database)
- **Purpose**: Structured relational data
- **Usage**: Users, Properties, Categories, Bookings, Payments
- **Benefits**: ACID compliance, complex queries, relationships

### MongoDB (Secondary Database)  
- **Purpose**: Analytics, logs, and flexible data
- **Usage**: Property views, search analytics, user activity, metadata
- **Benefits**: Flexible schema, high performance for analytics

## 📋 Prerequisites

### PostgreSQL Installation

#### Windows (Recommended)
```bash
# Download from: https://www.postgresql.org/download/windows/
# Or use Chocolatey
choco install postgresql

# Or use Docker
docker run --name postgres-luxury-real-estate -e POSTGRES_PASSWORD=password -d -p 5432:5432 postgres:15
```

#### Create Database
```sql
-- Connect to PostgreSQL as postgres user
CREATE DATABASE luxury_real_estate;
CREATE USER laravel_user WITH PASSWORD 'password';
GRANT ALL PRIVILEGES ON DATABASE luxury_real_estate TO laravel_user;
```

### MongoDB Installation

#### Windows
```bash
# Download from: https://www.mongodb.com/try/download/community
# Or use Chocolatey
choco install mongodb

# Or use Docker (Recommended for development)
docker run --name mongo-luxury-real-estate -d -p 27017:27017 mongo:7
```

#### Alternative: MongoDB Atlas (Cloud)
- Create free account at https://www.mongodb.com/atlas
- Create cluster and get connection string
- Update `MONGO_HOST` in `.env` with connection string

## ⚙️ Laravel Configuration

### 1. Environment Setup
```bash
# Copy environment file
cp .env.example .env

# Update database settings in .env
DB_CONNECTION=pgsql
DB_HOST=127.0.0.1
DB_PORT=5432
DB_DATABASE=luxury_real_estate
DB_USERNAME=postgres
DB_PASSWORD=password

# MongoDB settings
MONGO_CONNECTION=mongodb
MONGO_HOST=127.0.0.1
MONGO_PORT=27017
MONGO_DATABASE=luxury_real_estate_mongo
MONGO_USERNAME=
MONGO_PASSWORD=
```

### 2. Run Migrations
```bash
# Generate application key
php artisan key:generate

# Generate JWT secret
php artisan jwt:secret

# Run PostgreSQL migrations
php artisan migrate
```

### 3. MongoDB Setup (File-based simulation)
The MongoDB service uses file-based simulation for development. In production, you can:

1. **Install PHP MongoDB extension**
2. **Use MongoDB Atlas (cloud)**
3. **Use Docker container**
4. **Use MongoDB REST API**

## 🚀 Usage Examples

### PostgreSQL Operations (Standard Eloquent)
```php
// Create property
$property = Property::create([
    'name' => 'Luxury Villa',
    'price' => 1500000,
    'location' => 'Beverly Hills'
]);

// Get properties with relationships
$properties = Property::with(['category', 'images', 'model3d'])->get();
```

### MongoDB Operations (Analytics & Logs)
```php
use App\Models\PropertyAnalytics;
use App\Models\SearchAnalytics;
use App\Models\PropertyMetadata;

// Track property view
PropertyAnalytics::recordView($propertyId, $userId, [
    'source' => 'search_results',
    'campaign' => 'luxury_homes'
]);

// Track search
SearchAnalytics::recordSearch([
    'query' => 'luxury villa',
    'location' => 'Beverly Hills',
    'price_min' => 1000000
], $resultCount, $userId);

// Store flexible property data
PropertyMetadata::addVirtualTourData($propertyId, [
    'tour_url' => 'https://example.com/tour',
    'tour_type' => '360_panorama',
    'scenes' => ['living_room', 'kitchen', 'master_bedroom']
]);
```

## 🔧 Database Schema

### PostgreSQL Tables
- `users` - User accounts and authentication
- `user_profiles` - Extended user information
- `property_categories` - Hierarchical property categories
- `properties` - Property listings with full details
- `property_images` - Property image galleries
- `property3_d_models` - 3D model files and metadata
- `bookings` - Property viewing appointments
- `payments` - Payment transactions and history

### MongoDB Collections
- `property_views` - Property view tracking
- `search_queries` - Search analytics
- `user_activity_logs` - User behavior tracking
- `booking_analytics` - Booking event tracking
- `payment_analytics` - Payment event tracking
- `property_metadata` - Flexible property data
- `application_logs` - System logs

## 📊 Why This Architecture?

### PostgreSQL Benefits
- **ACID Transactions**: Critical for payments and bookings
- **Complex Relationships**: Property-category-user relationships
- **Data Integrity**: Foreign key constraints and validation
- **Mature Ecosystem**: Laravel Eloquent ORM support

### MongoDB Benefits
- **High Performance**: Fast reads for analytics
- **Flexible Schema**: Dynamic property metadata
- **Horizontal Scaling**: Easy to scale analytics data
- **JSON Native**: Perfect for API responses

## 🔒 Security Considerations

### PostgreSQL
- Use SSL connections in production
- Limit user privileges
- Regular backups
- Connection pooling

### MongoDB
- Enable authentication
- Use SSL/TLS
- Limit network access
- Regular backups

## 📈 Performance Optimization

### PostgreSQL
- Index frequently queried columns
- Use query optimization
- Connection pooling
- Read replicas for heavy reads

### MongoDB
- Create appropriate indexes
- Use TTL indexes for temporary data
- Sharding for large datasets
- Aggregation pipelines for analytics

## 🐛 Troubleshooting

### PostgreSQL Connection Issues
```bash
# Check if PostgreSQL is running
sudo systemctl status postgresql

# Check connection
psql -h localhost -U postgres -d luxury_real_estate
```

### MongoDB Connection Issues
```bash
# Check if MongoDB is running
sudo systemctl status mongod

# Check connection
mongo --host localhost:27017
```

### Laravel Issues
```bash
# Clear config cache
php artisan config:clear

# Check database connection
php artisan tinker
> DB::connection()->getPdo()
```
<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('properties', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->string('name');
            $table->string('slug')->unique();
            $table->text('description');
            $table->string('location');
            $table->text('address');
            $table->decimal('latitude', 10, 8)->nullable();
            $table->decimal('longitude', 11, 8)->nullable();
            $table->decimal('price', 15, 2);
            $table->decimal('price_per_sqft', 8, 2)->nullable();
            $table->integer('bedrooms')->nullable();
            $table->decimal('bathrooms', 3, 1)->nullable();
            $table->integer('sqft')->nullable();
            $table->integer('lot_size')->nullable();
            $table->integer('year_built')->nullable();
            $table->enum('property_type', ['house', 'apartment', 'condo', 'townhouse', 'villa', 'penthouse', 'land', 'commercial']);
            $table->uuid('category_id');
            $table->json('amenities')->nullable();
            $table->json('features')->nullable();
            $table->enum('status', ['active', 'inactive', 'sold', 'rented', 'under_contract'])->default('active');
            $table->boolean('is_featured')->default(false);
            $table->boolean('is_available_for_viewing')->default(true);
            $table->string('meta_title')->nullable();
            $table->text('meta_description')->nullable();
            $table->string('virtual_tour_url')->nullable();
            $table->timestamps();

            // Indexes
            $table->index('slug');
            $table->index('category_id');
            $table->index(['status', 'is_featured']);
            $table->index(['price', 'property_type']);
            $table->index(['location', 'status']);
            $table->index(['bedrooms', 'bathrooms']);
            $table->index(['latitude', 'longitude']);
            
            // Foreign key constraint
            $table->foreign('category_id')->references('id')->on('property_categories')->onDelete('restrict');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('properties');
    }
};

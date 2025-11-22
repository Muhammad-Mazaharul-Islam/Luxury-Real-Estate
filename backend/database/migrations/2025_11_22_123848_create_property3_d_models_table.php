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
        Schema::create('property3_d_models', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->uuid('property_id');
            $table->string('model_file')->nullable();
            $table->enum('model_type', ['gltf', 'obj', 'fbx', 'ply', 'usdz'])->default('gltf');
            $table->string('model_url')->nullable();
            $table->string('thumbnail')->nullable();
            $table->text('description')->nullable();
            $table->bigInteger('file_size')->nullable();
            $table->boolean('is_active')->default(true);
            $table->timestamps();

            // Indexes
            $table->index('property_id');
            $table->index(['property_id', 'is_active']);
            
            // Foreign key constraint
            $table->foreign('property_id')->references('id')->on('properties')->onDelete('cascade');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('property3_d_models');
    }
};

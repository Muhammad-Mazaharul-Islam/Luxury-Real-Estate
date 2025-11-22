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
        Schema::create('bookings', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->uuid('property_id');
            $table->uuid('user_id');
            $table->date('booking_date');
            $table->time('booking_time');
            $table->integer('duration_minutes')->default(60);
            $table->enum('status', ['pending', 'confirmed', 'paid', 'completed', 'cancelled', 'no_show'])->default('pending');
            $table->decimal('total_amount', 10, 2);
            $table->decimal('booking_fee', 8, 2);
            $table->text('notes')->nullable();
            $table->text('cancellation_reason')->nullable();
            $table->timestamp('cancelled_at')->nullable();
            $table->timestamp('confirmed_at')->nullable();
            $table->timestamps();

            // Indexes
            $table->index('property_id');
            $table->index('user_id');
            $table->index(['booking_date', 'booking_time']);
            $table->index(['property_id', 'booking_date', 'status']);
            $table->index('status');
            
            // Foreign key constraints
            $table->foreign('property_id')->references('id')->on('properties')->onDelete('restrict');
            $table->foreign('user_id')->references('id')->on('users')->onDelete('restrict');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('bookings');
    }
};

<?php

use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\PropertyController;
use App\Http\Controllers\Api\PropertyCategoryController;
use App\Http\Controllers\Api\BookingController;
use App\Http\Controllers\Api\PaymentController;
use App\Http\Controllers\Api\UserController;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| API Routes
|--------------------------------------------------------------------------
|
| Here is where you can register API routes for your application. These
| routes are loaded by the RouteServiceProvider and all of them will
| be assigned to the "api" middleware group. Make something great!
|
*/

// Public routes
Route::prefix('auth')->group(function () {
    Route::post('register', [AuthController::class, 'register']);
    Route::post('login', [AuthController::class, 'login']);
    Route::post('forgot-password', [AuthController::class, 'forgotPassword']);
    Route::post('reset-password', [AuthController::class, 'resetPassword']);
});

// Public property routes (for browsing without authentication)
Route::prefix('properties')->group(function () {
    Route::get('/', [PropertyController::class, 'index']);
    Route::get('/{id}', [PropertyController::class, 'show']);
    Route::get('/{id}/similar', [PropertyController::class, 'getSimilarProperties']);
    Route::post('/search', [PropertyController::class, 'search']);
    Route::get('/featured', [PropertyController::class, 'getFeatured']);
});

// Public category routes
Route::get('categories', [PropertyCategoryController::class, 'index']);
Route::get('categories/{id}', [PropertyCategoryController::class, 'show']);
Route::get('categories/{id}/properties', [PropertyCategoryController::class, 'getProperties']);

// Protected routes
Route::middleware(['auth:sanctum'])->group(function () {
    
    // Auth routes
    Route::prefix('auth')->group(function () {
        Route::post('logout', [AuthController::class, 'logout']);
        Route::post('refresh', [AuthController::class, 'refresh']);
        Route::get('me', [AuthController::class, 'me']);
        Route::put('profile', [AuthController::class, 'updateProfile']);
        Route::post('change-password', [AuthController::class, 'changePassword']);
    });

    // User management routes
    Route::apiResource('users', UserController::class)->except(['store']);
    Route::prefix('users/{id}')->group(function () {
        Route::get('bookings', [UserController::class, 'getBookings']);
        Route::get('payments', [UserController::class, 'getPayments']);
        Route::get('favorites', [UserController::class, 'getFavorites']);
        Route::post('favorites/{propertyId}', [UserController::class, 'addToFavorites']);
        Route::delete('favorites/{propertyId}', [UserController::class, 'removeFromFavorites']);
    });

    // Property management routes (admin only for create/update/delete)
    Route::middleware(['admin'])->group(function () {
        Route::post('properties', [PropertyController::class, 'store']);
        Route::put('properties/{id}', [PropertyController::class, 'update']);
        Route::delete('properties/{id}', [PropertyController::class, 'destroy']);
        Route::post('properties/{id}/images', [PropertyController::class, 'uploadImages']);
        Route::delete('properties/{id}/images/{imageId}', [PropertyController::class, 'deleteImage']);
        Route::post('properties/{id}/3d-model', [PropertyController::class, 'upload3DModel']);
    });

    // Property interaction routes (authenticated users)
    Route::prefix('properties/{id}')->group(function () {
        Route::post('view', [PropertyController::class, 'trackView']);
        Route::post('contact', [PropertyController::class, 'contactAgent']);
        Route::post('schedule-viewing', [PropertyController::class, 'scheduleViewing']);
    });

    // Booking routes
    Route::apiResource('bookings', BookingController::class);
    Route::prefix('bookings/{id}')->group(function () {
        Route::post('confirm', [BookingController::class, 'confirm']);
        Route::post('cancel', [BookingController::class, 'cancel']);
        Route::post('complete', [BookingController::class, 'complete']);
        Route::post('reschedule', [BookingController::class, 'reschedule']);
    });

    // Payment routes
    Route::apiResource('payments', PaymentController::class)->except(['store', 'update', 'destroy']);
    Route::prefix('payments')->group(function () {
        Route::post('process', [PaymentController::class, 'processPayment']);
        Route::post('refund/{id}', [PaymentController::class, 'refund']);
        Route::get('methods', [PaymentController::class, 'getPaymentMethods']);
    });

    // Category management (admin only)
    Route::middleware(['admin'])->group(function () {
        Route::post('categories', [PropertyCategoryController::class, 'store']);
        Route::put('categories/{id}', [PropertyCategoryController::class, 'update']);
        Route::delete('categories/{id}', [PropertyCategoryController::class, 'destroy']);
    });

    // Analytics routes (admin only)
    Route::middleware(['admin'])->prefix('analytics')->group(function () {
        Route::get('dashboard', [UserController::class, 'getDashboardStats']);
        Route::get('properties', [PropertyController::class, 'getAnalytics']);
        Route::get('bookings', [BookingController::class, 'getAnalytics']);
        Route::get('payments', [PaymentController::class, 'getAnalytics']);
        Route::get('users', [UserController::class, 'getAnalytics']);
    });
});

// Fallback route
Route::fallback(function () {
    return response()->json([
        'success' => false,
        'message' => 'Endpoint not found'
    ], 404);
});
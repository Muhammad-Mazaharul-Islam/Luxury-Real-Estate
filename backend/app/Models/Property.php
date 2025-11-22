<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Str;
use Spatie\QueryBuilder\QueryBuilder;
use Spatie\QueryBuilder\AllowedFilter;
use Spatie\QueryBuilder\AllowedSort;

class Property extends Model
{
    use HasFactory, HasUuids;

    /**
     * The attributes that are mass assignable.
     */
    protected $fillable = [
        'name',
        'slug',
        'description',
        'location',
        'address',
        'latitude',
        'longitude',
        'price',
        'price_per_sqft',
        'bedrooms',
        'bathrooms',
        'sqft',
        'lot_size',
        'year_built',
        'property_type',
        'category_id',
        'amenities',
        'features',
        'status',
        'is_featured',
        'is_available_for_viewing',
        'meta_title',
        'meta_description',
        'virtual_tour_url'
    ];

    /**
     * The attributes that should be cast.
     */
    protected $casts = [
        'price' => 'decimal:2',
        'price_per_sqft' => 'decimal:2',
        'latitude' => 'decimal:8',
        'longitude' => 'decimal:8',
        'bathrooms' => 'decimal:1',
        'amenities' => 'array',
        'features' => 'array',
        'is_featured' => 'boolean',
        'is_available_for_viewing' => 'boolean',
        'bedrooms' => 'integer',
        'sqft' => 'integer',
        'lot_size' => 'integer',
        'year_built' => 'integer'
    ];

    const STATUS_ACTIVE = 'active';
    const STATUS_INACTIVE = 'inactive';
    const STATUS_SOLD = 'sold';
    const STATUS_RENTED = 'rented';
    const STATUS_UNDER_CONTRACT = 'under_contract';

    const PROPERTY_TYPES = [
        'house' => 'House',
        'apartment' => 'Apartment',
        'condo' => 'Condo',
        'townhouse' => 'Townhouse',
        'villa' => 'Villa',
        'penthouse' => 'Penthouse',
        'land' => 'Land',
        'commercial' => 'Commercial'
    ];

    /**
     * Boot the model
     */
    protected static function boot()
    {
        parent::boot();

        static::creating(function ($property) {
            if (empty($property->slug)) {
                $property->slug = Str::slug($property->name . '-' . $property->location);
            }
        });

        static::saving(function ($property) {
            // Calculate price per sqft
            if ($property->sqft && $property->price) {
                $property->price_per_sqft = $property->price / $property->sqft;
            }
        });

        static::saved(function ($property) {
            // Clear relevant caches
            Cache::forget("property_recommendations_{$property->category_id}");
            Cache::forget('featured_properties');
        });
    }

    /**
     * Get the category that owns the property
     */
    public function category(): BelongsTo
    {
        return $this->belongsTo(PropertyCategory::class);
    }

    /**
     * Get property images
     */
    public function images(): HasMany
    {
        return $this->hasMany(PropertyImage::class)->orderBy('sort_order');
    }

    /**
     * Get primary image
     */
    public function primaryImage(): HasOne
    {
        return $this->hasOne(PropertyImage::class)->where('is_primary', true);
    }

    /**
     * Get property 3D model
     */
    public function model3d(): HasOne
    {
        return $this->hasOne(Property3DModel::class);
    }

    /**
     * Get all bookings for this property
     */
    public function bookings(): HasMany
    {
        return $this->hasMany(Booking::class);
    }

    /**
     * Get availability slots
     */
    public function availabilitySlots(): HasMany
    {
        return $this->hasMany(BookingAvailabilitySlot::class);
    }

    /**
     * Scope for active properties
     */
    public function scopeActive(Builder $query): Builder
    {
        return $query->where('status', self::STATUS_ACTIVE);
    }

    /**
     * Scope for featured properties
     */
    public function scopeFeatured(Builder $query): Builder
    {
        return $query->where('is_featured', true);
    }

    /**
     * Scope for available properties
     */
    public function scopeAvailable(Builder $query): Builder
    {
        return $query->where('status', self::STATUS_ACTIVE)
                    ->where('is_available_for_viewing', true);
    }

    /**
     * Scope for properties by type
     */
    public function scopeByType(Builder $query, string $type): Builder
    {
        return $query->where('property_type', $type);
    }

    /**
     * Scope for properties in price range
     */
    public function scopePriceRange(Builder $query, $min = null, $max = null): Builder
    {
        if ($min !== null) {
            $query->where('price', '>=', $min);
        }
        
        if ($max !== null) {
            $query->where('price', '<=', $max);
        }

        return $query;
    }

    /**
     * Scope for properties by bedrooms
     */
    public function scopeByBedrooms(Builder $query, int $bedrooms): Builder
    {
        return $query->where('bedrooms', $bedrooms);
    }

    /**
     * Get formatted price
     */
    public function getFormattedPriceAttribute(): string
    {
        return '$' . number_format($this->price, 2);
    }

    /**
     * Get formatted price per sqft
     */
    public function getFormattedPricePerSqftAttribute(): string
    {
        return $this->price_per_sqft ? '$' . number_format($this->price_per_sqft, 2) . '/sqft' : 'N/A';
    }

    /**
     * Get property age
     */
    public function getAgeAttribute(): ?int
    {
        return $this->year_built ? now()->year - $this->year_built : null;
    }

    /**
     * Check if property is available for booking
     */
    public function isAvailable(): bool
    {
        return $this->status === self::STATUS_ACTIVE && $this->is_available_for_viewing;
    }

    /**
     * Get primary image URL
     */
    public function getPrimaryImageUrlAttribute(): string
    {
        $primaryImage = $this->primaryImage;
        
        if ($primaryImage) {
            return asset('storage/properties/' . $primaryImage->image);
        }
        
        return asset('images/property-placeholder.jpg');
    }

    /**
     * Get all image URLs
     */
    public function getImageUrlsAttribute(): array
    {
        return $this->images->map(function ($image) {
            return asset('storage/properties/' . $image->image);
        })->toArray();
    }

    /**
     * Get property recommendations based on category and features
     * Implements DFS + Caching requirement
     */
    public static function getRecommendations(Property $property, int $limit = 5): array
    {
        $cacheKey = "property_recommendations_{$property->category_id}_{$property->id}_{$limit}";
        
        return Cache::remember($cacheKey, config('cache.recommendation_ttl', 600), function () use ($property, $limit) {
            $categoryIds = [$property->category_id];
            
            // Get descendant categories using DFS
            $descendants = $property->category->getDescendants();
            foreach ($descendants as $descendant) {
                $categoryIds[] = $descendant->id;
            }

            return self::active()
                ->where('id', '!=', $property->id)
                ->whereIn('category_id', $categoryIds)
                ->whereBetween('price', [
                    $property->price * 0.7, // 30% lower
                    $property->price * 1.3  // 30% higher
                ])
                ->with(['primaryImage', 'category'])
                ->inRandomOrder()
                ->limit($limit)
                ->get()
                ->toArray();
        });
    }

    /**
     * Get property statistics
     */
    public function getStats(): array
    {
        return [
            'total_views' => 0, // Implement view tracking
            'total_bookings' => $this->bookings()->count(),
            'active_bookings' => $this->bookings()->whereIn('status', ['pending', 'confirmed', 'paid'])->count(),
            'revenue' => $this->bookings()->whereHas('payments', function ($query) {
                $query->where('status', 'completed');
            })->sum('total_amount')
        ];
    }

    /**
     * Search properties with advanced filtering
     */
    public static function search(array $filters = []): Builder
    {
        return QueryBuilder::for(Property::class)
            ->allowedFilters([
                AllowedFilter::exact('status'),
                AllowedFilter::exact('property_type'),
                AllowedFilter::exact('category_id'),
                AllowedFilter::exact('bedrooms'),
                AllowedFilter::scope('price_range'),
                AllowedFilter::partial('location'),
                AllowedFilter::partial('name'),
                'is_featured'
            ])
            ->allowedSorts([
                'price',
                'created_at',
                'name',
                'bedrooms',
                'sqft'
            ])
            ->with(['primaryImage', 'category', 'images'])
            ->active();
    }
}
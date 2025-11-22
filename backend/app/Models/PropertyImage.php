<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Facades\Storage;

class PropertyImage extends Model
{
    use HasFactory, HasUuids;

    /**
     * The attributes that are mass assignable.
     */
    protected $fillable = [
        'property_id',
        'image',
        'alt_text',
        'caption',
        'is_primary',
        'sort_order'
    ];

    /**
     * The attributes that should be cast.
     */
    protected $casts = [
        'is_primary' => 'boolean',
        'sort_order' => 'integer'
    ];

    /**
     * Boot the model
     */
    protected static function boot()
    {
        parent::boot();

        static::creating(function ($image) {
            // If this is set as primary, unset other primary images for the same property
            if ($image->is_primary) {
                static::where('property_id', $image->property_id)
                    ->where('is_primary', true)
                    ->update(['is_primary' => false]);
            }

            // Set sort order if not provided
            if (!$image->sort_order) {
                $lastOrder = static::where('property_id', $image->property_id)
                    ->max('sort_order');
                $image->sort_order = ($lastOrder ?? 0) + 1;
            }
        });

        static::updating(function ($image) {
            if ($image->is_primary && $image->isDirty('is_primary')) {
                // Unset other primary images for the same property
                static::where('property_id', $image->property_id)
                    ->where('id', '!=', $image->id)
                    ->where('is_primary', true)
                    ->update(['is_primary' => false]);
            }
        });

        static::deleting(function ($image) {
            // Delete the actual image file
            if (Storage::disk('public')->exists('properties/' . $image->image)) {
                Storage::disk('public')->delete('properties/' . $image->image);
            }

            // Delete thumbnails
            $thumbnailSizes = ['small', 'medium', 'large'];
            foreach ($thumbnailSizes as $size) {
                $thumbnailPath = 'properties/thumbnails/' . $size . '/' . $image->image;
                if (Storage::disk('public')->exists($thumbnailPath)) {
                    Storage::disk('public')->delete($thumbnailPath);
                }
            }
        });
    }

    /**
     * Get the property that owns the image
     */
    public function property(): BelongsTo
    {
        return $this->belongsTo(Property::class);
    }

    /**
     * Get the full image URL
     */
    public function getImageUrlAttribute(): string
    {
        return asset('storage/properties/' . $this->image);
    }

    /**
     * Get thumbnail URL
     */
    public function getThumbnailUrl(string $size = 'medium'): string
    {
        $thumbnailPath = 'properties/thumbnails/' . $size . '/' . $this->image;
        
        if (Storage::disk('public')->exists($thumbnailPath)) {
            return asset('storage/' . $thumbnailPath);
        }
        
        // Return original image if thumbnail doesn't exist
        return $this->image_url;
    }

    /**
     * Get image dimensions
     */
    public function getDimensions(): array
    {
        $path = storage_path('app/public/properties/' . $this->image);
        
        if (file_exists($path)) {
            $dimensions = getimagesize($path);
            return [
                'width' => $dimensions[0] ?? 0,
                'height' => $dimensions[1] ?? 0
            ];
        }
        
        return ['width' => 0, 'height' => 0];
    }

    /**
     * Generate responsive image URLs
     */
    public function getResponsiveUrls(): array
    {
        return [
            'original' => $this->image_url,
            'large' => $this->getThumbnailUrl('large'),
            'medium' => $this->getThumbnailUrl('medium'),
            'small' => $this->getThumbnailUrl('small')
        ];
    }

    /**
     * Scope for primary images
     */
    public function scopePrimary($query)
    {
        return $query->where('is_primary', true);
    }

    /**
     * Scope for ordered images
     */
    public function scopeOrdered($query)
    {
        return $query->orderBy('sort_order')->orderBy('created_at');
    }
}
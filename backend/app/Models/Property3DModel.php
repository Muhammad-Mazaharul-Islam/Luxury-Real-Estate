<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Facades\Storage;

class Property3DModel extends Model
{
    use HasFactory, HasUuids;

    /**
     * The attributes that are mass assignable.
     */
    protected $fillable = [
        'property_id',
        'model_file',
        'model_type',
        'model_url',
        'thumbnail',
        'description',
        'file_size',
        'is_active'
    ];

    /**
     * The attributes that should be cast.
     */
    protected $casts = [
        'is_active' => 'boolean',
        'file_size' => 'integer'
    ];

    const MODEL_TYPES = [
        'gltf' => 'GLTF',
        'obj' => 'OBJ',
        'fbx' => 'FBX',
        'ply' => 'PLY',
        'usdz' => 'USDZ' // For AR on iOS
    ];

    /**
     * Boot the model
     */
    protected static function boot()
    {
        parent::boot();

        static::deleting(function ($model) {
            // Delete the model file
            if ($model->model_file && Storage::disk('public')->exists('3d-models/' . $model->model_file)) {
                Storage::disk('public')->delete('3d-models/' . $model->model_file);
            }

            // Delete thumbnail
            if ($model->thumbnail && Storage::disk('public')->exists('3d-models/thumbnails/' . $model->thumbnail)) {
                Storage::disk('public')->delete('3d-models/thumbnails/' . $model->thumbnail);
            }
        });
    }

    /**
     * Get the property that owns the 3D model
     */
    public function property(): BelongsTo
    {
        return $this->belongsTo(Property::class);
    }

    /**
     * Get the full model file URL
     */
    public function getModelUrlAttribute(): string
    {
        if ($this->model_url) {
            return $this->model_url; // External URL
        }

        if ($this->model_file) {
            return asset('storage/3d-models/' . $this->model_file);
        }

        return '';
    }

    /**
     * Get the thumbnail URL
     */
    public function getThumbnailUrlAttribute(): string
    {
        if ($this->thumbnail) {
            return asset('storage/3d-models/thumbnails/' . $this->thumbnail);
        }

        return asset('images/3d-model-placeholder.jpg');
    }

    /**
     * Get formatted file size
     */
    public function getFormattedFileSizeAttribute(): string
    {
        if (!$this->file_size) {
            return 'Unknown';
        }

        $bytes = $this->file_size;
        $units = ['B', 'KB', 'MB', 'GB'];
        
        for ($i = 0; $bytes > 1024 && $i < count($units) - 1; $i++) {
            $bytes /= 1024;
        }

        return round($bytes, 2) . ' ' . $units[$i];
    }

    /**
     * Check if model is ready for viewing
     */
    public function isReady(): bool
    {
        return $this->is_active && ($this->model_file || $this->model_url);
    }

    /**
     * Get model viewer configuration
     */
    public function getViewerConfig(): array
    {
        return [
            'model_url' => $this->model_url_attribute,
            'model_type' => $this->model_type,
            'thumbnail' => $this->thumbnail_url_attribute,
            'description' => $this->description,
            'auto_rotate' => true,
            'environment_lighting' => true,
            'shadow_intensity' => 0.7,
            'camera_controls' => true,
            'ar_enabled' => in_array($this->model_type, ['gltf', 'usdz']),
            'vr_enabled' => $this->model_type === 'gltf'
        ];
    }

    /**
     * Scope for active models
     */
    public function scopeActive($query)
    {
        return $query->where('is_active', true);
    }

    /**
     * Scope for models by type
     */
    public function scopeByType($query, string $type)
    {
        return $query->where('model_type', $type);
    }
}
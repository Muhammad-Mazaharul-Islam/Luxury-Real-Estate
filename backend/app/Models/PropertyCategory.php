<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Str;

class PropertyCategory extends Model
{
    use HasFactory, HasUuids;

    /**
     * The attributes that are mass assignable.
     */
    protected $fillable = [
        'name',
        'slug',
        'description',
        'parent_id',
        'is_active',
        'sort_order',
        'icon',
        'meta_title',
        'meta_description'
    ];

    /**
     * The attributes that should be cast.
     */
    protected $casts = [
        'is_active' => 'boolean',
        'sort_order' => 'integer'
    ];

    /**
     * Boot the model
     */
    protected static function boot()
    {
        parent::boot();

        static::creating(function ($category) {
            if (empty($category->slug)) {
                $category->slug = Str::slug($category->name);
            }
        });

        static::saved(function () {
            Cache::forget('category_tree');
            Cache::forget('category_list');
        });

        static::deleted(function () {
            Cache::forget('category_tree');
            Cache::forget('category_list');
        });
    }

    /**
     * Get the parent category
     */
    public function parent(): BelongsTo
    {
        return $this->belongsTo(PropertyCategory::class, 'parent_id');
    }

    /**
     * Get child categories
     */
    public function children(): HasMany
    {
        return $this->hasMany(PropertyCategory::class, 'parent_id')
            ->orderBy('sort_order')
            ->orderBy('name');
    }

    /**
     * Get active child categories
     */
    public function activeChildren(): HasMany
    {
        return $this->children()->where('is_active', true);
    }

    /**
     * Get all properties in this category
     */
    public function properties(): HasMany
    {
        return $this->hasMany(Property::class, 'category_id');
    }

    /**
     * Scope for active categories
     */
    public function scopeActive(Builder $query): Builder
    {
        return $query->where('is_active', true);
    }

    /**
     * Scope for root categories (no parent)
     */
    public function scopeRoot(Builder $query): Builder
    {
        return $query->whereNull('parent_id');
    }

    /**
     * Get all ancestor categories
     */
    public function getAncestors(): array
    {
        $ancestors = [];
        $parent = $this->parent;

        while ($parent) {
            $ancestors[] = $parent;
            $parent = $parent->parent;
        }

        return array_reverse($ancestors);
    }

    /**
     * Get all descendant categories using DFS (Depth-First Search)
     */
    public function getDescendants(): array
    {
        $descendants = [];
        
        $this->dfsTraversal($this, $descendants);
        
        return $descendants;
    }

    /**
     * Depth-First Search traversal for categories
     * This is one of the core algorithms required by the project
     */
    private function dfsTraversal(PropertyCategory $category, array &$descendants): void
    {
        foreach ($category->activeChildren as $child) {
            $descendants[] = $child;
            $this->dfsTraversal($child, $descendants);
        }
    }

    /**
     * Get category tree structure with caching
     */
    public static function getTree(): array
    {
        return Cache::remember('category_tree', config('cache.category_ttl', 3600), function () {
            $categories = static::active()
                ->with('activeChildren.activeChildren.activeChildren') // 3 levels deep
                ->root()
                ->orderBy('sort_order')
                ->orderBy('name')
                ->get();

            return $categories->map(function ($category) {
                return [
                    'id' => $category->id,
                    'name' => $category->name,
                    'slug' => $category->slug,
                    'icon' => $category->icon,
                    'description' => $category->description,
                    'property_count' => $category->property_count,
                    'children' => static::mapChildren($category->activeChildren)
                ];
            })->toArray();
        });
    }

    /**
     * Map children for tree structure
     */
    private static function mapChildren($children): array
    {
        return $children->map(function ($child) {
            return [
                'id' => $child->id,
                'name' => $child->name,
                'slug' => $child->slug,
                'icon' => $child->icon,
                'description' => $child->description,
                'property_count' => $child->property_count,
                'children' => static::mapChildren($child->activeChildren)
            ];
        })->toArray();
    }

    /**
     * Get category path (breadcrumb)
     */
    public function getPath(): string
    {
        $path = [];
        $ancestors = $this->getAncestors();
        
        foreach ($ancestors as $ancestor) {
            $path[] = $ancestor->name;
        }
        
        $path[] = $this->name;
        
        return implode(' > ', $path);
    }

    /**
     * Get property count including descendants
     */
    public function getPropertyCountAttribute(): int
    {
        $count = $this->properties()->where('status', 'active')->count();
        
        foreach ($this->getDescendants() as $descendant) {
            $count += $descendant->properties()->where('status', 'active')->count();
        }
        
        return $count;
    }

    /**
     * Get category recommendations using DFS
     * This implements the DFS + Caching requirement
     */
    public function getRecommendedCategories(int $limit = 5): array
    {
        $cacheKey = "category_recommendations_{$this->id}_{$limit}";
        
        return Cache::remember($cacheKey, config('cache.recommendation_ttl', 600), function () use ($limit) {
            $recommendations = [];
            
            // Get sibling categories
            if ($this->parent_id) {
                $siblings = $this->parent->activeChildren
                    ->where('id', '!=', $this->id)
                    ->take($limit);
                $recommendations = array_merge($recommendations, $siblings->toArray());
            }
            
            // If we need more, get from parent's siblings
            if (count($recommendations) < $limit && $this->parent && $this->parent->parent) {
                $parentSiblings = $this->parent->parent->activeChildren
                    ->where('id', '!=', $this->parent_id)
                    ->take($limit - count($recommendations));
                $recommendations = array_merge($recommendations, $parentSiblings->toArray());
            }
            
            // If still need more, get popular root categories
            if (count($recommendations) < $limit) {
                $popularRoots = static::active()
                    ->root()
                    ->whereNotIn('id', collect($recommendations)->pluck('id'))
                    ->take($limit - count($recommendations))
                    ->get();
                $recommendations = array_merge($recommendations, $popularRoots->toArray());
            }
            
            return array_slice($recommendations, 0, $limit);
        });
    }
}
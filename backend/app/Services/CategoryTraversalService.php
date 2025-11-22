<?php

namespace App\Services;

use App\Models\PropertyCategory;
use Illuminate\Support\Collection;

class CategoryTraversalService
{
    /**
     * Depth-First Search implementation for category tree traversal
     */
    public function dfsTraversal(?int $parentId = null, int $depth = 0): Collection
    {
        $categories = PropertyCategory::where('parent_id', $parentId)
            ->where('is_active', true)
            ->orderBy('sort_order')
            ->orderBy('name')
            ->get();

        $result = collect();

        foreach ($categories as $category) {
            // Add current category with depth information
            $categoryData = $category->toArray();
            $categoryData['depth'] = $depth;
            $categoryData['has_children'] = $this->hasChildren($category->id);
            
            // Get property count for this category and all subcategories
            $categoryData['total_properties_count'] = $this->getTotalPropertiesCount($category->id);
            
            $result->push($categoryData);

            // Recursively get children (DFS)
            $children = $this->dfsTraversal($category->id, $depth + 1);
            $result = $result->merge($children);
        }

        return $result;
    }

    /**
     * Breadth-First Search implementation for category tree traversal
     */
    public function bfsTraversal(?int $parentId = null): Collection
    {
        $result = collect();
        $queue = collect([['parent_id' => $parentId, 'depth' => 0]]);

        while ($queue->isNotEmpty()) {
            $current = $queue->shift();
            $currentParentId = $current['parent_id'];
            $currentDepth = $current['depth'];

            $categories = PropertyCategory::where('parent_id', $currentParentId)
                ->where('is_active', true)
                ->orderBy('sort_order')
                ->orderBy('name')
                ->get();

            foreach ($categories as $category) {
                $categoryData = $category->toArray();
                $categoryData['depth'] = $currentDepth;
                $categoryData['has_children'] = $this->hasChildren($category->id);
                $categoryData['total_properties_count'] = $this->getTotalPropertiesCount($category->id);
                
                $result->push($categoryData);

                // Add children to queue for next level processing
                if ($this->hasChildren($category->id)) {
                    $queue->push([
                        'parent_id' => $category->id,
                        'depth' => $currentDepth + 1
                    ]);
                }
            }
        }

        return $result;
    }

    /**
     * Get category hierarchy path from root to given category
     */
    public function getCategoryPath(int $categoryId): Collection
    {
        $path = collect();
        $currentCategory = PropertyCategory::find($categoryId);

        while ($currentCategory) {
            $path->prepend($currentCategory);
            $currentCategory = $currentCategory->parent;
        }

        return $path;
    }

    /**
     * Get all descendant categories using DFS
     */
    public function getAllDescendants(int $categoryId): Collection
    {
        $descendants = collect();
        $children = PropertyCategory::where('parent_id', $categoryId)->get();

        foreach ($children as $child) {
            $descendants->push($child);
            // Recursively get descendants
            $childDescendants = $this->getAllDescendants($child->id);
            $descendants = $descendants->merge($childDescendants);
        }

        return $descendants;
    }

    /**
     * Get all ancestor categories
     */
    public function getAllAncestors(int $categoryId): Collection
    {
        $ancestors = collect();
        $category = PropertyCategory::find($categoryId);

        while ($category && $category->parent) {
            $ancestors->prepend($category->parent);
            $category = $category->parent;
        }

        return $ancestors;
    }

    /**
     * Find categories by depth level
     */
    public function getCategoriesByDepth(int $targetDepth): Collection
    {
        $allCategories = $this->dfsTraversal();
        return $allCategories->filter(function ($category) use ($targetDepth) {
            return $category['depth'] === $targetDepth;
        });
    }

    /**
     * Get category tree structure for frontend
     */
    public function getCategoryTree(?int $parentId = null): Collection
    {
        $categories = PropertyCategory::where('parent_id', $parentId)
            ->where('is_active', true)
            ->with(['properties' => function($query) {
                $query->where('status', 'active')->select(['id', 'category_id', 'name', 'price']);
            }])
            ->orderBy('sort_order')
            ->orderBy('name')
            ->get();

        return $categories->map(function ($category) {
            $categoryArray = $category->toArray();
            $categoryArray['children'] = $this->getCategoryTree($category->id);
            $categoryArray['properties_count'] = $category->properties->count();
            $categoryArray['total_properties_count'] = $this->getTotalPropertiesCount($category->id);
            return $categoryArray;
        });
    }

    /**
     * Search categories using DFS with keyword matching
     */
    public function searchCategories(string $keyword): Collection
    {
        $allCategories = $this->dfsTraversal();
        
        return $allCategories->filter(function ($category) use ($keyword) {
            $searchableFields = [
                $category['name'],
                $category['description'] ?? ''
            ];
            
            foreach ($searchableFields as $field) {
                if (stripos($field, $keyword) !== false) {
                    return true;
                }
            }
            
            return false;
        });
    }

    /**
     * Get sibling categories
     */
    public function getSiblingCategories(int $categoryId): Collection
    {
        $category = PropertyCategory::find($categoryId);
        
        if (!$category) {
            return collect();
        }

        return PropertyCategory::where('parent_id', $category->parent_id)
            ->where('id', '!=', $categoryId)
            ->where('is_active', true)
            ->orderBy('sort_order')
            ->orderBy('name')
            ->get();
    }

    /**
     * Get category statistics with DFS aggregation
     */
    public function getCategoryStatistics(int $categoryId): array
    {
        $category = PropertyCategory::find($categoryId);
        
        if (!$category) {
            return [];
        }

        $descendants = $this->getAllDescendants($categoryId);
        $allCategoryIds = $descendants->pluck('id')->push($categoryId);

        return [
            'category_id' => $categoryId,
            'name' => $category->name,
            'depth' => $this->getCategoryDepth($categoryId),
            'direct_children_count' => PropertyCategory::where('parent_id', $categoryId)->count(),
            'total_descendants_count' => $descendants->count(),
            'direct_properties_count' => $category->properties()->where('status', 'active')->count(),
            'total_properties_count' => \App\Models\Property::whereIn('category_id', $allCategoryIds)
                ->where('status', 'active')->count(),
            'avg_property_price' => \App\Models\Property::whereIn('category_id', $allCategoryIds)
                ->where('status', 'active')->avg('price'),
            'min_property_price' => \App\Models\Property::whereIn('category_id', $allCategoryIds)
                ->where('status', 'active')->min('price'),
            'max_property_price' => \App\Models\Property::whereIn('category_id', $allCategoryIds)
                ->where('status', 'active')->max('price')
        ];
    }

    /**
     * Validate category hierarchy (detect cycles)
     */
    public function validateHierarchy(): array
    {
        $issues = [];
        $allCategories = PropertyCategory::all();
        
        foreach ($allCategories as $category) {
            // Check for cycles using DFS
            if ($this->hasCycle($category->id)) {
                $issues[] = [
                    'type' => 'cycle',
                    'category_id' => $category->id,
                    'category_name' => $category->name,
                    'message' => 'Circular reference detected'
                ];
            }
            
            // Check for orphaned categories (non-root with invalid parent)
            if ($category->parent_id && !PropertyCategory::find($category->parent_id)) {
                $issues[] = [
                    'type' => 'orphan',
                    'category_id' => $category->id,
                    'category_name' => $category->name,
                    'message' => 'Invalid parent category reference'
                ];
            }
        }
        
        return $issues;
    }

    /**
     * Check if category has children
     */
    private function hasChildren(int $categoryId): bool
    {
        return PropertyCategory::where('parent_id', $categoryId)->exists();
    }

    /**
     * Get total properties count including all descendants
     */
    private function getTotalPropertiesCount(int $categoryId): int
    {
        $descendants = $this->getAllDescendants($categoryId);
        $allCategoryIds = $descendants->pluck('id')->push($categoryId);
        
        return \App\Models\Property::whereIn('category_id', $allCategoryIds)
            ->where('status', 'active')
            ->count();
    }

    /**
     * Get category depth from root
     */
    private function getCategoryDepth(int $categoryId): int
    {
        $depth = 0;
        $category = PropertyCategory::find($categoryId);
        
        while ($category && $category->parent) {
            $depth++;
            $category = $category->parent;
        }
        
        return $depth;
    }

    /**
     * Check for cycles in category hierarchy using DFS
     */
    private function hasCycle(int $categoryId, array $visited = [], array $recursionStack = []): bool
    {
        $visited[$categoryId] = true;
        $recursionStack[$categoryId] = true;
        
        $children = PropertyCategory::where('parent_id', $categoryId)->pluck('id');
        
        foreach ($children as $childId) {
            if (!isset($visited[$childId])) {
                if ($this->hasCycle($childId, $visited, $recursionStack)) {
                    return true;
                }
            } elseif (isset($recursionStack[$childId])) {
                return true; // Cycle detected
            }
        }
        
        unset($recursionStack[$categoryId]);
        return false;
    }
}
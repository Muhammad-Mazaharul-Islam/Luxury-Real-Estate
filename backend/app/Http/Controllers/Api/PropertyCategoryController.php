<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\PropertyCategory;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\ValidationException;

class PropertyCategoryController extends Controller
{
    /**
     * Display a listing of property categories
     */
    public function index(Request $request): JsonResponse
    {
        try {
            $query = PropertyCategory::query();

            // Filter by status if provided
            if ($request->filled('status')) {
                $query->where('is_active', $request->status === 'active');
            }

            // Search by name if provided
            if ($request->filled('search')) {
                $query->where('name', 'LIKE', '%' . $request->search . '%')
                      ->orWhere('description', 'LIKE', '%' . $request->search . '%');
            }

            // Include property count if requested
            if ($request->boolean('with_property_count')) {
                $query->withCount('properties');
            }

            // Include only categories with properties if requested
            if ($request->boolean('with_properties_only')) {
                $query->has('properties');
            }

            $categories = $query->orderBy('sort_order')
                               ->orderBy('name')
                               ->get();

            return response()->json([
                'success' => true,
                'data' => $categories
            ]);

        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Failed to fetch categories',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Store a newly created category
     */
    public function store(Request $request): JsonResponse
    {
        try {
            $validated = $request->validate([
                'name' => 'required|string|max:100|unique:property_categories,name',
                'description' => 'nullable|string|max:500',
                'icon' => 'nullable|image|mimes:jpeg,jpg,png,svg|max:2048',
                'color' => 'nullable|string|regex:/^#([0-9A-F]{3}){1,2}$/i',
                'is_active' => 'boolean',
                'sort_order' => 'nullable|integer|min:0'
            ]);

            // Handle icon upload
            if ($request->hasFile('icon')) {
                $iconFile = $request->file('icon');
                $iconName = time() . '_' . $iconFile->getClientOriginalName();
                $iconPath = $iconFile->storeAs('category_icons', $iconName, 'public');
                $validated['icon'] = $iconName;
            }

            // Set default sort order if not provided
            if (!isset($validated['sort_order'])) {
                $maxSortOrder = PropertyCategory::max('sort_order') ?? 0;
                $validated['sort_order'] = $maxSortOrder + 1;
            }

            $category = PropertyCategory::create($validated);

            return response()->json([
                'success' => true,
                'message' => 'Category created successfully',
                'data' => $category
            ], 201);

        } catch (ValidationException $e) {
            return response()->json([
                'success' => false,
                'message' => 'Validation failed',
                'errors' => $e->errors()
            ], 422);

        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Failed to create category',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Display the specified category
     */
    public function show(string $id): JsonResponse
    {
        try {
            $category = PropertyCategory::withCount('properties')->findOrFail($id);

            return response()->json([
                'success' => true,
                'data' => $category
            ]);

        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Category not found',
                'error' => $e->getMessage()
            ], 404);
        }
    }

    /**
     * Update the specified category
     */
    public function update(Request $request, string $id): JsonResponse
    {
        try {
            $category = PropertyCategory::findOrFail($id);

            $validated = $request->validate([
                'name' => 'sometimes|string|max:100|unique:property_categories,name,' . $id,
                'description' => 'sometimes|nullable|string|max:500',
                'icon' => 'sometimes|nullable|image|mimes:jpeg,jpg,png,svg|max:2048',
                'color' => 'sometimes|nullable|string|regex:/^#([0-9A-F]{3}){1,2}$/i',
                'is_active' => 'sometimes|boolean',
                'sort_order' => 'sometimes|nullable|integer|min:0'
            ]);

            // Handle icon upload
            if ($request->hasFile('icon')) {
                // Delete old icon if exists
                if ($category->icon) {
                    Storage::disk('public')->delete('category_icons/' . $category->icon);
                }

                $iconFile = $request->file('icon');
                $iconName = time() . '_' . $iconFile->getClientOriginalName();
                $iconPath = $iconFile->storeAs('category_icons', $iconName, 'public');
                $validated['icon'] = $iconName;
            }

            $category->update($validated);

            return response()->json([
                'success' => true,
                'message' => 'Category updated successfully',
                'data' => $category->fresh()
            ]);

        } catch (ValidationException $e) {
            return response()->json([
                'success' => false,
                'message' => 'Validation failed',
                'errors' => $e->errors()
            ], 422);

        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Failed to update category',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Remove the specified category
     */
    public function destroy(string $id): JsonResponse
    {
        try {
            $category = PropertyCategory::findOrFail($id);

            // Check if category has properties
            if ($category->properties()->count() > 0) {
                return response()->json([
                    'success' => false,
                    'message' => 'Cannot delete category with associated properties'
                ], 400);
            }

            // Delete icon file if exists
            if ($category->icon) {
                Storage::disk('public')->delete('category_icons/' . $category->icon);
            }

            $category->delete();

            return response()->json([
                'success' => true,
                'message' => 'Category deleted successfully'
            ]);

        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Failed to delete category',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Get categories with their properties
     */
    public function getCategoriesWithProperties(Request $request): JsonResponse
    {
        try {
            $validated = $request->validate([
                'limit' => 'nullable|integer|min:1|max:50'
            ]);

            $limit = $validated['limit'] ?? null;

            $categories = PropertyCategory::where('is_active', true)
                ->with(['properties' => function($query) use ($limit) {
                    $query->where('status', 'active')
                          ->with(['images'])
                          ->orderBy('is_featured', 'desc')
                          ->orderBy('created_at', 'desc');
                    
                    if ($limit) {
                        $query->limit($limit);
                    }
                }])
                ->withCount(['properties as active_properties_count' => function($query) {
                    $query->where('status', 'active');
                }])
                ->orderBy('sort_order')
                ->orderBy('name')
                ->get();

            return response()->json([
                'success' => true,
                'data' => $categories
            ]);

        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Failed to fetch categories with properties',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Get featured categories
     */
    public function getFeaturedCategories(): JsonResponse
    {
        try {
            $categories = PropertyCategory::where('is_active', true)
                ->whereHas('properties', function($query) {
                    $query->where('status', 'active')
                          ->where('is_featured', true);
                })
                ->withCount(['properties as featured_properties_count' => function($query) {
                    $query->where('status', 'active')
                          ->where('is_featured', true);
                }])
                ->orderBy('sort_order')
                ->orderBy('name')
                ->limit(6)
                ->get();

            return response()->json([
                'success' => true,
                'data' => $categories
            ]);

        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Failed to fetch featured categories',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Update category sort order
     */
    public function updateSortOrder(Request $request): JsonResponse
    {
        try {
            $validated = $request->validate([
                'categories' => 'required|array',
                'categories.*.id' => 'required|exists:property_categories,id',
                'categories.*.sort_order' => 'required|integer|min:0'
            ]);

            foreach ($validated['categories'] as $categoryData) {
                PropertyCategory::where('id', $categoryData['id'])
                    ->update(['sort_order' => $categoryData['sort_order']]);
            }

            return response()->json([
                'success' => true,
                'message' => 'Sort order updated successfully'
            ]);

        } catch (ValidationException $e) {
            return response()->json([
                'success' => false,
                'message' => 'Validation failed',
                'errors' => $e->errors()
            ], 422);

        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Failed to update sort order',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Toggle category active status
     */
    public function toggleStatus(string $id): JsonResponse
    {
        try {
            $category = PropertyCategory::findOrFail($id);
            
            $category->update([
                'is_active' => !$category->is_active
            ]);

            return response()->json([
                'success' => true,
                'message' => 'Category status updated successfully',
                'data' => $category->fresh()
            ]);

        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Failed to update category status',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Get category statistics
     */
    public function getCategoryStats(): JsonResponse
    {
        try {
            $stats = [
                'total_categories' => PropertyCategory::count(),
                'active_categories' => PropertyCategory::where('is_active', true)->count(),
                'inactive_categories' => PropertyCategory::where('is_active', false)->count(),
                'categories_with_properties' => PropertyCategory::has('properties')->count(),
                'empty_categories' => PropertyCategory::doesntHave('properties')->count()
            ];

            return response()->json([
                'success' => true,
                'data' => $stats
            ]);

        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Failed to fetch category statistics',
                'error' => $e->getMessage()
            ], 500);
        }
    }
}

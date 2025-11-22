<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\PropertyRequest;
use App\Models\Property;
use App\Models\PropertyImage;
use App\Models\Property3DModel;
use App\Services\MongoDBService;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;

class PropertyController extends Controller
{
    protected $mongoService;

    public function __construct(MongoDBService $mongoService)
    {
        $this->mongoService = $mongoService;
    }

    /**
     * Display a listing of properties
     */
    public function index(Request $request): JsonResponse
    {
        try {
            $query = Property::with(['category', 'images', 'threeDModel'])
                ->where('status', 'active');

            // Apply filters
            if ($request->filled('category_id')) {
                $query->where('category_id', $request->category_id);
            }

            if ($request->filled('property_type')) {
                $query->where('property_type', $request->property_type);
            }

            if ($request->filled('min_price')) {
                $query->where('price', '>=', $request->min_price);
            }

            if ($request->filled('max_price')) {
                $query->where('price', '<=', $request->max_price);
            }

            if ($request->filled('bedrooms')) {
                $query->where('bedrooms', '>=', $request->bedrooms);
            }

            if ($request->filled('bathrooms')) {
                $query->where('bathrooms', '>=', $request->bathrooms);
            }

            if ($request->filled('location')) {
                $query->where('location', 'LIKE', '%' . $request->location . '%');
            }

            // Sorting
            $sortBy = $request->get('sort_by', 'created_at');
            $sortDirection = $request->get('sort_direction', 'desc');
            
            if (in_array($sortBy, ['price', 'created_at', 'bedrooms', 'bathrooms', 'sqft'])) {
                $query->orderBy($sortBy, $sortDirection);
            }

            // Pagination
            $perPage = min($request->get('per_page', 12), 50);
            $properties = $query->paginate($perPage);

            return response()->json([
                'success' => true,
                'data' => $properties,
                'filters_applied' => $request->only([
                    'category_id', 'property_type', 'min_price', 'max_price', 
                    'bedrooms', 'bathrooms', 'location'
                ])
            ]);

        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Failed to fetch properties',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Store a newly created property
     */
    public function store(PropertyRequest $request): JsonResponse
    {
        try {
            DB::beginTransaction();

            $property = Property::create($request->validated());

            // Handle image uploads if provided
            if ($request->hasFile('images')) {
                $this->handleImageUploads($property, $request->file('images'));
            }

            // Handle 3D model upload if provided
            if ($request->hasFile('model_file')) {
                $this->handle3DModelUpload($property, $request->file('model_file'));
            }

            DB::commit();

            return response()->json([
                'success' => true,
                'message' => 'Property created successfully',
                'data' => $property->load(['category', 'images', 'threeDModel'])
            ], 201);

        } catch (\Exception $e) {
            DB::rollBack();
            
            return response()->json([
                'success' => false,
                'message' => 'Failed to create property',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Display the specified property
     */
    public function show(Request $request, string $id): JsonResponse
    {
        try {
            $property = Property::with(['category', 'images', 'threeDModel'])
                ->findOrFail($id);

            // Track property view if user is authenticated
            if ($request->user()) {
                $this->mongoService->trackPropertyView(
                    $property->id,
                    $request->user()->id,
                    [
                        'ip_address' => $request->ip(),
                        'user_agent' => $request->userAgent(),
                        'referrer' => $request->header('referer'),
                        'timestamp' => now()
                    ]
                );
            }

            return response()->json([
                'success' => true,
                'data' => $property
            ]);

        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Property not found',
                'error' => $e->getMessage()
            ], 404);
        }
    }

    /**
     * Update the specified property
     */
    public function update(PropertyRequest $request, string $id): JsonResponse
    {
        try {
            $property = Property::findOrFail($id);
            
            $property->update($request->validated());

            return response()->json([
                'success' => true,
                'message' => 'Property updated successfully',
                'data' => $property->load(['category', 'images', 'threeDModel'])
            ]);

        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Failed to update property',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Remove the specified property
     */
    public function destroy(string $id): JsonResponse
    {
        try {
            $property = Property::findOrFail($id);
            
            // Delete associated files
            $this->deletePropertyFiles($property);
            
            $property->delete();

            return response()->json([
                'success' => true,
                'message' => 'Property deleted successfully'
            ]);

        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Failed to delete property',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Search properties
     */
    public function search(Request $request): JsonResponse
    {
        try {
            $validated = $request->validate([
                'query' => 'required|string|max:255',
                'filters' => 'sometimes|array'
            ]);

            $query = Property::with(['category', 'images'])
                ->where('status', 'active')
                ->where(function($q) use ($validated) {
                    $searchTerm = $validated['query'];
                    $q->where('name', 'LIKE', "%{$searchTerm}%")
                      ->orWhere('description', 'LIKE', "%{$searchTerm}%")
                      ->orWhere('location', 'LIKE', "%{$searchTerm}%")
                      ->orWhere('address', 'LIKE', "%{$searchTerm}%");
                });

            // Apply additional filters if provided
            if (isset($validated['filters'])) {
                $filters = $validated['filters'];
                
                if (isset($filters['min_price'])) {
                    $query->where('price', '>=', $filters['min_price']);
                }
                
                if (isset($filters['max_price'])) {
                    $query->where('price', '<=', $filters['max_price']);
                }
                
                if (isset($filters['property_type'])) {
                    $query->where('property_type', $filters['property_type']);
                }
                
                if (isset($filters['bedrooms'])) {
                    $query->where('bedrooms', '>=', $filters['bedrooms']);
                }
            }

            $properties = $query->paginate(12);

            // Track search query
            if ($request->user()) {
                $this->mongoService->trackSearchQuery(
                    [
                        'query' => $validated['query'],
                        'filters' => $validated['filters'] ?? [],
                        'user_id' => $request->user()->id,
                        'ip_address' => $request->ip(),
                        'timestamp' => now()
                    ],
                    $properties->total(),
                    $request->user()->id
                );
            }

            return response()->json([
                'success' => true,
                'data' => $properties,
                'search_params' => $validated
            ]);

        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Search failed',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Get featured properties
     */
    public function getFeatured(): JsonResponse
    {
        try {
            $properties = Property::with(['category', 'images'])
                ->where('status', 'active')
                ->where('is_featured', true)
                ->orderBy('created_at', 'desc')
                ->limit(8)
                ->get();

            return response()->json([
                'success' => true,
                'data' => $properties
            ]);

        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Failed to fetch featured properties',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Get similar properties
     */
    public function getSimilarProperties(string $id): JsonResponse
    {
        try {
            $property = Property::findOrFail($id);
            
            $similar = Property::with(['category', 'images'])
                ->where('status', 'active')
                ->where('id', '!=', $id)
                ->where(function($query) use ($property) {
                    $query->where('category_id', $property->category_id)
                          ->orWhere('property_type', $property->property_type)
                          ->orWhere('location', 'LIKE', '%' . explode(',', $property->location)[0] . '%');
                })
                ->whereBetween('price', [
                    $property->price * 0.7, 
                    $property->price * 1.3
                ])
                ->orderBy(DB::raw('ABS(price - ' . $property->price . ')'))
                ->limit(6)
                ->get();

            return response()->json([
                'success' => true,
                'data' => $similar
            ]);

        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Failed to fetch similar properties',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Track property view
     */
    public function trackView(Request $request, string $id): JsonResponse
    {
        try {
            $property = Property::findOrFail($id);
            
            $this->mongoService->trackPropertyView(
                $property->id,
                $request->user()->id,
                [
                    'ip_address' => $request->ip(),
                    'user_agent' => $request->userAgent(),
                    'timestamp' => now(),
                    'source' => 'manual_track'
                ]
            );

            return response()->json([
                'success' => true,
                'message' => 'Property view tracked'
            ]);

        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Failed to track view',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Handle image uploads
     */
    private function handleImageUploads(Property $property, array $images): void
    {
        foreach ($images as $index => $image) {
            $filename = time() . '_' . $index . '.' . $image->getClientOriginalExtension();
            $path = $image->storeAs('property_images', $filename, 'public');

            PropertyImage::create([
                'property_id' => $property->id,
                'image' => $filename,
                'alt_text' => $property->name . ' - Image ' . ($index + 1),
                'is_primary' => $index === 0,
                'sort_order' => $index + 1
            ]);
        }
    }

    /**
     * Handle 3D model upload
     */
    private function handle3DModelUpload(Property $property, $modelFile): void
    {
        $filename = time() . '_model.' . $modelFile->getClientOriginalExtension();
        $path = $modelFile->storeAs('3d_models', $filename, 'public');

        Property3DModel::create([
            'property_id' => $property->id,
            'model_file' => $filename,
            'model_type' => $modelFile->getClientOriginalExtension(),
            'description' => '3D model for ' . $property->name,
            'file_size' => $modelFile->getSize(),
            'is_active' => true
        ]);
    }

    /**
     * Delete property files
     */
    private function deletePropertyFiles(Property $property): void
    {
        // Delete images
        foreach ($property->images as $image) {
            Storage::disk('public')->delete('property_images/' . $image->image);
        }

        // Delete 3D model
        if ($property->threeDModel) {
            Storage::disk('public')->delete('3d_models/' . $property->threeDModel->model_file);
        }
    }
}

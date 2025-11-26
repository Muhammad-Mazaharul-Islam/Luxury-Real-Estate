"""
URL patterns for 3D models and media API endpoints
"""
from django.urls import path, include
from rest_framework.routers import DefaultRouter
from rest_framework_nested import routers

from .views_3d import (
    PropertyImageViewSet, PropertyVideoViewSet, Property3DModelViewSet,
    PropertyDocumentViewSet, PropertyVirtualTourViewSet,
    EnhancedPropertyViewSet
)

# Main router
router = DefaultRouter()
router.register(r'properties', EnhancedPropertyViewSet, basename='property')

# Nested routers for property-related media
properties_router = routers.NestedDefaultRouter(router, r'properties', lookup='property')
properties_router.register(r'images', PropertyImageViewSet, basename='property-images')
properties_router.register(r'videos', PropertyVideoViewSet, basename='property-videos')
properties_router.register(r'models-3d', Property3DModelViewSet, basename='property-models-3d')
properties_router.register(r'documents', PropertyDocumentViewSet, basename='property-documents')
properties_router.register(r'virtual-tours', PropertyVirtualTourViewSet, basename='property-virtual-tours')

urlpatterns = [
    # Enhanced property endpoints with 3D support
    path('', include(router.urls)),
    path('', include(properties_router.urls)),
]

# API endpoints structure:
"""
Enhanced Property API Endpoints:

Base Properties:
- GET /properties/ - List all properties with media summary
- GET /properties/{id}/ - Get single property with all media
- GET /properties/{id}/media_gallery/ - Complete media gallery
- GET /properties/{id}/viewer_3d/ - 3D viewer configuration
- GET /properties/{id}/virtual_tour_player/ - Virtual tour player

Property Images:
- GET /properties/{id}/images/ - List property images
- POST /properties/{id}/images/ - Upload new image
- POST /properties/{id}/images/bulk_upload/ - Bulk upload images
- GET /properties/{id}/images/{image_id}/ - Get specific image
- PUT /properties/{id}/images/{image_id}/ - Update image
- DELETE /properties/{id}/images/{image_id}/ - Delete image
- POST /properties/{id}/images/{image_id}/set_primary/ - Set as primary

Property Videos:
- GET /properties/{id}/videos/ - List property videos
- POST /properties/{id}/videos/ - Upload new video
- GET /properties/{id}/videos/{video_id}/ - Get specific video
- PUT /properties/{id}/videos/{video_id}/ - Update video
- DELETE /properties/{id}/videos/{video_id}/ - Delete video

Property 3D Models:
- GET /properties/{id}/models-3d/ - List property 3D models
- POST /properties/{id}/models-3d/ - Upload new 3D model
- GET /properties/{id}/models-3d/{model_id}/ - Get specific model
- PUT /properties/{id}/models-3d/{model_id}/ - Update model
- DELETE /properties/{id}/models-3d/{model_id}/ - Delete model
- GET /properties/{id}/models-3d/{model_id}/viewer_config/ - Viewer config
- POST /properties/{id}/models-3d/{model_id}/update_camera_position/ - Update camera
- POST /properties/{id}/models-3d/{model_id}/add_hotspot/ - Add hotspot
- POST /properties/{id}/models-3d/{model_id}/set_featured/ - Set as featured

Property Documents:
- GET /properties/{id}/documents/ - List property documents
- POST /properties/{id}/documents/ - Upload new document
- GET /properties/{id}/documents/{doc_id}/ - Get specific document
- PUT /properties/{id}/documents/{doc_id}/ - Update document
- DELETE /properties/{id}/documents/{doc_id}/ - Delete document
- POST /properties/{id}/documents/{doc_id}/download/ - Download document

Virtual Tours:
- GET /properties/{id}/virtual-tours/ - List virtual tours
- POST /properties/{id}/virtual-tours/ - Create new tour
- GET /properties/{id}/virtual-tours/{tour_id}/ - Get specific tour
- PUT /properties/{id}/virtual-tours/{tour_id}/ - Update tour
- DELETE /properties/{id}/virtual-tours/{tour_id}/ - Delete tour
- POST /properties/{id}/virtual-tours/{tour_id}/increment_views/ - Track views
- GET /properties/{id}/virtual-tours/{tour_id}/player_config/ - Player config

Example Usage:
- GET /api/v1/properties/1/media_gallery/ - Full media gallery
- POST /api/v1/properties/1/images/bulk_upload/ - Upload multiple images
- GET /api/v1/properties/1/models-3d/1/viewer_config/ - 3D viewer setup
- POST /api/v1/properties/1/models-3d/1/add_hotspot/ - Add interactive point
- GET /api/v1/properties/1/virtual-tours/1/player_config/ - Tour player setup
"""
"""
Enhanced API views for 3D models and media management
"""
from rest_framework import status, permissions, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.parsers import MultiPartParser, FormParser, JSONParser
from django.shortcuts import get_object_or_404
from django.db.models import Prefetch
from django.core.files.storage import default_storage
import logging

from .serializers_3d import (
    PropertyImageSerializer, PropertyVideoSerializer, Property3DModelSerializer,
    PropertyDocumentSerializer, PropertyVirtualTourSerializer,
    EnhancedPropertySerializer, Property3DViewerConfigSerializer
)
from properties.models import Property
from properties.models_3d import (
    PropertyImage3D, PropertyVideo3D, Property3DModel,
    PropertyDocument3D, PropertyVirtualTour3D
)

logger = logging.getLogger(__name__)


class PropertyImageViewSet(viewsets.ModelViewSet):
    """ViewSet for property images with upload support"""
    serializer_class = PropertyImageSerializer
    permission_classes = [permissions.IsAuthenticated]
    parser_classes = [MultiPartParser, FormParser, JSONParser]
    
    def get_queryset(self):
        property_id = self.kwargs.get('property_pk')
        if property_id:
            return PropertyImage3D.objects.filter(property_obj_id=property_id)
        return PropertyImage3D.objects.none()
    
    def perform_create(self, serializer):
        property_id = self.kwargs.get('property_pk')
        property_obj = get_object_or_404(Property, pk=property_id)
        
        # Check permissions
        user = self.request.user
        if user.role not in ['admin', 'agent'] or (user.role == 'agent' and property_obj.agent != user):
            raise permissions.PermissionDenied("You don't have permission to add images to this property")
        
        serializer.save(property_obj=property_obj)

    @action(detail=True, methods=['post'])
    def set_primary(self, request, property_pk=None, pk=None):
        """Set an image as primary"""
        image = self.get_object()
        
        # Remove primary flag from other images
        PropertyImage3D.objects.filter(
            property_obj=image.property_obj,
            is_primary=True
        ).update(is_primary=False)
        
        # Set this image as primary
        image.is_primary = True
        image.save()
        
        return Response({
            'message': 'Image set as primary',
            'image_id': image.id
        })

    @action(detail=False, methods=['post'])
    def bulk_upload(self, request, property_pk=None):
        """Bulk upload multiple images"""
        property_obj = get_object_or_404(Property, pk=property_pk)
        
        # Check permissions
        user = request.user
        if user.role not in ['admin', 'agent'] or (user.role == 'agent' and property_obj.agent != user):
            raise permissions.PermissionDenied("You don't have permission to upload images")
        
        uploaded_files = request.FILES.getlist('images')
        if not uploaded_files:
            return Response(
                {'error': 'No images provided'},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        created_images = []
        for i, uploaded_file in enumerate(uploaded_files):
            image_data = {
                'image': uploaded_file,
                'title': request.data.get(f'title_{i}', f'Image {i+1}'),
                'room_type': request.data.get(f'room_type_{i}', 'other'),
                'order': i
            }
            
            serializer = self.get_serializer(data=image_data)
            if serializer.is_valid():
                serializer.save(property_obj=property_obj)
                created_images.append(serializer.data)
        
        return Response({
            'message': f'{len(created_images)} images uploaded successfully',
            'images': created_images
        }, status=status.HTTP_201_CREATED)


class PropertyVideoViewSet(viewsets.ModelViewSet):
    """ViewSet for property videos"""
    serializer_class = PropertyVideoSerializer
    permission_classes = [permissions.IsAuthenticated]
    parser_classes = [MultiPartParser, FormParser, JSONParser]
    
    def get_queryset(self):
        property_id = self.kwargs.get('property_pk')
        if property_id:
            return PropertyVideo3D.objects.filter(property_obj_id=property_id)
        return PropertyVideo3D.objects.none()
    
    def perform_create(self, serializer):
        property_id = self.kwargs.get('property_pk')
        property_obj = get_object_or_404(Property, pk=property_id)
        
        # Check permissions
        user = self.request.user
        if user.role not in ['admin', 'agent'] or (user.role == 'agent' and property_obj.agent != user):
            raise permissions.PermissionDenied("You don't have permission to add videos to this property")
        
        serializer.save(property_obj=property_obj)


class Property3DModelViewSet(viewsets.ModelViewSet):
    """ViewSet for 3D models with viewer configuration"""
    serializer_class = Property3DModelSerializer
    permission_classes = [permissions.IsAuthenticated]
    parser_classes = [MultiPartParser, FormParser, JSONParser]
    
    def get_queryset(self):
        property_id = self.kwargs.get('property_pk')
        if property_id:
            return Property3DModel.objects.filter(property_obj_id=property_id, is_active=True)
        return Property3DModel.objects.none()
    
    def perform_create(self, serializer):
        property_id = self.kwargs.get('property_pk')
        property_obj = get_object_or_404(Property, pk=property_id)
        
        # Check permissions
        user = self.request.user
        if user.role not in ['admin', 'agent'] or (user.role == 'agent' and property_obj.agent != user):
            raise permissions.PermissionDenied("You don't have permission to add 3D models to this property")
        
        serializer.save(property_obj=property_obj)

    @action(detail=True, methods=['get'])
    def viewer_config(self, request, property_pk=None, pk=None):
        """Get 3D viewer configuration"""
        model = self.get_object()
        config = model.get_viewer_config()
        
        # Add property context
        config.update({
            'property_id': model.property_obj.id,
            'property_name': model.property_obj.name,
            'model_id': model.id
        })
        
        serializer = Property3DViewerConfigSerializer(config)
        return Response(serializer.data)

    @action(detail=True, methods=['post'])
    def update_camera_position(self, request, property_pk=None, pk=None):
        """Update camera position for 3D model"""
        model = self.get_object()
        camera_position = request.data.get('camera_position')
        
        if not camera_position:
            return Response(
                {'error': 'Camera position data required'},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        model.camera_position = camera_position
        model.save(update_fields=['camera_position'])
        
        return Response({
            'message': 'Camera position updated',
            'camera_position': camera_position
        })

    @action(detail=True, methods=['post'])
    def add_hotspot(self, request, property_pk=None, pk=None):
        """Add interactive hotspot to 3D model"""
        model = self.get_object()
        hotspot_data = request.data
        
        required_fields = ['x', 'y', 'z', 'title']
        if not all(field in hotspot_data for field in required_fields):
            return Response(
                {'error': 'Hotspot requires x, y, z coordinates and title'},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        # Add to existing hotspots
        hotspots = model.interactive_hotspots or []
        hotspot_data['id'] = len(hotspots) + 1
        hotspots.append(hotspot_data)
        
        model.interactive_hotspots = hotspots
        model.has_interactions = True
        model.save(update_fields=['interactive_hotspots', 'has_interactions'])
        
        return Response({
            'message': 'Hotspot added successfully',
            'hotspot': hotspot_data,
            'total_hotspots': len(hotspots)
        })

    @action(detail=True, methods=['post'])
    def set_featured(self, request, property_pk=None, pk=None):
        """Set 3D model as featured"""
        model = self.get_object()
        
        # Remove featured flag from other models
        Property3DModel.objects.filter(
            property_obj=model.property_obj,
            is_featured=True
        ).update(is_featured=False)
        
        # Set this model as featured
        model.is_featured = True
        model.save()
        
        return Response({
            'message': '3D model set as featured',
            'model_id': model.id
        })


class PropertyDocumentViewSet(viewsets.ModelViewSet):
    """ViewSet for property documents"""
    serializer_class = PropertyDocumentSerializer
    permission_classes = [permissions.IsAuthenticated]
    parser_classes = [MultiPartParser, FormParser, JSONParser]
    
    def get_queryset(self):
        property_id = self.kwargs.get('property_pk')
        if property_id:
            # Filter based on user permissions
            queryset = PropertyDocument3D.objects.filter(property_obj_id=property_id)
            if self.request.user.role == 'user':
                queryset = queryset.filter(is_public=True)
            return queryset
        return PropertyDocument3D.objects.none()
    
    def perform_create(self, serializer):
        property_id = self.kwargs.get('property_pk')
        property_obj = get_object_or_404(Property, pk=property_id)
        
        # Check permissions
        user = self.request.user
        if user.role not in ['admin', 'agent'] or (user.role == 'agent' and property_obj.agent != user):
            raise permissions.PermissionDenied("You don't have permission to add documents to this property")
        
        serializer.save(property_obj=property_obj)

    @action(detail=True, methods=['post'])
    def download(self, request, property_pk=None, pk=None):
        """Download document (with permission check)"""
        document = self.get_object()
        
        if not document.is_downloadable:
            return Response(
                {'error': 'Document is not downloadable'},
                status=status.HTTP_403_FORBIDDEN
            )
        
        if not document.is_public and request.user.role == 'user':
            return Response(
                {'error': 'Access denied to this document'},
                status=status.HTTP_403_FORBIDDEN
            )
        
        return Response({
            'download_url': document.document_url,
            'filename': document.document.name.split('/')[-1],
            'file_size': document.file_size,
            'document_type': document.document_type
        })


class PropertyVirtualTourViewSet(viewsets.ModelViewSet):
    """ViewSet for virtual tours"""
    serializer_class = PropertyVirtualTourSerializer
    permission_classes = [permissions.IsAuthenticated]
    
    def get_queryset(self):
        property_id = self.kwargs.get('property_pk')
        if property_id:
            return PropertyVirtualTour3D.objects.filter(property_obj_id=property_id, is_active=True)
        return PropertyVirtualTour3D.objects.none()
    
    def perform_create(self, serializer):
        property_id = self.kwargs.get('property_pk')
        property_obj = get_object_or_404(Property, pk=property_id)
        
        # Check permissions
        user = self.request.user
        if user.role not in ['admin', 'agent'] or (user.role == 'agent' and property_obj.agent != user):
            raise permissions.PermissionDenied("You don't have permission to add virtual tours")
        
        serializer.save(property_obj=property_obj)

    @action(detail=True, methods=['post'])
    def increment_views(self, request, property_pk=None, pk=None):
        """Increment tour view count"""
        tour = self.get_object()
        tour.increment_view_count()
        
        # Also update property view count
        tour.property_obj.increment_view_count()
        
        return Response({
            'message': 'View count updated',
            'view_count': tour.view_count
        })

    @action(detail=True, methods=['get'])
    def player_config(self, request, property_pk=None, pk=None):
        """Get configuration for tour player"""
        tour = self.get_object()
        config = tour.get_tour_config()
        
        # Add property context
        config.update({
            'property_id': tour.property_obj.id,
            'property_name': tour.property_obj.name,
            'tour_id': tour.id
        })
        
        return Response(config)


class EnhancedPropertyViewSet(viewsets.ReadOnlyModelViewSet):
    """Enhanced property viewset with all media"""
    serializer_class = EnhancedPropertySerializer
    permission_classes = [permissions.AllowAny]
    
    def get_queryset(self):
        return Property.objects.filter(status='active').select_related(
            'category', 'agent'
        ).prefetch_related(
            Prefetch('images_3d', queryset=PropertyImage3D.objects.order_by('order')),
            'videos_3d',
            Prefetch('models_3d', queryset=Property3DModel.objects.filter(is_active=True)),
            'documents_3d',
            Prefetch('virtual_tours_3d', queryset=PropertyVirtualTour3D.objects.filter(is_active=True))
        )

    @action(detail=True, methods=['get'])
    def media_gallery(self, request, pk=None):
        """Get complete media gallery for property"""
        property_obj = self.get_object()
        
        # Increment view count
        property_obj.increment_view_count()
        
        gallery_data = {
            'property': {
                'id': property_obj.id,
                'name': property_obj.name,
                'description': property_obj.description
            },
            'images_3d': PropertyImageSerializer(
                property_obj.images_3d.all(), 
                many=True, 
                context={'request': request}
            ).data,
            'videos_3d': PropertyVideoSerializer(
                property_obj.videos_3d.all(), 
                many=True, 
                context={'request': request}
            ).data,
            'models_3d': Property3DModelSerializer(
                property_obj.get_all_3d_models(), 
                many=True, 
                context={'request': request}
            ).data,
            'virtual_tour': PropertyVirtualTourSerializer(
                property_obj.get_virtual_tour(), 
                context={'request': request}
            ).data if property_obj.has_virtual_tour() else None,
            'media_summary': property_obj.get_media_summary()
        }
        
        return Response(gallery_data)

    @action(detail=True, methods=['get'])
    def viewer_3d(self, request, pk=None):
        """Get 3D viewer data for property"""
        property_obj = self.get_object()
        featured_model = property_obj.get_featured_3d_model()
        
        if not featured_model:
            return Response(
                {'error': 'No 3D model available for this property'},
                status=status.HTTP_404_NOT_FOUND
            )
        
        viewer_data = {
            'property': {
                'id': property_obj.id,
                'name': property_obj.name,
                'description': property_obj.description
            },
            'model': Property3DModelSerializer(featured_model, context={'request': request}).data,
            'all_models': Property3DModelSerializer(
                property_obj.get_all_3d_models(), 
                many=True, 
                context={'request': request}
            ).data,
            'viewer_config': featured_model.get_viewer_config()
        }
        
        return Response(viewer_data)

    @action(detail=True, methods=['get'])
    def virtual_tour_player(self, request, pk=None):
        """Get virtual tour player data"""
        property_obj = self.get_object()
        tour = property_obj.get_virtual_tour()
        
        if not tour:
            return Response(
                {'error': 'No virtual tour available for this property'},
                status=status.HTTP_404_NOT_FOUND
            )
        
        tour_data = {
            'property': {
                'id': property_obj.id,
                'name': property_obj.name,
                'description': property_obj.description
            },
            'tour': PropertyVirtualTourSerializer(tour, context={'request': request}).data,
            'player_config': tour.get_tour_config()
        }
        
        return Response(tour_data)
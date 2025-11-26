"""
Enhanced serializers for 3D models and media management
"""
from rest_framework import serializers
from django.conf import settings
from properties.models_3d import (
    PropertyImage3D, PropertyVideo3D, Property3DModel, 
    PropertyDocument3D, PropertyVirtualTour3D
)
from properties.models import Property


class PropertyImageSerializer(serializers.ModelSerializer):
    """Enhanced property image serializer with 3D support"""
    image_url = serializers.SerializerMethodField()
    thumbnail_url = serializers.SerializerMethodField()
    file_size_human = serializers.SerializerMethodField()

    class Meta:
        model = PropertyImage3D
        fields = [
            'id', 'image', 'image_url', 'thumbnail_url', 'title', 
            'description', 'alt_text', 'room_type', 'is_primary', 
            'is_featured', 'order', 'width', 'height', 'file_size', 
            'file_size_display', 'created_at'
        ]
        read_only_fields = ['id', 'image_url', 'thumbnail_url', 'width', 'height', 'file_size', 'file_size_display', 'created_at']

    def get_image_url(self, obj):
        if obj.image:
            request = self.context.get('request')
            if request:
                return request.build_absolute_uri(obj.image.url)
            return obj.image.url
        return None

    def get_thumbnail_url(self, obj):
        # For now, return the same URL. In production, implement thumbnail generation
        return self.get_image_url(obj)

    def get_file_size_display(self, obj):
        if obj.file_size:
            if obj.file_size > 1024 * 1024:  # MB
                return f"{obj.file_size / (1024 * 1024):.1f} MB"
            elif obj.file_size > 1024:  # KB
                return f"{obj.file_size / 1024:.1f} KB"
            else:
                return f"{obj.file_size} bytes"
        return None


class PropertyVideoSerializer(serializers.ModelSerializer):
    """Property video serializer"""
    video_url = serializers.SerializerMethodField()
    thumbnail_url = serializers.SerializerMethodField()
    duration_display = serializers.SerializerMethodField()
    file_size_display = serializers.SerializerMethodField()

    class Meta:
        model = PropertyVideo3D
        fields = [
            'id', 'video', 'video_url', 'thumbnail', 'thumbnail_url',
            'title', 'description', 'video_type', 'duration', 
            'duration_display', 'file_size', 'file_size_display',
            'is_featured', 'order', 'created_at'
        ]
        read_only_fields = ['id', 'video_url', 'thumbnail_url', 'duration', 'duration_display', 'file_size', 'file_size_display', 'created_at']

    def get_video_url(self, obj):
        if obj.video:
            request = self.context.get('request')
            if request:
                return request.build_absolute_uri(obj.video.url)
            return obj.video.url
        return None

    def get_thumbnail_url(self, obj):
        if obj.thumbnail:
            request = self.context.get('request')
            if request:
                return request.build_absolute_uri(obj.thumbnail.url)
            return obj.thumbnail.url
        return None

    def get_duration_display(self, obj):
        if obj.duration:
            minutes = obj.duration // 60
            seconds = obj.duration % 60
            return f"{minutes}:{seconds:02d}"
        return None

    def get_file_size_display(self, obj):
        if obj.file_size:
            if obj.file_size > 1024 * 1024 * 1024:  # GB
                return f"{obj.file_size / (1024 * 1024 * 1024):.1f} GB"
            elif obj.file_size > 1024 * 1024:  # MB
                return f"{obj.file_size / (1024 * 1024):.1f} MB"
            else:
                return f"{obj.file_size / 1024:.1f} KB"
        return None


class Property3DModelSerializer(serializers.ModelSerializer):
    """3D model serializer with viewer configuration"""
    model_url = serializers.SerializerMethodField()
    viewer_config = serializers.SerializerMethodField()
    file_size_display = serializers.SerializerMethodField()
    polygon_count_display = serializers.SerializerMethodField()

    class Meta:
        model = Property3DModel
        fields = [
            'id', 'model_file', 'model_url', 'title', 'description',
            'model_type', 'room_reference', 'file_format', 'file_size',
            'file_size_display', 'polygon_count', 'polygon_count_display',
            'vertex_count', 'camera_position', 'lighting_config',
            'scale_factor', 'has_animations', 'has_interactions',
            'interactive_hotspots', 'quality_level', 'is_optimized_mobile',
            'is_vr_compatible', 'is_ar_compatible', 'is_featured',
            'viewer_config', 'created_at'
        ]
        read_only_fields = [
            'id', 'model_url', 'file_format', 'file_size', 'file_size_display',
            'polygon_count', 'polygon_count_display', 'vertex_count',
            'viewer_config', 'created_at'
        ]

    def get_model_url(self, obj):
        if obj.model_file:
            request = self.context.get('request')
            if request:
                return request.build_absolute_uri(obj.model_file.url)
            return obj.model_file.url
        return None

    def get_viewer_config(self, obj):
        config = obj.get_viewer_config()
        # Update model URL with absolute URI
        if config['modelUrl']:
            request = self.context.get('request')
            if request:
                config['modelUrl'] = request.build_absolute_uri(obj.model_file.url)
        return config

    def get_file_size_display(self, obj):
        if obj.file_size:
            if obj.file_size > 1024 * 1024 * 1024:  # GB
                return f"{obj.file_size / (1024 * 1024 * 1024):.1f} GB"
            elif obj.file_size > 1024 * 1024:  # MB
                return f"{obj.file_size / (1024 * 1024):.1f} MB"
            else:
                return f"{obj.file_size / 1024:.1f} KB"
        return None

    def get_polygon_count_display(self, obj):
        if obj.polygon_count:
            if obj.polygon_count > 1000000:
                return f"{obj.polygon_count / 1000000:.1f}M polygons"
            elif obj.polygon_count > 1000:
                return f"{obj.polygon_count / 1000:.1f}K polygons"
            else:
                return f"{obj.polygon_count} polygons"
        return None


class PropertyDocumentSerializer(serializers.ModelSerializer):
    """Property document serializer"""
    document_url = serializers.SerializerMethodField()
    file_size_display = serializers.SerializerMethodField()
    can_preview = serializers.SerializerMethodField()

    class Meta:
        model = PropertyDocument3D
        fields = [
            'id', 'document', 'document_url', 'title', 'description',
            'document_type', 'file_size', 'file_size_display',
            'file_extension', 'is_public', 'is_downloadable',
            'can_preview', 'order', 'created_at'
        ]
        read_only_fields = [
            'id', 'document_url', 'file_size', 'file_size_display',
            'file_extension', 'can_preview', 'created_at'
        ]

    def get_document_url(self, obj):
        if obj.document and obj.is_public:
            request = self.context.get('request')
            if request:
                return request.build_absolute_uri(obj.document.url)
            return obj.document.url
        return None

    def get_file_size_display(self, obj):
        if obj.file_size:
            if obj.file_size > 1024 * 1024:  # MB
                return f"{obj.file_size / (1024 * 1024):.1f} MB"
            elif obj.file_size > 1024:  # KB
                return f"{obj.file_size / 1024:.1f} KB"
            else:
                return f"{obj.file_size} bytes"
        return None

    def get_can_preview(self, obj):
        """Check if document can be previewed in browser"""
        if obj.file_extension:
            previewable_formats = ['pdf', 'txt', 'jpg', 'jpeg', 'png', 'gif']
            return obj.file_extension.lower() in previewable_formats
        return False


class PropertyVirtualTourSerializer(serializers.ModelSerializer):
    """Virtual tour serializer"""
    tour_config = serializers.SerializerMethodField()
    custom_logo_url = serializers.SerializerMethodField()

    class Meta:
        model = PropertyVirtualTour3D
        fields = [
            'id', 'title', 'description', 'tour_type', 'tour_data',
            'starting_scene', 'auto_rotate', 'show_controls',
            'enable_gyroscope', 'enable_vr_mode', 'custom_logo',
            'custom_logo_url', 'brand_colors', 'view_count',
            'average_duration', 'tour_config', 'is_active',
            'is_featured', 'created_at'
        ]
        read_only_fields = [
            'id', 'view_count', 'average_duration', 'tour_config',
            'custom_logo_url', 'created_at'
        ]

    def get_tour_config(self, obj):
        config = obj.get_tour_config()
        # Update logo URL with absolute URI
        if config.get('customLogo'):
            request = self.context.get('request')
            if request:
                config['customLogo'] = request.build_absolute_uri(obj.custom_logo.url)
        return config

    def get_custom_logo_url(self, obj):
        if obj.custom_logo:
            request = self.context.get('request')
            if request:
                return request.build_absolute_uri(obj.custom_logo.url)
            return obj.custom_logo.url
        return None


class PropertyMediaSummarySerializer(serializers.Serializer):
    """Serializer for property media summary"""
    images_count = serializers.IntegerField()
    videos_count = serializers.IntegerField()
    models_3d_count = serializers.IntegerField()
    documents_count = serializers.IntegerField()
    virtual_tours_count = serializers.IntegerField()
    has_3d = serializers.BooleanField()
    has_virtual_tour = serializers.BooleanField()
    primary_image = serializers.URLField(allow_null=True)


class EnhancedPropertySerializer(serializers.ModelSerializer):
    """Enhanced property serializer with all media"""
    media_summary = serializers.SerializerMethodField()
    images_3d = PropertyImageSerializer(many=True, read_only=True)
    videos_3d = PropertyVideoSerializer(many=True, read_only=True)
    models_3d = Property3DModelSerializer(many=True, read_only=True)
    documents_3d = PropertyDocumentSerializer(many=True, read_only=True)
    virtual_tours_3d = PropertyVirtualTourSerializer(many=True, read_only=True)
    primary_image_url = serializers.SerializerMethodField()

    class Meta:
        model = Property
        fields = [
            'id', 'title', 'name', 'slug', 'description', 'location', 'address',
            'city', 'state', 'zip_code', 'country', 'latitude', 'longitude',
            'price', 'price_per_sqft', 'property_type', 'bedrooms', 
            'bathrooms', 'square_feet', 'lot_size', 'year_built',
            'features', 'amenities', 'status', 'is_available',
            'category', 'agent', 'view_count', 'inquiry_count',
            'media_summary', 'primary_image_url', 'images_3d', 'videos_3d',
            'models_3d', 'documents_3d', 'virtual_tours_3d',
            'created_at', 'updated_at'
        ]
        read_only_fields = [
            'id', 'slug', 'price_per_sqft', 'view_count', 'inquiry_count',
            'media_summary', 'primary_image_url', 'images_3d', 'videos_3d',
            'models_3d', 'documents_3d', 'virtual_tours_3d',
            'created_at', 'updated_at'
        ]

    def get_media_summary(self, obj):
        summary = obj.get_media_summary()
        # Convert primary_image to absolute URL
        if summary.get('primary_image'):
            request = self.context.get('request')
            if request:
                summary['primary_image'] = request.build_absolute_uri(summary['primary_image'])
        return summary

    def get_primary_image_url(self, obj):
        primary_url = obj.get_primary_image()
        if primary_url:
            request = self.context.get('request')
            if request:
                return request.build_absolute_uri(primary_url)
            return primary_url
        return None


class Property3DViewerConfigSerializer(serializers.Serializer):
    """Serializer for 3D viewer configuration"""
    model_id = serializers.IntegerField()
    model_url = serializers.URLField()
    title = serializers.CharField()
    description = serializers.CharField(allow_blank=True)
    model_type = serializers.CharField()
    file_format = serializers.CharField()
    quality_level = serializers.CharField()
    camera_position = serializers.JSONField()
    lighting_config = serializers.JSONField()
    scale_factor = serializers.DecimalField(max_digits=8, decimal_places=4)
    has_animations = serializers.BooleanField()
    has_interactions = serializers.BooleanField()
    interactive_hotspots = serializers.JSONField()
    is_vr_compatible = serializers.BooleanField()
    is_ar_compatible = serializers.BooleanField()
    is_mobile_optimized = serializers.BooleanField()
    file_size = serializers.IntegerField(allow_null=True)
    polygon_count = serializers.IntegerField(allow_null=True)
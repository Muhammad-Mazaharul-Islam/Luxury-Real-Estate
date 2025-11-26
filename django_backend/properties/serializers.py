from rest_framework import serializers
from .models import Property, PropertyImage, PropertyVideo, PropertyFavorite, PropertyInquiry
from .models_3d import Property3DModel, PropertyVirtualTour3D, PropertyImage3D, PropertyDocument3D

class Property3DModelSerializer(serializers.ModelSerializer):
    model_url = serializers.SerializerMethodField()
    
    class Meta:
        model = Property3DModel
        fields = '__all__'
    
    def get_model_url(self, obj):
        request = self.context.get('request')
        if obj.model_file and request:
            return request.build_absolute_uri(obj.model_file.url)
        return obj.model_file.url if obj.model_file else None

class PropertyVirtualTour3DSerializer(serializers.ModelSerializer):
    thumbnail_url = serializers.SerializerMethodField()
    
    class Meta:
        model = PropertyVirtualTour3D
        fields = '__all__'
    
    def get_thumbnail_url(self, obj):
        request = self.context.get('request')
        if obj.custom_logo and request:
            return request.build_absolute_uri(obj.custom_logo.url)
        return obj.custom_logo.url if obj.custom_logo else None

class PropertyImage3DSerializer(serializers.ModelSerializer):
    image_url = serializers.SerializerMethodField()
    thumbnail_url = serializers.SerializerMethodField()
    
    class Meta:
        model = PropertyImage3D
        fields = '__all__'
    
    def get_image_url(self, obj):
        request = self.context.get('request')
        if obj.image and request:
            return request.build_absolute_uri(obj.image.url)
        return obj.image.url if obj.image else None
    
    def get_thumbnail_url(self, obj):
        # For now, return the same as image_url, but this could be a thumbnail in production
        return self.get_image_url(obj)

class PropertyDocument3DSerializer(serializers.ModelSerializer):
    document_url = serializers.SerializerMethodField()
    
    class Meta:
        model = PropertyDocument3D
        fields = '__all__'
    
    def get_document_url(self, obj):
        request = self.context.get('request')
        if obj.document and request:
            return request.build_absolute_uri(obj.document.url)
        return obj.document.url if obj.document else None

class PropertySerializer(serializers.ModelSerializer):
    # Include 3D related data
    models_3d = Property3DModelSerializer(many=True, read_only=True)
    virtual_tours_3d = PropertyVirtualTour3DSerializer(many=True, read_only=True)
    images_3d = PropertyImage3DSerializer(many=True, read_only=True)
    documents_3d = PropertyDocument3DSerializer(many=True, read_only=True)
    
    # Media summary
    media_summary = serializers.SerializerMethodField()
    
    class Meta:
        model = Property
        fields = '__all__'
    
    def get_media_summary(self, obj):
        return {
            'images_count': obj.images.count() if hasattr(obj, 'images') else 0,
            'images_3d_count': obj.images_3d.count(),
            'videos_3d_count': 0,  # We don't have videos_3d model yet
            'models_3d_count': obj.models_3d.count(),
            'documents_3d_count': obj.documents_3d.count(),
            'virtual_tours_3d_count': obj.virtual_tours_3d.count(),
            'has_3d': obj.models_3d.exists() or obj.virtual_tours_3d.exists(),
            'has_virtual_tour': obj.virtual_tours_3d.exists(),
            'primary_image': None  # Could be enhanced to return actual primary image
        }

class PropertyImageSerializer(serializers.ModelSerializer):
    class Meta:
        model = PropertyImage
        fields = '__all__'

class PropertyVideoSerializer(serializers.ModelSerializer):
    class Meta:
        model = PropertyVideo
        fields = '__all__'

class PropertyFavoriteSerializer(serializers.ModelSerializer):
    class Meta:
        model = PropertyFavorite
        fields = '__all__'

class PropertyInquirySerializer(serializers.ModelSerializer):
    class Meta:
        model = PropertyInquiry
        fields = '__all__'
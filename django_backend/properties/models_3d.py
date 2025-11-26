"""
3D Models and Media management for properties
"""
import os
import uuid
from django.db import models
from django.conf import settings
from django.core.validators import FileExtensionValidator
from decimal import Decimal
from PIL import Image


def property_3d_upload_path(instance, filename):
    """Generate upload path for 3D models"""
    ext = filename.split('.')[-1]
    filename = f"{uuid.uuid4()}.{ext}"
    return os.path.join('properties', 'models_3d', str(instance.property.id), filename)


def property_image_upload_path(instance, filename):
    """Generate upload path for property images"""
    ext = filename.split('.')[-1]
    filename = f"{uuid.uuid4()}.{ext}"
    return os.path.join('properties', 'images', str(instance.property.id), filename)


def property_video_upload_path(instance, filename):
    """Generate upload path for property videos"""
    ext = filename.split('.')[-1]
    filename = f"{uuid.uuid4()}.{ext}"
    return os.path.join('properties', 'videos', str(instance.property.id), filename)


def property_document_upload_path(instance, filename):
    """Generate upload path for property documents"""
    ext = filename.split('.')[-1]
    filename = f"{uuid.uuid4()}.{ext}"
    return os.path.join('properties', 'documents', str(instance.property.id), filename)


class PropertyImage3D(models.Model):
    """Enhanced property image model with 3D support and metadata"""
    property_obj = models.ForeignKey('Property', on_delete=models.CASCADE, related_name='images_3d')
    image = models.ImageField(
        upload_to=property_image_upload_path,
        validators=[FileExtensionValidator(['jpg', 'jpeg', 'png', 'webp'])]
    )
    title = models.CharField(max_length=200, blank=True)
    description = models.TextField(blank=True)
    alt_text = models.CharField(max_length=200, blank=True)
    is_primary = models.BooleanField(default=False)
    is_featured = models.BooleanField(default=False)
    room_type = models.CharField(
        max_length=50,
        choices=[
            ('exterior', 'Exterior'),
            ('living_room', 'Living Room'),
            ('kitchen', 'Kitchen'),
            ('bedroom', 'Bedroom'),
            ('bathroom', 'Bathroom'),
            ('dining_room', 'Dining Room'),
            ('office', 'Office'),
            ('garage', 'Garage'),
            ('garden', 'Garden'),
            ('pool', 'Pool'),
            ('other', 'Other')
        ],
        default='other'
    )
    order = models.PositiveIntegerField(default=0)
    width = models.PositiveIntegerField(null=True, blank=True)
    height = models.PositiveIntegerField(null=True, blank=True)
    file_size = models.PositiveIntegerField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['order', 'created_at']
        indexes = [
            models.Index(fields=['property_obj', 'is_primary']),
            models.Index(fields=['property_obj', 'is_featured']),
            models.Index(fields=['room_type']),
        ]

    def __str__(self):
        return f"{self.property_obj.name} - {self.title or 'Image'}"

    def save(self, *args, **kwargs):
        """Override save to process image metadata"""
        if self.image and not self.width:
            try:
                with Image.open(self.image) as img:
                    self.width, self.height = img.size
            except Exception:
                pass
        
        # Ensure only one primary image per property
        if self.is_primary:
            PropertyImage3D.objects.filter(
                property_obj=self.property_obj, 
                is_primary=True
            ).exclude(id=self.id).update(is_primary=False)
        
        super().save(*args, **kwargs)

    @property
    def image_url(self):
        """Get image URL"""
        if self.image:
            return self.image.url
        return None

    def get_thumbnail_url(self, size='medium'):
        """Get thumbnail URL (placeholder for future implementation)"""
        # In production, implement thumbnail generation
        return self.image_url


class PropertyVideo3D(models.Model):
    """Property video model for virtual tours and presentations"""
    property_obj = models.ForeignKey('Property', on_delete=models.CASCADE, related_name='videos_3d')
    video = models.FileField(
        upload_to=property_video_upload_path,
        validators=[FileExtensionValidator(['mp4', 'webm', 'mov', 'avi'])]
    )
    thumbnail = models.ImageField(
        upload_to=property_image_upload_path,
        blank=True,
        null=True
    )
    title = models.CharField(max_length=200)
    description = models.TextField(blank=True)
    video_type = models.CharField(
        max_length=50,
        choices=[
            ('tour', 'Virtual Tour'),
            ('walkthrough', 'Walkthrough'),
            ('drone', 'Drone Video'),
            ('presentation', 'Presentation'),
            ('testimonial', 'Testimonial'),
            ('other', 'Other')
        ],
        default='tour'
    )
    duration = models.PositiveIntegerField(null=True, blank=True, help_text="Duration in seconds")
    file_size = models.PositiveIntegerField(null=True, blank=True)
    is_featured = models.BooleanField(default=False)
    order = models.PositiveIntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['order', 'created_at']
        indexes = [
            models.Index(fields=['property_obj', 'video_type']),
            models.Index(fields=['is_featured']),
        ]

    def __str__(self):
        return f"{self.property_obj.name} - {self.title}"

    @property
    def video_url(self):
        """Get video URL"""
        if self.video:
            return self.video.url
        return None

    @property
    def thumbnail_url(self):
        """Get thumbnail URL"""
        if self.thumbnail:
            return self.thumbnail.url
        return None


class Property3DModel(models.Model):
    """3D model storage for immersive property viewing"""
    property_obj = models.ForeignKey('Property', on_delete=models.CASCADE, related_name='models_3d')
    model_file = models.FileField(
        upload_to=property_3d_upload_path,
        validators=[FileExtensionValidator(['glb', 'gltf', 'obj', 'fbx', 'dae', 'ply'])]
    )
    texture_files = models.JSONField(default=list, blank=True)  # List of texture file paths
    title = models.CharField(max_length=200)
    description = models.TextField(blank=True)
    model_type = models.CharField(
        max_length=50,
        choices=[
            ('exterior', 'Exterior Model'),
            ('interior', 'Interior Model'),
            ('floor_plan', 'Floor Plan 3D'),
            ('room', 'Individual Room'),
            ('full_property', 'Complete Property'),
            ('furniture', 'Furniture Setup'),
            ('landscape', 'Landscape'),
            ('architectural', 'Architectural Model')
        ],
        default='full_property'
    )
    room_reference = models.CharField(max_length=100, blank=True, help_text="Reference to specific room")
    
    # 3D Model metadata
    file_format = models.CharField(max_length=10, blank=True)  # glb, gltf, obj, etc.
    file_size = models.PositiveIntegerField(null=True, blank=True)
    polygon_count = models.PositiveIntegerField(null=True, blank=True)
    vertex_count = models.PositiveIntegerField(null=True, blank=True)
    
    # Viewing configuration
    camera_position = models.JSONField(
        default=dict,
        blank=True,
        help_text="Default camera position {x, y, z, rotationX, rotationY, rotationZ}"
    )
    lighting_config = models.JSONField(
        default=dict,
        blank=True,
        help_text="Lighting configuration for optimal viewing"
    )
    scale_factor = models.DecimalField(
        max_digits=8, 
        decimal_places=4, 
        default=Decimal('1.0000'),
        help_text="Scale factor for proper sizing"
    )
    
    # Interactive features
    has_animations = models.BooleanField(default=False)
    has_interactions = models.BooleanField(default=False)
    interactive_hotspots = models.JSONField(
        default=list,
        blank=True,
        help_text="Interactive hotspots with descriptions"
    )
    
    # Quality and optimization
    quality_level = models.CharField(
        max_length=20,
        choices=[
            ('low', 'Low Quality - Fast Loading'),
            ('medium', 'Medium Quality'),
            ('high', 'High Quality'),
            ('ultra', 'Ultra Quality - Slow Loading')
        ],
        default='medium'
    )
    is_optimized_mobile = models.BooleanField(default=True)
    is_vr_compatible = models.BooleanField(default=False)
    is_ar_compatible = models.BooleanField(default=False)
    
    # Status and ordering
    is_active = models.BooleanField(default=True)
    is_featured = models.BooleanField(default=False)
    order = models.PositiveIntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['order', 'created_at']
        indexes = [
            models.Index(fields=['property_obj', 'model_type']),
            models.Index(fields=['property_obj', 'is_active']),
            models.Index(fields=['is_featured']),
            models.Index(fields=['quality_level']),
        ]

    def __str__(self):
        return f"{self.property_obj.name} - {self.title} ({self.model_type})"

    def save(self, *args, **kwargs):
        """Override save to process model metadata"""
        if self.model_file and not self.file_format:
            self.file_format = self.model_file.name.split('.')[-1].lower()
        
        super().save(*args, **kwargs)

    @property
    def model_url(self):
        """Get 3D model file URL"""
        if self.model_file:
            return self.model_file.url
        return None

    def get_viewer_config(self):
        """Get configuration for 3D viewer"""
        return {
            'modelUrl': self.model_url,
            'title': self.title,
            'description': self.description,
            'cameraPosition': self.camera_position,
            'lightingConfig': self.lighting_config,
            'scaleFactor': float(self.scale_factor),
            'hasAnimations': self.has_animations,
            'hasInteractions': self.has_interactions,
            'hotspots': self.interactive_hotspots,
            'qualityLevel': self.quality_level,
            'isMobileOptimized': self.is_optimized_mobile,
            'isVRCompatible': self.is_vr_compatible,
            'isARCompatible': self.is_ar_compatible,
            'fileFormat': self.file_format,
            'fileSize': self.file_size,
            'polygonCount': self.polygon_count
        }


class PropertyDocument3D(models.Model):
    """Property documents and attachments"""
    property_obj = models.ForeignKey('Property', on_delete=models.CASCADE, related_name='documents_3d')
    document = models.FileField(
        upload_to=property_document_upload_path,
        validators=[FileExtensionValidator(['pdf', 'doc', 'docx', 'xls', 'xlsx', 'txt'])]
    )
    title = models.CharField(max_length=200)
    description = models.TextField(blank=True)
    document_type = models.CharField(
        max_length=50,
        choices=[
            ('deed', 'Property Deed'),
            ('survey', 'Survey Report'),
            ('inspection', 'Inspection Report'),
            ('appraisal', 'Appraisal'),
            ('floor_plan', 'Floor Plan'),
            ('hoa', 'HOA Documents'),
            ('tax', 'Tax Information'),
            ('disclosure', 'Disclosure Statement'),
            ('contract', 'Contract'),
            ('other', 'Other')
        ],
        default='other'
    )
    file_size = models.PositiveIntegerField(null=True, blank=True)
    is_public = models.BooleanField(default=False, help_text="Can be viewed by all users")
    is_downloadable = models.BooleanField(default=True)
    order = models.PositiveIntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['order', 'created_at']
        indexes = [
            models.Index(fields=['property_obj', 'document_type']),
            models.Index(fields=['is_public']),
        ]

    def __str__(self):
        return f"{self.property_obj.name} - {self.title}"

    @property
    def document_url(self):
        """Get document URL"""
        if self.document:
            return self.document.url
        return None

    @property
    def file_extension(self):
        """Get file extension"""
        if self.document:
            return self.document.name.split('.')[-1].lower()
        return None


class PropertyVirtualTour3D(models.Model):
    """Virtual tour configurations and 360° views"""
    property_obj = models.ForeignKey('Property', on_delete=models.CASCADE, related_name='virtual_tours_3d')
    title = models.CharField(max_length=200)
    description = models.TextField(blank=True)
    tour_type = models.CharField(
        max_length=50,
        choices=[
            ('360_images', '360° Images'),
            ('3d_model', '3D Model Walkthrough'),
            ('video_tour', 'Video Tour'),
            ('mixed', 'Mixed Media Tour'),
            ('interactive', 'Interactive Tour')
        ],
        default='360_images'
    )
    
    # Tour configuration
    tour_data = models.JSONField(
        default=dict,
        help_text="Complete tour configuration including scenes, hotspots, navigation"
    )
    starting_scene = models.CharField(max_length=100, blank=True)
    auto_rotate = models.BooleanField(default=True)
    show_controls = models.BooleanField(default=True)
    enable_gyroscope = models.BooleanField(default=True)
    enable_vr_mode = models.BooleanField(default=False)
    
    # Branding and customization
    custom_logo = models.ImageField(upload_to='tours/logos/', blank=True, null=True)
    brand_colors = models.JSONField(default=dict, blank=True)
    custom_css = models.TextField(blank=True)
    
    # Analytics and tracking
    view_count = models.PositiveIntegerField(default=0)
    average_duration = models.PositiveIntegerField(default=0, help_text="Average viewing duration in seconds")
    
    # Status
    is_active = models.BooleanField(default=True)
    is_featured = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-is_featured', 'created_at']
        indexes = [
            models.Index(fields=['property_obj', 'is_active']),
            models.Index(fields=['tour_type']),
        ]

    def __str__(self):
        return f"{self.property_obj.name} - {self.title}"

    def increment_view_count(self):
        """Increment tour view count"""
        self.view_count += 1
        self.save(update_fields=['view_count'])

    def get_tour_config(self):
        """Get complete tour configuration"""
        return {
            'id': self.id,
            'title': self.title,
            'description': self.description,
            'type': self.tour_type,
            'data': self.tour_data,
            'startingScene': self.starting_scene,
            'autoRotate': self.auto_rotate,
            'showControls': self.show_controls,
            'enableGyroscope': self.enable_gyroscope,
            'enableVR': self.enable_vr_mode,
            'customLogo': self.custom_logo.url if self.custom_logo else None,
            'brandColors': self.brand_colors,
            'customCSS': self.custom_css,
            'viewCount': self.view_count,
            'isActive': self.is_active
        }
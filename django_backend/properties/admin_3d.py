"""
Django admin configuration for 3D models and media management
"""
from django.contrib import admin
from django.utils.html import format_html
from django.urls import reverse
from django.utils.safestring import mark_safe
from .models_3d import (
    PropertyImage3D, PropertyVideo3D, Property3DModel,
    PropertyDocument3D, PropertyVirtualTour3D
)
class PropertyImageInline(admin.TabularInline):
    """Inline admin for property images"""
    model = PropertyImage3D
    extra = 3
    fields = ['image', 'title', 'room_type', 'is_primary', 'is_featured', 'order']
    readonly_fields = ['width', 'height', 'file_size']


class PropertyVideoInline(admin.TabularInline):
    """Inline admin for property videos"""
    model = PropertyVideo
    extra = 1
    fields = ['video', 'thumbnail', 'title', 'video_type', 'is_featured', 'order']
    readonly_fields = ['duration', 'file_size']


class Property3DModelInline(admin.TabularInline):
    """Inline admin for 3D models"""
    model = Property3DModel
    extra = 1
    fields = ['model_file', 'title', 'model_type', 'quality_level', 'is_featured', 'is_active']
    readonly_fields = ['file_format', 'file_size', 'polygon_count']


class PropertyDocumentInline(admin.TabularInline):
    """Inline admin for property documents"""
    model = PropertyDocument
    extra = 1
    fields = ['document', 'title', 'document_type', 'is_public', 'is_downloadable']
    readonly_fields = ['file_size', 'file_extension']


@admin.register(PropertyImage3D)
class PropertyImageAdmin(admin.ModelAdmin):
    """Admin interface for property images"""
    list_display = ['property', 'title', 'room_type', 'is_primary', 'is_featured', 'order', 'image_preview']
    list_filter = ['room_type', 'is_primary', 'is_featured', 'created_at']
    search_fields = ['property__name', 'title', 'alt_text']
    list_editable = ['is_primary', 'is_featured', 'order']
    readonly_fields = ['width', 'height', 'file_size', 'image_preview']
    
    fieldsets = (
        (None, {
            'fields': ('property', 'image', 'image_preview')
        }),
        ('Image Details', {
            'fields': ('title', 'description', 'alt_text', 'room_type')
        }),
        ('Display Options', {
            'fields': ('is_primary', 'is_featured', 'order')
        }),
        ('Metadata', {
            'fields': ('width', 'height', 'file_size'),
            'classes': ['collapse']
        })
    )
    
    def image_preview(self, obj):
        if obj.image:
            return format_html(
                '<img src="{}" style="max-width: 200px; max-height: 200px;" />',
                obj.image.url
            )
        return "No Image"
    image_preview.short_description = "Preview"


@admin.register(PropertyVideo)
class PropertyVideoAdmin(admin.ModelAdmin):
    """Admin interface for property videos"""
    list_display = ['property', 'title', 'video_type', 'duration', 'is_featured', 'order']
    list_filter = ['video_type', 'is_featured', 'created_at']
    search_fields = ['property__name', 'title', 'description']
    list_editable = ['is_featured', 'order']
    readonly_fields = ['duration', 'file_size', 'video_preview']
    
    fieldsets = (
        (None, {
            'fields': ('property', 'video', 'video_preview')
        }),
        ('Video Details', {
            'fields': ('title', 'description', 'video_type', 'thumbnail')
        }),
        ('Display Options', {
            'fields': ('is_featured', 'order')
        }),
        ('Metadata', {
            'fields': ('duration', 'file_size'),
            'classes': ['collapse']
        })
    )
    
    def video_preview(self, obj):
        if obj.thumbnail:
            return format_html(
                '<img src="{}" style="max-width: 200px; max-height: 150px;" />',
                obj.thumbnail.url
            )
        return "No Thumbnail"
    video_preview.short_description = "Thumbnail"


@admin.register(Property3DModel)
class Property3DModelAdmin(admin.ModelAdmin):
    """Admin interface for 3D models"""
    list_display = [
        'property', 'title', 'model_type', 'quality_level', 
        'file_format', 'polygon_count', 'is_featured', 'is_active'
    ]
    list_filter = [
        'model_type', 'quality_level', 'file_format', 
        'is_featured', 'is_active', 'is_vr_compatible', 'is_ar_compatible'
    ]
    search_fields = ['property__name', 'title', 'description']
    list_editable = ['is_featured', 'is_active']
    readonly_fields = [
        'file_format', 'file_size', 'polygon_count', 'vertex_count', 'model_preview'
    ]
    
    fieldsets = (
        (None, {
            'fields': ('property', 'model_file', 'model_preview')
        }),
        ('Model Details', {
            'fields': ('title', 'description', 'model_type', 'room_reference')
        }),
        ('Quality & Optimization', {
            'fields': ('quality_level', 'is_optimized_mobile', 'scale_factor')
        }),
        ('Features', {
            'fields': (
                'has_animations', 'has_interactions', 'is_vr_compatible', 
                'is_ar_compatible', 'interactive_hotspots'
            )
        }),
        ('Viewing Configuration', {
            'fields': ('camera_position', 'lighting_config'),
            'classes': ['collapse']
        }),
        ('Display Options', {
            'fields': ('is_featured', 'is_active', 'order')
        }),
        ('Technical Metadata', {
            'fields': ('file_format', 'file_size', 'polygon_count', 'vertex_count'),
            'classes': ['collapse']
        })
    )
    
    def model_preview(self, obj):
        if obj.model_file:
            return format_html(
                '<div>'
                '<p><strong>File:</strong> {}</p>'
                '<p><strong>Format:</strong> {}</p>'
                '<p><strong>Size:</strong> {} bytes</p>'
                '<a href="{}" target="_blank">View File</a>'
                '</div>',
                obj.model_file.name,
                obj.file_format or 'Unknown',
                obj.file_size or 'Unknown',
                obj.model_file.url
            )
        return "No Model File"
    model_preview.short_description = "Model Info"


@admin.register(PropertyDocument)
class PropertyDocumentAdmin(admin.ModelAdmin):
    """Admin interface for property documents"""
    list_display = [
        'property', 'title', 'document_type', 'is_public', 
        'is_downloadable', 'file_size_display', 'created_at'
    ]
    list_filter = ['document_type', 'is_public', 'is_downloadable', 'created_at']
    search_fields = ['property__name', 'title', 'description']
    list_editable = ['is_public', 'is_downloadable']
    readonly_fields = ['file_size', 'file_extension', 'document_preview']
    
    fieldsets = (
        (None, {
            'fields': ('property', 'document', 'document_preview')
        }),
        ('Document Details', {
            'fields': ('title', 'description', 'document_type')
        }),
        ('Access Control', {
            'fields': ('is_public', 'is_downloadable')
        }),
        ('Display Options', {
            'fields': ('order',)
        }),
        ('Metadata', {
            'fields': ('file_size', 'file_extension'),
            'classes': ['collapse']
        })
    )
    
    def file_size_display(self, obj):
        if obj.file_size:
            if obj.file_size > 1024 * 1024:  # MB
                return f"{obj.file_size / (1024 * 1024):.1f} MB"
            elif obj.file_size > 1024:  # KB
                return f"{obj.file_size / 1024:.1f} KB"
            else:
                return f"{obj.file_size} bytes"
        return "Unknown"
    file_size_display.short_description = "File Size"
    
    def document_preview(self, obj):
        if obj.document:
            return format_html(
                '<div>'
                '<p><strong>File:</strong> {}</p>'
                '<p><strong>Extension:</strong> {}</p>'
                '<p><strong>Size:</strong> {}</p>'
                '<a href="{}" target="_blank">Download</a>'
                '</div>',
                obj.document.name,
                obj.file_extension or 'Unknown',
                self.file_size_display(obj),
                obj.document.url
            )
        return "No Document"
    document_preview.short_description = "Document Info"


@admin.register(PropertyVirtualTour)
class PropertyVirtualTourAdmin(admin.ModelAdmin):
    """Admin interface for virtual tours"""
    list_display = [
        'property', 'title', 'tour_type', 'view_count', 
        'is_active', 'is_featured', 'created_at'
    ]
    list_filter = ['tour_type', 'is_active', 'is_featured', 'enable_vr_mode']
    search_fields = ['property__name', 'title', 'description']
    list_editable = ['is_active', 'is_featured']
    readonly_fields = ['view_count', 'average_duration', 'tour_preview']
    
    fieldsets = (
        (None, {
            'fields': ('property', 'title', 'description', 'tour_type')
        }),
        ('Tour Configuration', {
            'fields': (
                'tour_data', 'starting_scene', 'auto_rotate', 
                'show_controls', 'enable_gyroscope', 'enable_vr_mode'
            )
        }),
        ('Branding', {
            'fields': ('custom_logo', 'brand_colors', 'custom_css'),
            'classes': ['collapse']
        }),
        ('Display Options', {
            'fields': ('is_active', 'is_featured')
        }),
        ('Analytics', {
            'fields': ('view_count', 'average_duration'),
            'classes': ['collapse']
        }),
        ('Preview', {
            'fields': ('tour_preview',),
            'classes': ['collapse']
        })
    )
    
    def tour_preview(self, obj):
        if obj.custom_logo:
            logo_preview = format_html(
                '<img src="{}" style="max-width: 100px; max-height: 50px;" />',
                obj.custom_logo.url
            )
        else:
            logo_preview = "No custom logo"
            
        return format_html(
            '<div>'
            '<p><strong>Tour Type:</strong> {}</p>'
            '<p><strong>Custom Logo:</strong> {}</p>'
            '<p><strong>VR Enabled:</strong> {}</p>'
            '<p><strong>Views:</strong> {}</p>'
            '</div>',
            obj.get_tour_type_display(),
            logo_preview,
            "Yes" if obj.enable_vr_mode else "No",
            obj.view_count
        )
    tour_preview.short_description = "Tour Preview"


# Add inlines to existing PropertyAdmin if it exists
try:
    from .admin import PropertyAdmin
    # Add the new inlines to existing PropertyAdmin
    PropertyAdmin.inlines = getattr(PropertyAdmin, 'inlines', []) + [
        PropertyImageInline,
        PropertyVideoInline, 
        Property3DModelInline,
        PropertyDocumentInline
    ]
except ImportError:
    pass  # PropertyAdmin doesn't exist yet
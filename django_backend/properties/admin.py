from django.contrib import admin
from django.utils.html import format_html
from .models import PropertyCategory, Property, PropertyImage, PropertyVideo, PropertyFavorite, PropertyInquiry

@admin.register(PropertyCategory)
class PropertyCategoryAdmin(admin.ModelAdmin):
    list_display = ['name', 'parent', 'is_active', 'created_at']
    list_filter = ['is_active', 'parent', 'created_at']
    search_fields = ['name', 'description']
    prepopulated_fields = {'slug': ('name',)}
    ordering = ['name']

class PropertyImageInline(admin.TabularInline):
    model = PropertyImage
    extra = 1
    readonly_fields = ['width', 'height', 'file_size']

class PropertyVideoInline(admin.TabularInline):
    model = PropertyVideo
    extra = 0

@admin.register(Property)
class PropertyAdmin(admin.ModelAdmin):
    list_display = ['name', 'property_type', 'price', 'bedrooms', 'bathrooms', 'city', 'state', 'status', 'agent', 'created_at']
    list_filter = ['property_type', 'status', 'city', 'state', 'created_at']
    search_fields = ['name', 'description', 'address', 'city', 'state']
    raw_id_fields = ['agent', 'category']
    readonly_fields = ['slug', 'view_count', 'inquiry_count', 'price_per_sqft', 'created_at', 'updated_at']
    prepopulated_fields = {'slug': ('name',)}
    inlines = [PropertyImageInline, PropertyVideoInline]
    
    fieldsets = (
        ('Basic Information', {
            'fields': ('title', 'description', 'property_type', 'status')
        }),
        ('Pricing', {
            'fields': ('price', 'currency', 'price_per_sqft')
        }),
        ('Property Details', {
            'fields': ('bedrooms', 'bathrooms', 'square_feet', 'lot_size', 'year_built', 'floors')
        }),
        ('Location', {
            'fields': ('address', 'city', 'state', 'zip_code', 'country', 'latitude', 'longitude')
        }),
        ('Features & Amenities', {
            'fields': ('features', 'amenities')
        }),
        ('Agent & Listing', {
            'fields': ('agent', 'listing_date')
        }),
        ('SEO', {
            'fields': ('slug', 'meta_title', 'meta_description'),
            'classes': ('collapse',)
        }),
        ('Analytics', {
            'fields': ('view_count', 'inquiry_count'),
            'classes': ('collapse',)
        }),
        ('Timestamps', {
            'fields': ('created_at', 'updated_at'),
            'classes': ('collapse',)
        }),
    )
    
    def save_model(self, request, obj, form, change):
        super().save_model(request, obj, form, change)

@admin.register(PropertyImage)
class PropertyImageAdmin(admin.ModelAdmin):
    list_display = ['property', 'title', 'order', 'is_primary', 'created_at']
    list_filter = ['is_primary', 'created_at']
    search_fields = ['property__title', 'title']
    raw_id_fields = ['property']

@admin.register(PropertyVideo)
class PropertyVideoAdmin(admin.ModelAdmin):
    list_display = ['property', 'title', 'video_type', 'duration', 'order']
    list_filter = ['video_type']
    search_fields = ['property__title', 'title']
    raw_id_fields = ['property']

@admin.register(PropertyFavorite)
class PropertyFavoriteAdmin(admin.ModelAdmin):
    list_display = ['user', 'property', 'created_at']
    list_filter = ['created_at']
    search_fields = ['user__username', 'property__title']
    raw_id_fields = ['user', 'property']

@admin.register(PropertyInquiry)
class PropertyInquiryAdmin(admin.ModelAdmin):
    list_display = ['property', 'name', 'email', 'inquiry_type', 'is_responded', 'created_at']
    list_filter = ['inquiry_type', 'is_responded', 'created_at']
    search_fields = ['name', 'email', 'property__title']
    raw_id_fields = ['property', 'user']
    readonly_fields = ['created_at']

from django.db import models
from django.contrib.auth import get_user_model
from django.core.validators import MinValueValidator, MaxValueValidator
from django.utils.text import slugify
from decimal import Decimal
import uuid

User = get_user_model()

# This will be imported after Property model is defined
# from .models_3d import PropertyImage as Enhanced3DImage, PropertyVideo, Property3DModel, PropertyDocument, PropertyVirtualTour


class PropertyCategory(models.Model):
    """Hierarchical category system for properties"""
    
    name = models.CharField(max_length=100)
    slug = models.SlugField(max_length=100, unique=True)
    description = models.TextField(blank=True)
    parent = models.ForeignKey('self', on_delete=models.CASCADE, null=True, blank=True, related_name='children')
    is_active = models.BooleanField(default=True)
    
    # Metadata
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        db_table = 'property_categories'
        verbose_name = 'Property Category'
        verbose_name_plural = 'Property Categories'
        ordering = ['name']
    
    def __str__(self):
        if self.parent:
            return f"{self.parent.name} > {self.name}"
        return self.name
    
    def save(self, *args, **kwargs):
        if not self.slug:
            self.slug = slugify(self.name)
        super().save(*args, **kwargs)

class Property(models.Model):
    """Main property model for luxury real estate listings"""
    
    STATUS_CHOICES = [
        ('active', 'Active'),
        ('inactive', 'Inactive'),
        ('pending', 'Pending'),
        ('sold', 'Sold'),
        ('off_market', 'Off Market'),
    ]
    
    PROPERTY_TYPES = [
        ('house', 'House'),
        ('apartment', 'Apartment'),
        ('condo', 'Condominium'),
        ('townhouse', 'Townhouse'),
        ('villa', 'Villa'),
        ('penthouse', 'Penthouse'),
        ('mansion', 'Mansion'),
        ('estate', 'Estate'),
        ('commercial', 'Commercial'),
    ]
    
    # Primary key and required fields per functional requirements
    id = models.AutoField(primary_key=True)  # Changed to AutoField as per requirements
    name = models.CharField(max_length=255)  # Required 'name' field
    slug = models.SlugField(max_length=255, unique=True, blank=True)  # Required unique slug
    description = models.TextField()
    location = models.CharField(max_length=500)  # Required 'location' field
    price = models.DecimalField(max_digits=15, decimal_places=2, validators=[MinValueValidator(Decimal('0'))])
    bedrooms = models.PositiveIntegerField(validators=[MinValueValidator(0), MaxValueValidator(50)])
    bathrooms = models.DecimalField(max_digits=3, decimal_places=1, validators=[MinValueValidator(Decimal('0'))])
    amenities = models.JSONField(default=list, blank=True, help_text="List of property amenities")
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='active')
    
    # Category relationship (hierarchical)
    category = models.ForeignKey(PropertyCategory, on_delete=models.SET_NULL, null=True, blank=True, related_name='properties')
    
    # Additional fields
    property_type = models.CharField(max_length=20, choices=PROPERTY_TYPES)
    currency = models.CharField(max_length=3, default='BDT')  # Bangladeshi Taka ৳
    price_per_sqft = models.DecimalField(max_digits=10, decimal_places=2, null=True, blank=True)
    
    # Property Details
    square_feet = models.PositiveIntegerField(validators=[MinValueValidator(1)])
    lot_size = models.PositiveIntegerField(null=True, blank=True, help_text="Lot size in square feet")
    year_built = models.PositiveIntegerField(null=True, blank=True)
    floors = models.PositiveIntegerField(default=1)
    
    # Location details
    address = models.CharField(max_length=255)
    city = models.CharField(max_length=100)
    state = models.CharField(max_length=100, help_text="Division in Bangladesh")
    zip_code = models.CharField(max_length=20)
    country = models.CharField(max_length=100, default='Bangladesh')
    latitude = models.DecimalField(max_digits=9, decimal_places=6, null=True, blank=True)
    longitude = models.DecimalField(max_digits=9, decimal_places=6, null=True, blank=True)
    
    # Features and Amenities
    features = models.JSONField(default=list, blank=True, help_text="List of property features")
    
    # Agent and Listing Information
    agent = models.ForeignKey(User, on_delete=models.CASCADE, related_name='properties', limit_choices_to={'role': 'agent'})
    listing_date = models.DateTimeField(auto_now_add=True)
    
    # SEO and Marketing
    meta_title = models.CharField(max_length=60, blank=True)
    meta_description = models.CharField(max_length=160, blank=True)
    
    # Analytics
    view_count = models.PositiveIntegerField(default=0)
    inquiry_count = models.PositiveIntegerField(default=0)
    
    # Availability management
    is_available = models.BooleanField(default=True)
    available_from = models.DateField(null=True, blank=True)
    available_until = models.DateField(null=True, blank=True)
    
    # Timestamps (required per functional requirements)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        db_table = 'properties'
        verbose_name = 'Property'
        verbose_name_plural = 'Properties'
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['status']),
            models.Index(fields=['property_type']),
            models.Index(fields=['city', 'state']),
            models.Index(fields=['price']),
            models.Index(fields=['bedrooms', 'bathrooms']),
            models.Index(fields=['agent']),
            models.Index(fields=['created_at']),
            models.Index(fields=['slug']),
            models.Index(fields=['is_available']),
        ]
    
    def __str__(self):
        return f"{self.name} - {self.city}, {self.state}"
    
    def save(self, *args, **kwargs):
        # Auto-generate slug from name if not provided
        if not self.slug:
            self.slug = slugify(self.name)
        
        # Calculate price per sqft
        if self.square_feet and self.price:
            self.price_per_sqft = self.price / self.square_feet
            
        # Set location field from address components
        if not self.location and self.address:
            self.location = f"{self.address}, {self.city}, {self.state} {self.zip_code}"
            
        super().save(*args, **kwargs)
    
    def is_available_for_booking(self):
        """Check if property is available for booking"""
        return self.status == 'active' and self.is_available
    
    def get_full_location(self):
        """Get formatted full location string"""
        return f"{self.address}, {self.city}, {self.state} {self.zip_code}, {self.country}"
    
    def increment_view_count(self):
        """Increment property view count"""
        self.view_count += 1
        self.save(update_fields=['view_count'])
    
    def increment_inquiry_count(self):
        """Increment property inquiry count"""
        self.inquiry_count += 1
        self.save(update_fields=['inquiry_count'])
    
    def get_primary_image(self):
        """Get primary image for the property"""
        primary_image = self.images.filter(is_primary=True).first()
        return primary_image.image.url if primary_image and primary_image.image else None
    
    def get_primary_3d_image(self):
        """Get primary 3D image for the property"""
        if hasattr(self, 'images_3d'):
            primary_image = self.images_3d.filter(is_primary=True).first()
            return primary_image.image.url if primary_image and primary_image.image else None
        return None
    
    def get_featured_images(self, limit=5):
        """Get featured images"""
        return self.images.filter(is_featured=True) if hasattr(self.images.model, 'is_featured') else self.images.all()[:limit]
    
    def get_all_images(self):
        """Get all images ordered"""
        return self.images.all()
    
    def has_3d_models(self):
        """Check if property has 3D models"""
        return hasattr(self, 'models_3d') and self.models_3d.filter(is_active=True).exists()
    
    def get_featured_3d_model(self):
        """Get the featured 3D model"""
        if hasattr(self, 'models_3d'):
            return self.models_3d.filter(is_featured=True, is_active=True).first()
        return None
    
    def get_all_3d_models(self):
        """Get all active 3D models"""
        if hasattr(self, 'models_3d'):
            return self.models_3d.filter(is_active=True)
        return []
    
    def has_virtual_tour(self):
        """Check if property has virtual tour"""
        return hasattr(self, 'virtual_tours_3d') and self.virtual_tours_3d.filter(is_active=True).exists()
    
    def get_virtual_tour(self):
        """Get active virtual tour"""
        if hasattr(self, 'virtual_tours_3d'):
            return self.virtual_tours_3d.filter(is_active=True).first()
        return None
    
    def get_videos(self):
        """Get all property videos"""
        if hasattr(self, 'videos_3d'):
            return self.videos_3d.all()
        return []
    
    def get_documents(self, public_only=False):
        """Get property documents"""
        if hasattr(self, 'documents_3d'):
            queryset = self.documents_3d.all()
            if public_only:
                queryset = queryset.filter(is_public=True)
            return queryset
        return []
    
    def get_media_summary(self):
        """Get summary of all media assets"""
        return {
            'images_count': self.images.count(),
            'images_3d_count': getattr(self, 'images_3d', []).count() if hasattr(self, 'images_3d') else 0,
            'videos_3d_count': getattr(self, 'videos_3d', []).count() if hasattr(self, 'videos_3d') else 0,
            'models_3d_count': self.models_3d.filter(is_active=True).count() if hasattr(self, 'models_3d') else 0,
            'documents_3d_count': getattr(self, 'documents_3d', []).count() if hasattr(self, 'documents_3d') else 0,
            'virtual_tours_3d_count': self.virtual_tours_3d.filter(is_active=True).count() if hasattr(self, 'virtual_tours_3d') else 0,
            'has_3d': self.has_3d_models(),
            'has_virtual_tour': self.has_virtual_tour(),
            'primary_image': self.get_primary_image()
        }


class PropertyImage(models.Model):
    """Property images with order and metadata"""
    
    property = models.ForeignKey(Property, on_delete=models.CASCADE, related_name='images')
    image = models.ImageField(upload_to='properties/images/')
    title = models.CharField(max_length=255, blank=True)
    alt_text = models.CharField(max_length=255, blank=True)
    order = models.PositiveIntegerField(default=0)
    is_primary = models.BooleanField(default=False)
    
    # Image metadata
    width = models.PositiveIntegerField(null=True, blank=True)
    height = models.PositiveIntegerField(null=True, blank=True)
    file_size = models.PositiveIntegerField(null=True, blank=True)
    
    created_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        db_table = 'property_images'
        ordering = ['order', 'created_at']
        indexes = [
            models.Index(fields=['property', 'order']),
            models.Index(fields=['is_primary']),
        ]
    
    def __str__(self):
        return f"Image {self.order} for {self.property.title}"


class PropertyVideo(models.Model):
    """Property videos and virtual tours"""
    
    VIDEO_TYPES = [
        ('tour', 'Virtual Tour'),
        ('drone', 'Drone Footage'),
        ('walkthrough', 'Walkthrough'),
        ('neighborhood', 'Neighborhood'),
    ]
    
    property = models.ForeignKey(Property, on_delete=models.CASCADE, related_name='videos')
    title = models.CharField(max_length=255)
    video_type = models.CharField(max_length=20, choices=VIDEO_TYPES)
    video_url = models.URLField()
    thumbnail = models.ImageField(upload_to='properties/video_thumbnails/', blank=True)
    duration = models.PositiveIntegerField(null=True, blank=True, help_text="Duration in seconds")
    order = models.PositiveIntegerField(default=0)
    
    created_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        db_table = 'property_videos'
        ordering = ['order', 'created_at']
    
    def __str__(self):
        return f"{self.title} - {self.property.title}"


class PropertyFavorite(models.Model):
    """User's favorite properties"""
    
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='favorites')
    property = models.ForeignKey(Property, on_delete=models.CASCADE, related_name='favorited_by')
    created_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        db_table = 'property_favorites'
        unique_together = ['user', 'property']
        indexes = [
            models.Index(fields=['user']),
            models.Index(fields=['created_at']),
        ]
    
    def __str__(self):
        return f"{self.user.username} - {self.property.title}"


class PropertyInquiry(models.Model):
    """Property inquiry from potential buyers"""
    
    INQUIRY_TYPES = [
        ('general', 'General Information'),
        ('showing', 'Request Showing'),
        ('offer', 'Make Offer'),
        ('financing', 'Financing Questions'),
    ]
    
    property = models.ForeignKey(Property, on_delete=models.CASCADE, related_name='inquiries')
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='inquiries', null=True, blank=True)
    
    # Contact information (for non-registered users)
    name = models.CharField(max_length=255)
    email = models.EmailField()
    phone = models.CharField(max_length=17, blank=True)
    
    # Inquiry details
    inquiry_type = models.CharField(max_length=20, choices=INQUIRY_TYPES, default='general')
    message = models.TextField()
    preferred_contact_time = models.CharField(max_length=100, blank=True)
    
    # Status tracking
    is_responded = models.BooleanField(default=False)
    response_date = models.DateTimeField(null=True, blank=True)
    
    created_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        db_table = 'property_inquiries'
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['property']),
            models.Index(fields=['is_responded']),
            models.Index(fields=['created_at']),
        ]
    
    def __str__(self):
        return f"Inquiry from {self.name} for {self.property.title}"


# Import 3D models after Property model is defined to avoid circular imports
try:
    from .models_3d import PropertyImage3D, PropertyVideo3D, Property3DModel, PropertyDocument3D, PropertyVirtualTour3D
    # These models will extend the Property model with related_name relationships
except ImportError:
    pass  # 3D models not yet migrated

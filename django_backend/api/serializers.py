"""
Django REST Framework serializers for the luxury real estate platform
"""
from rest_framework import serializers
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer
from django.contrib.auth import authenticate
from django.contrib.auth.password_validation import validate_password
from django.core import exceptions
from decimal import Decimal
import re

from users.models import User, UserActivity
from properties.models import Property  # , Category
from bookings.models import Booking
from payments.models import Payment


class UserSerializer(serializers.ModelSerializer):
    """User serializer with comprehensive profile data"""
    full_name = serializers.SerializerMethodField()
    profile_complete = serializers.SerializerMethodField()
    total_bookings = serializers.SerializerMethodField()
    total_spent = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = [
            'id', 'email', 'first_name', 'last_name', 'full_name',
            'phone_number', 'role', 'is_verified', 'verification_code',
            'profile_complete', 'total_bookings', 'total_spent',
            'last_login', 'date_joined', 'is_active'
        ]
        read_only_fields = [
            'id', 'is_verified', 'verification_code', 'last_login',
            'date_joined', 'full_name', 'profile_complete',
            'total_bookings', 'total_spent'
        ]
        extra_kwargs = {
            'email': {'required': True},
        }

    def get_full_name(self, obj):
        """Get user's full name"""
        return f"{obj.first_name} {obj.last_name}".strip()

    def get_profile_complete(self, obj):
        """Check if user profile is complete"""
        return obj.is_profile_complete()

    def get_total_bookings(self, obj):
        """Get total number of bookings"""
        return obj.bookings.count() if hasattr(obj, 'bookings') else 0

    def get_total_spent(self, obj):
        """Get total amount spent on bookings"""
        if hasattr(obj, 'bookings'):
            return sum(
                payment.amount for booking in obj.bookings.all()
                for payment in booking.payments.filter(status='paid')
            )
        return Decimal('0.00')

    def validate_email(self, value):
        """Validate email format and uniqueness"""
        if self.instance:
            # For updates, exclude current user from uniqueness check
            if User.objects.exclude(pk=self.instance.pk).filter(email__iexact=value).exists():
                raise serializers.ValidationError("Email is already in use.")
        else:
            # For new users
            if User.objects.filter(email__iexact=value).exists():
                raise serializers.ValidationError("Email is already in use.")
        return value.lower()

    def validate_phone_number(self, value):
        """Validate phone number format"""
        if value:
            # Remove all non-digit characters
            cleaned = re.sub(r'[^\d+]', '', value)
            if not re.match(r'^\+?[\d]{10,15}$', cleaned):
                raise serializers.ValidationError(
                    "Phone number must be 10-15 digits, optionally starting with +"
                )
        return value


class UserRegistrationSerializer(serializers.ModelSerializer):
    """User registration serializer with password validation"""
    password = serializers.CharField(write_only=True, validators=[validate_password])
    password_confirm = serializers.CharField(write_only=True)
    terms_accepted = serializers.BooleanField(write_only=True)

    class Meta:
        model = User
        fields = [
            'email', 'first_name', 'last_name', 'phone_number',
            'password', 'password_confirm', 'role', 'terms_accepted'
        ]
        extra_kwargs = {
            'email': {'required': True},
            'first_name': {'required': True},
            'last_name': {'required': True},
        }

    def validate(self, attrs):
        """Validate password confirmation and terms acceptance"""
        if attrs['password'] != attrs['password_confirm']:
            raise serializers.ValidationError("Passwords don't match.")
        
        if not attrs.get('terms_accepted', False):
            raise serializers.ValidationError("You must accept the terms and conditions.")
        
        # Remove password_confirm and terms_accepted before saving
        attrs.pop('password_confirm')
        attrs.pop('terms_accepted')
        
        return attrs

    def validate_email(self, value):
        """Validate email uniqueness"""
        if User.objects.filter(email__iexact=value).exists():
            raise serializers.ValidationError("Email is already registered.")
        return value.lower()

    def validate_role(self, value):
        """Validate user role"""
        allowed_roles = ['user', 'agent']  # Admin can only be created by existing admin
        if value not in allowed_roles:
            raise serializers.ValidationError(f"Role must be one of: {', '.join(allowed_roles)}")
        return value

    def create(self, validated_data):
        """Create new user with hashed password"""
        password = validated_data.pop('password')
        user = User.objects.create_user(password=password, **validated_data)
        return user


class CustomTokenObtainPairSerializer(TokenObtainPairSerializer):
    """Custom JWT token serializer with enhanced authentication"""
    
    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        self.fields['email'] = serializers.EmailField()
        self.fields['password'] = serializers.CharField()
        # Remove username field if it exists
        if 'username' in self.fields:
            del self.fields['username']

    def validate(self, attrs):
        """Custom validation using email instead of username"""
        email = attrs.get('email')
        password = attrs.get('password')

        if email and password:
            # Try to authenticate with email
            user = authenticate(
                request=self.context.get('request'),
                email=email,
                password=password
            )

            if not user:
                raise serializers.ValidationError('Invalid email or password.')

            if not user.is_active:
                raise serializers.ValidationError('User account is disabled.')

            # Store user for token generation
            self.user = user
            
            # Generate tokens
            refresh = self.get_token(user)
            
            return {
                'refresh': str(refresh),
                'access': str(refresh.access_token),
            }
        else:
            raise serializers.ValidationError('Must include email and password.')

    @classmethod
    def get_token(cls, user):
        """Get refresh token for user"""
        token = super().get_token(user)
        
        # Add custom claims
        token['email'] = user.email
        token['role'] = user.role
        token['is_verified'] = user.is_verified
        
        return token


class CategorySerializer(serializers.ModelSerializer):
    """Category serializer with tree structure support"""
    children = serializers.SerializerMethodField()
    property_count = serializers.SerializerMethodField()
    full_path = serializers.SerializerMethodField()

    class Meta:
        model = Category
        fields = [
            'id', 'name', 'slug', 'description', 'parent',
            'children', 'property_count', 'full_path',
            'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'slug', 'children', 'property_count', 'full_path']

    def get_children(self, obj):
        """Get child categories"""
        if hasattr(obj, '_children'):
            return CategorySerializer(obj._children, many=True).data
        children = obj.children.all()
        return CategorySerializer(children, many=True).data

    def get_property_count(self, obj):
        """Get number of properties in this category"""
        return obj.properties.filter(status='active').count()

    def get_full_path(self, obj):
        """Get full category path"""
        return obj.get_full_path()

    def validate_parent(self, value):
        """Prevent circular relationships"""
        if value and self.instance:
            if value == self.instance:
                raise serializers.ValidationError("Category cannot be its own parent.")
            
            # Check for circular dependency
            current = value
            while current.parent:
                if current.parent == self.instance:
                    raise serializers.ValidationError("Circular dependency detected.")
                current = current.parent
        
        return value


class PropertySerializer(serializers.ModelSerializer):
    """Property serializer for list views"""
    category_name = serializers.CharField(source='category.name', read_only=True)
    category_path = serializers.CharField(source='category.get_full_path', read_only=True)
    agent_name = serializers.CharField(source='agent.get_full_name', read_only=True)
    agent_email = serializers.CharField(source='agent.email', read_only=True)
    formatted_price = serializers.SerializerMethodField()
    availability_status = serializers.SerializerMethodField()

    class Meta:
        model = Property
        fields = [
            'id', 'name', 'slug', 'description', 'location',
            'price', 'formatted_price', 'property_type',
            'bedrooms', 'bathrooms', 'square_footage', 'amenities',
            'status', 'is_available', 'availability_status',
            'category', 'category_name', 'category_path',
            'agent', 'agent_name', 'agent_email',
            'inquiry_count', 'created_at', 'updated_at'
        ]
        read_only_fields = [
            'id', 'slug', 'agent', 'inquiry_count',
            'category_name', 'category_path', 'agent_name', 'agent_email',
            'formatted_price', 'availability_status', 'created_at', 'updated_at'
        ]

    def get_formatted_price(self, obj):
        """Get formatted price with currency"""
        return f"${obj.price:,.2f}"

    def get_availability_status(self, obj):
        """Get human-readable availability status"""
        if not obj.is_available:
            return "Not Available"
        elif obj.status != 'active':
            return f"Status: {obj.status.title()}"
        else:
            return "Available"

    def validate_price(self, value):
        """Validate price is positive"""
        if value <= 0:
            raise serializers.ValidationError("Price must be positive.")
        if value > 100000000:  # 100 million max
            raise serializers.ValidationError("Price exceeds maximum allowed value.")
        return value

    def validate_bedrooms(self, value):
        """Validate bedroom count"""
        if value < 0:
            raise serializers.ValidationError("Bedrooms cannot be negative.")
        if value > 20:
            raise serializers.ValidationError("Bedrooms cannot exceed 20.")
        return value

    def validate_bathrooms(self, value):
        """Validate bathroom count"""
        if value < 0:
            raise serializers.ValidationError("Bathrooms cannot be negative.")
        if value > 20:
            raise serializers.ValidationError("Bathrooms cannot exceed 20.")
        return value

    def validate_square_footage(self, value):
        """Validate square footage"""
        if value is not None:
            if value <= 0:
                raise serializers.ValidationError("Square footage must be positive.")
            if value > 1000000:  # 1 million sq ft max
                raise serializers.ValidationError("Square footage exceeds maximum.")
        return value


class PropertyDetailSerializer(PropertySerializer):
    """Detailed property serializer for single property views"""
    similar_properties = serializers.SerializerMethodField()
    recent_bookings_count = serializers.SerializerMethodField()
    average_rating = serializers.SerializerMethodField()
    booking_availability = serializers.SerializerMethodField()

    class Meta(PropertySerializer.Meta):
        fields = PropertySerializer.Meta.fields + [
            'similar_properties', 'recent_bookings_count',
            'average_rating', 'booking_availability'
        ]

    def get_similar_properties(self, obj):
        """Get similar properties (simplified)"""
        similar = Property.objects.filter(
            category=obj.category,
            status='active',
            is_available=True
        ).exclude(id=obj.id)[:5]
        
        return PropertySerializer(similar, many=True).data

    def get_recent_bookings_count(self, obj):
        """Get count of recent bookings (last 30 days)"""
        from django.utils import timezone
        from datetime import timedelta
        
        thirty_days_ago = timezone.now() - timedelta(days=30)
        return obj.bookings.filter(created_at__gte=thirty_days_ago).count()

    def get_average_rating(self, obj):
        """Get average rating (placeholder for future rating system)"""
        # This would be implemented when rating system is added
        return None

    def get_booking_availability(self, obj):
        """Get basic availability info"""
        return {
            'is_available': obj.is_available,
            'status': obj.status,
            'min_booking_hours': 1,
            'max_booking_hours': 8,
            'business_hours': '9:00 AM - 6:00 PM'
        }


class BookingSerializer(serializers.ModelSerializer):
    """Booking serializer"""
    user_name = serializers.CharField(source='user_id.get_full_name', read_only=True)
    user_email = serializers.CharField(source='user_id.email', read_only=True)
    property_name = serializers.CharField(source='property_id.name', read_only=True)
    property_location = serializers.CharField(source='property_id.location', read_only=True)
    formatted_total = serializers.SerializerMethodField()
    formatted_subtotal = serializers.SerializerMethodField()
    status_display = serializers.SerializerMethodField()
    can_cancel = serializers.SerializerMethodField()
    payment_status = serializers.SerializerMethodField()

    class Meta:
        model = Booking
        fields = [
            'id', 'booking_number', 'user_id', 'user_name', 'user_email',
            'property_id', 'property_name', 'property_location',
            'scheduled_date', 'duration_hours', 'party_size',
            'total_amount', 'formatted_total', 'subtotal', 'formatted_subtotal',
            'status', 'status_display', 'can_cancel', 'payment_status',
            'notes', 'created_at', 'updated_at'
        ]
        read_only_fields = [
            'id', 'booking_number', 'user_name', 'user_email',
            'property_name', 'property_location', 'formatted_total',
            'formatted_subtotal', 'status_display', 'can_cancel',
            'payment_status', 'created_at', 'updated_at'
        ]

    def get_formatted_total(self, obj):
        """Get formatted total amount"""
        return f"${obj.total_amount:,.2f}"

    def get_formatted_subtotal(self, obj):
        """Get formatted subtotal amount"""
        return f"${obj.subtotal:,.2f}" if obj.subtotal else f"${obj.total_amount:,.2f}"

    def get_status_display(self, obj):
        """Get human-readable status"""
        status_map = {
            'pending': 'Pending Payment',
            'paid': 'Confirmed',
            'canceled': 'Cancelled'
        }
        return status_map.get(obj.status, obj.status.title())

    def get_can_cancel(self, obj):
        """Check if booking can be cancelled"""
        return obj.can_cancel()

    def get_payment_status(self, obj):
        """Get payment status"""
        latest_payment = obj.payments.order_by('-created_at').first()
        if latest_payment:
            return latest_payment.status
        return 'no_payment'


class BookingCreateSerializer(serializers.ModelSerializer):
    """Serializer for creating bookings"""
    
    class Meta:
        model = Booking
        fields = [
            'property_id', 'scheduled_date', 'duration_hours',
            'party_size', 'notes'
        ]

    def validate_scheduled_date(self, value):
        """Validate scheduled date"""
        from django.utils import timezone
        from datetime import timedelta

        now = timezone.now()
        
        # Must be at least 2 hours in the future
        min_time = now + timedelta(hours=2)
        if value < min_time:
            raise serializers.ValidationError(
                "Booking must be scheduled at least 2 hours in advance."
            )
        
        # Cannot be more than 90 days in advance
        max_time = now + timedelta(days=90)
        if value > max_time:
            raise serializers.ValidationError(
                "Booking cannot be more than 90 days in advance."
            )
        
        return value

    def validate_duration_hours(self, value):
        """Validate duration"""
        if value < 1:
            raise serializers.ValidationError("Duration must be at least 1 hour.")
        if value > 8:
            raise serializers.ValidationError("Duration cannot exceed 8 hours.")
        return value

    def validate_party_size(self, value):
        """Validate party size"""
        if value < 1:
            raise serializers.ValidationError("Party size must be at least 1.")
        if value > 50:
            raise serializers.ValidationError("Party size cannot exceed 50.")
        return value

    def validate(self, attrs):
        """Validate booking availability"""
        property_obj = attrs['property_id']
        scheduled_date = attrs['scheduled_date']
        duration_hours = attrs['duration_hours']

        # Check if property is available
        if not property_obj.is_available or property_obj.status != 'active':
            raise serializers.ValidationError("Property is not available for booking.")

        # Check availability using algorithm
        from bookings.algorithms import AvailabilityChecker
        availability = AvailabilityChecker.check_property_availability(
            property_obj.id,
            scheduled_date,
            duration_hours
        )

        if not availability['available']:
            raise serializers.ValidationError(
                f"Time slot not available: {availability.get('reason', 'Unknown reason')}"
            )

        return attrs


class PaymentSerializer(serializers.ModelSerializer):
    """Payment serializer"""
    booking_number = serializers.CharField(source='booking_id.booking_number', read_only=True)
    user_name = serializers.CharField(source='booking_id.user_id.get_full_name', read_only=True)
    property_name = serializers.CharField(source='booking_id.property_id.name', read_only=True)
    formatted_amount = serializers.SerializerMethodField()
    status_display = serializers.SerializerMethodField()
    provider_display = serializers.SerializerMethodField()

    class Meta:
        model = Payment
        fields = [
            'id', 'booking_id', 'booking_number', 'user_name', 'property_name',
            'provider', 'provider_display', 'transaction_id',
            'amount', 'formatted_amount', 'status', 'status_display',
            'raw_response', 'created_at', 'updated_at'
        ]
        read_only_fields = [
            'id', 'booking_number', 'user_name', 'property_name',
            'provider_display', 'formatted_amount', 'status_display',
            'created_at', 'updated_at'
        ]

    def get_formatted_amount(self, obj):
        """Get formatted amount with currency"""
        currency = 'BDT' if obj.provider == 'bkash' else 'USD'
        symbol = '৳' if currency == 'BDT' else '$'
        return f"{symbol}{obj.amount:,.2f}"

    def get_status_display(self, obj):
        """Get human-readable status"""
        status_map = {
            'pending': 'Processing',
            'paid': 'Completed',
            'failed': 'Failed',
            'refunded': 'Refunded'
        }
        return status_map.get(obj.status, obj.status.title())

    def get_provider_display(self, obj):
        """Get formatted provider name"""
        provider_map = {
            'stripe': 'Stripe',
            'bkash': 'bKash'
        }
        return provider_map.get(obj.provider, obj.provider.title())


class UserActivitySerializer(serializers.ModelSerializer):
    """User activity serializer for admin dashboard"""
    user_name = serializers.CharField(source='user.get_full_name', read_only=True)
    user_email = serializers.CharField(source='user.email', read_only=True)
    action_display = serializers.SerializerMethodField()

    class Meta:
        model = UserActivity
        fields = [
            'id', 'user', 'user_name', 'user_email',
            'action', 'action_display', 'description',
            'ip_address', 'metadata', 'created_at'
        ]
        read_only_fields = ['id', 'user_name', 'user_email', 'action_display', 'created_at']

    def get_action_display(self, obj):
        """Get human-readable action"""
        action_map = {
            'login': 'User Login',
            'logout': 'User Logout',
            'register': 'User Registration',
            'profile_update': 'Profile Update',
            'booking_create': 'Booking Created',
            'booking_cancel': 'Booking Cancelled',
            'payment_process': 'Payment Processed',
            'property_view': 'Property Viewed',
            'search': 'Property Search'
        }
        return action_map.get(obj.action, obj.action.replace('_', ' ').title())


# Utility serializers for API responses
class ErrorSerializer(serializers.Serializer):
    """Standard error response serializer"""
    error = serializers.CharField()
    details = serializers.CharField(required=False)
    field_errors = serializers.DictField(required=False)
    timestamp = serializers.DateTimeField()


class SuccessSerializer(serializers.Serializer):
    """Standard success response serializer"""
    message = serializers.CharField()
    data = serializers.DictField(required=False)
    timestamp = serializers.DateTimeField()


class PaginationSerializer(serializers.Serializer):
    """Pagination metadata serializer"""
    count = serializers.IntegerField()
    total_pages = serializers.IntegerField()
    current_page = serializers.IntegerField()
    page_size = serializers.IntegerField()
    next = serializers.URLField(allow_null=True)
    previous = serializers.URLField(allow_null=True)
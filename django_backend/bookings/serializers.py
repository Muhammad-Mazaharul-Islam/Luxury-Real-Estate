from rest_framework import serializers
from .models import Booking, BookingAvailability, BookingReminder, BookingPayment

class BookingSerializer(serializers.ModelSerializer):
    # Accept property_id as input but map to the model's property_id field
    property_id = serializers.IntegerField(write_only=True, required=False)
    
    # Include nested data in response
    property_name = serializers.CharField(source='property_id.name', read_only=True)
    property_location = serializers.CharField(source='property_id.location', read_only=True)
    user_name = serializers.SerializerMethodField(read_only=True)
    user_email = serializers.EmailField(source='user_id.email', read_only=True)
    user_phone = serializers.CharField(source='user_id.phone_number', read_only=True)
    
    class Meta:
        model = Booking
        fields = ['id', 'property_id', 'scheduled_date', 'party_size', 'special_requests',
                  'contact_name', 'contact_email', 'contact_phone', 'total_amount', 
                  'duration', 'status', 'booking_number', 'created_at',
                  'property_name', 'property_location', 'user_name', 'user_email', 'user_phone']
        read_only_fields = ('id', 'booking_number', 'status', 'created_at', 'updated_at',
                           'property_name', 'property_location', 'user_name', 'user_email', 'user_phone')
    
    def get_user_name(self, obj):
        """Get user's full name"""
        if obj.user_id:
            return f"{obj.user_id.first_name} {obj.user_id.last_name}".strip() or obj.user_id.username
        return None
    
    def create(self, validated_data):
        # Extract property_id before creating
        property_id = validated_data.pop('property_id', None)
        
        # Get the property object
        from properties.models import Property
        if property_id:
            try:
                property_obj = Property.objects.get(id=property_id)
            except Property.DoesNotExist:
                raise serializers.ValidationError({'property_id': 'Property not found'})
        else:
            raise serializers.ValidationError({'property_id': 'Property ID is required'})
        
        # Set the user and property
        validated_data['user_id'] = self.context['request'].user
        validated_data['property_id'] = property_obj
        validated_data['status'] = 'pending'
        
        return super().create(validated_data)

class BookingAvailabilitySerializer(serializers.ModelSerializer):
    class Meta:
        model = BookingAvailability
        fields = '__all__'

class BookingReminderSerializer(serializers.ModelSerializer):
    class Meta:
        model = BookingReminder
        fields = '__all__'

class BookingPaymentSerializer(serializers.ModelSerializer):
    class Meta:
        model = BookingPayment
        fields = '__all__'
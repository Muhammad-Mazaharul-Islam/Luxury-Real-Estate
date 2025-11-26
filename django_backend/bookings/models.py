from django.db import models
from django.contrib.auth import get_user_model
from django.utils import timezone
from django.core.validators import MinValueValidator, MaxValueValidator
import uuid
from datetime import timedelta

User = get_user_model()

class Booking(models.Model):
    """Property booking/inquiry model per functional requirements"""
    
    STATUS_CHOICES = [
        ('pending', 'Pending'),
        ('paid', 'Paid'),
        ('canceled', 'Canceled'),  # Changed to match functional requirements
    ]
    
    # Required fields per functional requirements
    id = models.AutoField(primary_key=True)  # id (PK)
    user_id = models.ForeignKey(User, on_delete=models.CASCADE, related_name='bookings')  # user_id (FK → Users.id)
    property_id = models.ForeignKey('properties.Property', on_delete=models.CASCADE, related_name='bookings')  # property_id (FK)
    total_amount = models.DecimalField(max_digits=12, decimal_places=2, validators=[MinValueValidator(0)])  # total_amount
    status = models.CharField(max_length=15, choices=STATUS_CHOICES, default='pending')  # status (pending, paid, canceled)
    
    # Additional booking details
    booking_number = models.CharField(max_length=20, unique=True, editable=False)
    
    # Contact Information
    contact_name = models.CharField(max_length=255)
    contact_email = models.EmailField()
    contact_phone = models.CharField(max_length=17, blank=True)
    
    # Booking specifics
    scheduled_date = models.DateTimeField(null=True, blank=True)
    duration = models.PositiveIntegerField(default=60, help_text="Duration in minutes")
    party_size = models.PositiveIntegerField(default=1, validators=[MinValueValidator(1)])
    special_requests = models.TextField(blank=True)
    notes = models.TextField(blank=True)
    
    # Confirmation details
    confirmation_code = models.CharField(max_length=10, unique=True, editable=False)
    confirmation_sent_at = models.DateTimeField(null=True, blank=True)
    
    # Feedback
    client_feedback = models.TextField(blank=True)
    client_rating = models.PositiveIntegerField(null=True, blank=True, validators=[MinValueValidator(1), MaxValueValidator(5)])
    
    # Required timestamps per functional requirements
    created_at = models.DateTimeField(auto_now_add=True)  # timestamps
    updated_at = models.DateTimeField(auto_now=True)  # timestamps
    completed_at = models.DateTimeField(null=True, blank=True)
    cancelled_at = models.DateTimeField(null=True, blank=True)
    cancellation_reason = models.TextField(blank=True)
    
    class Meta:
        db_table = 'bookings'
        verbose_name = 'Booking'
        verbose_name_plural = 'Bookings'
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['status']),
            models.Index(fields=['user_id']),
            models.Index(fields=['property_id']),
            models.Index(fields=['booking_number']),
            models.Index(fields=['confirmation_code']),
            models.Index(fields=['created_at']),
        ]
    
    def __str__(self):
        return f"Booking {self.booking_number} - {self.property_id.name}"
    
    def save(self, *args, **kwargs):
        if not self.booking_number:
            from django.utils import timezone
            timestamp = timezone.now().strftime('%Y%m%d%H%M')
            import random
            self.booking_number = f"BK{timestamp}{random.randint(1000, 9999)}"
        
        if not self.confirmation_code:
            import random
            import string
            self.confirmation_code = ''.join(random.choices(string.ascii_uppercase + string.digits, k=8))
        
        super().save(*args, **kwargs)
    
    def calculate_total_amount(self):
        """Calculate total booking amount (can be overridden by business logic)"""
        # Base implementation - can be enhanced with pricing rules
        base_amount = 100  # Base service fee
        return base_amount
    
    def calculate_subtotal(self):
        """Calculate booking subtotal before taxes/fees"""
        return self.total_amount * 0.9  # 90% of total (10% service fee)
    
    def update_status(self, new_status, reason=""):
        """Update booking status with proper tracking"""
        old_status = self.status
        self.status = new_status
        
        if new_status == 'canceled':
            self.cancelled_at = timezone.now()
            self.cancellation_reason = reason
        elif new_status == 'paid':
            self.completed_at = timezone.now()
        
        self.save()
        
        # Log status change
        from users.models import UserActivity
        UserActivity.objects.create(
            user=self.user_id,
            action='update_booking',
            description=f"Booking {self.booking_number} status changed from {old_status} to {new_status}",
            ip_address='127.0.0.1',  # This should be passed from request
            metadata={'booking_id': self.id, 'old_status': old_status, 'new_status': new_status}
        )
    
    def can_cancel(self):
        """Check if booking can be cancelled"""
        from django.utils import timezone
        if self.scheduled_date:
            return self.scheduled_date > timezone.now() + timedelta(hours=24)
        return self.status == 'pending'
    
    def get_user(self):
        """Get associated user (OOP method)"""
        return self.user_id
    
    def get_property(self):
        """Get associated property (OOP method)"""
        return self.property_id


class BookingAvailability(models.Model):
    """Agent availability for bookings"""
    
    AVAILABILITY_TYPES = [
        ('available', 'Available'),
        ('busy', 'Busy'),
        ('blocked', 'Blocked'),
    ]
    
    agent = models.ForeignKey(User, on_delete=models.CASCADE, related_name='availability_slots', limit_choices_to={'role': 'agent'})
    date = models.DateField()
    start_time = models.TimeField()
    end_time = models.TimeField()
    status = models.CharField(max_length=10, choices=AVAILABILITY_TYPES, default='available')
    notes = models.TextField(blank=True)
    
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        db_table = 'booking_availability'
        unique_together = ['agent', 'date', 'start_time']
        ordering = ['date', 'start_time']
        indexes = [
            models.Index(fields=['agent', 'date']),
            models.Index(fields=['status']),
        ]
    
    def __str__(self):
        return f"{self.agent.get_full_name()} - {self.date} {self.start_time}-{self.end_time}"


class BookingReminder(models.Model):
    """Booking reminders and notifications"""
    
    REMINDER_TYPES = [
        ('confirmation', 'Booking Confirmation'),
        ('reminder_24h', '24 Hour Reminder'),
        ('reminder_2h', '2 Hour Reminder'),
        ('follow_up', 'Follow Up'),
    ]
    
    booking = models.ForeignKey(Booking, on_delete=models.CASCADE, related_name='reminders')
    reminder_type = models.CharField(max_length=15, choices=REMINDER_TYPES)
    scheduled_at = models.DateTimeField()
    sent_at = models.DateTimeField(null=True, blank=True)
    email_sent = models.BooleanField(default=False)
    sms_sent = models.BooleanField(default=False)
    
    # Message content
    subject = models.CharField(max_length=255)
    message = models.TextField()
    
    created_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        db_table = 'booking_reminders'
        ordering = ['scheduled_at']
        indexes = [
            models.Index(fields=['booking']),
            models.Index(fields=['scheduled_at']),
            models.Index(fields=['sent_at']),
        ]
    
    def __str__(self):
        return f"{self.get_reminder_type_display()} for {self.booking.booking_number}"


class BookingPayment(models.Model):
    """Payments associated with bookings (deposits, fees, etc.)"""
    
    PAYMENT_TYPES = [
        ('deposit', 'Security Deposit'),
        ('service_fee', 'Service Fee'),
        ('consultation_fee', 'Consultation Fee'),
        ('inspection_fee', 'Inspection Fee'),
    ]
    
    STATUS_CHOICES = [
        ('pending', 'Pending'),
        ('processing', 'Processing'),
        ('completed', 'Completed'),
        ('failed', 'Failed'),
        ('refunded', 'Refunded'),
    ]
    
    booking = models.ForeignKey(Booking, on_delete=models.CASCADE, related_name='booking_payments')  # Changed related_name
    payment_type = models.CharField(max_length=20, choices=PAYMENT_TYPES, default='deposit')
    amount = models.DecimalField(max_digits=10, decimal_places=2)
    currency = models.CharField(max_length=3, default='BDT')  # Bangladeshi Taka ৳
    status = models.CharField(max_length=15, choices=STATUS_CHOICES, default='pending')
    
    # Payment processor details
    stripe_payment_intent_id = models.CharField(max_length=255, blank=True)
    transaction_id = models.CharField(max_length=255, blank=True)
    
    # Refund information
    refund_amount = models.DecimalField(max_digits=10, decimal_places=2, null=True, blank=True)
    refund_reason = models.TextField(blank=True)
    refunded_at = models.DateTimeField(null=True, blank=True)
    
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        db_table = 'booking_payments'
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['booking']),
            models.Index(fields=['status']),
            models.Index(fields=['stripe_payment_intent_id']),
        ]
    
    def __str__(self):
        return f"{self.get_payment_type_display()} - {self.amount} {self.currency} for {self.booking.booking_number}"

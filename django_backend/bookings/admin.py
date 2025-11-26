from django.contrib import admin
from django.utils.html import format_html
from .models import Booking, BookingAvailability, BookingReminder, BookingPayment

@admin.register(Booking)
class BookingAdmin(admin.ModelAdmin):
    list_display = ['booking_number', 'property_id', 'user_id', 'status', 'total_amount', 'created_at']
    list_filter = ['status', 'created_at']
    search_fields = ['booking_number', 'confirmation_code', 'user_id__username', 'property_id__name']
    raw_id_fields = ['property_id', 'user_id']
    readonly_fields = ['booking_number', 'confirmation_code', 'created_at', 'updated_at', 'completed_at', 'cancelled_at']
    
    fieldsets = (
        ('Basic Information', {
            'fields': ('booking_number', 'property_id', 'user_id', 'status', 'total_amount')
        }),
        ('Schedule', {
            'fields': ('scheduled_date', 'duration', 'party_size')
        }),
        ('Contact Information', {
            'fields': ('contact_name', 'contact_email', 'contact_phone')
        }),
        ('Details', {
            'fields': ('special_requests', 'notes')
        }),
        ('Confirmation', {
            'fields': ('confirmation_code', 'confirmation_sent_at')
        }),
        ('Feedback', {
            'fields': ('client_feedback', 'client_rating'),
            'classes': ('collapse',)
        }),
        ('Status Tracking', {
            'fields': ('completed_at', 'cancelled_at', 'cancellation_reason'),
            'classes': ('collapse',)
        }),
        ('Timestamps', {
            'fields': ('created_at', 'updated_at'),
            'classes': ('collapse',)
        }),
    )
    
    def get_queryset(self, request):
        return super().get_queryset(request).select_related('property_id', 'user_id')

@admin.register(BookingAvailability)
class BookingAvailabilityAdmin(admin.ModelAdmin):
    list_display = ['agent', 'date', 'start_time', 'end_time', 'status']
    list_filter = ['status', 'date']
    search_fields = ['agent__username', 'agent__first_name', 'agent__last_name']
    raw_id_fields = ['agent']

@admin.register(BookingReminder)
class BookingReminderAdmin(admin.ModelAdmin):
    list_display = ['booking', 'reminder_type', 'scheduled_at', 'sent_at', 'email_sent', 'sms_sent']
    list_filter = ['reminder_type', 'email_sent', 'sms_sent', 'scheduled_at']
    search_fields = ['booking__booking_number', 'subject']
    raw_id_fields = ['booking']
    readonly_fields = ['sent_at', 'created_at']

@admin.register(BookingPayment)
class BookingPaymentAdmin(admin.ModelAdmin):
    list_display = ['booking', 'payment_type', 'amount', 'currency', 'status', 'created_at']
    list_filter = ['payment_type', 'status', 'currency', 'created_at']
    search_fields = ['booking__booking_number', 'stripe_payment_intent_id', 'transaction_id']
    raw_id_fields = ['booking']
    readonly_fields = ['created_at', 'updated_at', 'refunded_at']

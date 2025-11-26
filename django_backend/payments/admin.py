from django.contrib import admin
from django.utils.html import format_html
from .models import Payment, PaymentRefund, PaymentMethod, Invoice, Commission

@admin.register(Payment)
class PaymentAdmin(admin.ModelAdmin):
    list_display = ['transaction_id', 'booking_id', 'provider', 'amount', 'currency', 'status', 'created_at']
    list_filter = ['provider', 'status', 'currency', 'created_at']
    search_fields = ['transaction_id', 'booking_id__booking_number', 'stripe_payment_intent_id', 'bkash_payment_id']
    raw_id_fields = ['booking_id']
    readonly_fields = ['transaction_id', 'created_at', 'updated_at', 'processed_at', 'failed_at']
    
    fieldsets = (
        ('Basic Information', {
            'fields': ('transaction_id', 'user', 'property', 'booking', 'payment_type', 'status')
        }),
        ('Payment Details', {
            'fields': ('amount', 'currency', 'payment_method', 'description')
        }),
        ('Processor Information', {
            'fields': ('stripe_payment_intent_id', 'stripe_charge_id', 'processor_fee', 'net_amount')
        }),
        ('Additional Information', {
            'fields': ('reference_number', 'notes')
        }),
        ('Security', {
            'fields': ('ip_address', 'user_agent', 'risk_score'),
            'classes': ('collapse',)
        }),
        ('Timestamps', {
            'fields': ('created_at', 'updated_at', 'processed_at', 'failed_at', 'failure_reason'),
            'classes': ('collapse',)
        }),
    )

@admin.register(PaymentRefund)
class PaymentRefundAdmin(admin.ModelAdmin):
    list_display = ['refund_id', 'payment', 'refund_type', 'amount', 'status', 'created_at']
    list_filter = ['refund_type', 'status', 'created_at']
    search_fields = ['refund_id', 'payment__transaction_id', 'stripe_refund_id']
    raw_id_fields = ['payment', 'initiated_by']
    readonly_fields = ['refund_id', 'created_at', 'updated_at', 'processed_at']

@admin.register(PaymentMethod)
class PaymentMethodAdmin(admin.ModelAdmin):
    list_display = ['user', 'card_type', 'last_four', 'exp_month', 'exp_year', 'is_default', 'is_active']
    list_filter = ['card_type', 'is_default', 'is_active', 'is_verified']
    search_fields = ['user__username', 'last_four', 'billing_name']
    raw_id_fields = ['user']
    readonly_fields = ['fingerprint', 'created_at', 'updated_at']

@admin.register(Invoice)
class InvoiceAdmin(admin.ModelAdmin):
    list_display = ['invoice_number', 'user', 'invoice_type', 'total_amount', 'amount_due', 'status', 'due_date']
    list_filter = ['invoice_type', 'status', 'issue_date', 'due_date']
    search_fields = ['invoice_number', 'user__username', 'description']
    raw_id_fields = ['user', 'agent', 'property']
    readonly_fields = ['amount_due', 'created_at', 'updated_at']

@admin.register(Commission)
class CommissionAdmin(admin.ModelAdmin):
    list_display = ['agent', 'property', 'sale_price', 'commission_rate', 'commission_amount', 'status', 'paid_date']
    list_filter = ['status', 'paid_date', 'created_at']
    search_fields = ['agent__username', 'property__title']
    raw_id_fields = ['agent', 'property', 'payment']
    readonly_fields = ['commission_amount', 'created_at', 'updated_at']

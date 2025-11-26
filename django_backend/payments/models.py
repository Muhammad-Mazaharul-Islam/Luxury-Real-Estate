from django.db import models
from django.contrib.auth import get_user_model
from django.core.validators import MinValueValidator
from decimal import Decimal
import uuid

User = get_user_model()

class Payment(models.Model):
    """Payment model per functional requirements"""
    
    PROVIDER_CHOICES = [
        ('stripe', 'Stripe'),
        ('bkash', 'bKash'),
    ]
    
    STATUS_CHOICES = [
        ('pending', 'Pending'),
        ('processing', 'Processing'),
        ('completed', 'Completed'),
        ('failed', 'Failed'),
        ('cancelled', 'Cancelled'),
        ('refunded', 'Refunded'),
    ]
    
    # Required fields per functional requirements
    id = models.AutoField(primary_key=True)  # id (PK)
    booking_id = models.ForeignKey('bookings.Booking', on_delete=models.CASCADE, related_name='payments')  # booking_id (FK)
    provider = models.CharField(max_length=10, choices=PROVIDER_CHOICES)  # provider
    transaction_id = models.CharField(max_length=255, unique=True)  # transaction_id
    status = models.CharField(max_length=15, choices=STATUS_CHOICES, default='pending')  # status
    raw_response = models.JSONField(default=dict, blank=True)  # raw_response
    
    # Additional payment details
    amount = models.DecimalField(max_digits=15, decimal_places=2, validators=[MinValueValidator(Decimal('0.01'))])
    currency = models.CharField(max_length=3, default='BDT')  # Bangladeshi Taka
    
    # Provider-specific fields
    stripe_payment_intent_id = models.CharField(max_length=255, blank=True)
    stripe_charge_id = models.CharField(max_length=255, blank=True)
    bkash_payment_id = models.CharField(max_length=255, blank=True)
    bkash_trx_id = models.CharField(max_length=255, blank=True)
    
    # Additional information
    description = models.TextField(blank=True)
    metadata = models.JSONField(default=dict, blank=True)
    
    # Security
    ip_address = models.GenericIPAddressField(null=True, blank=True)
    user_agent = models.TextField(blank=True)
    
    # Required timestamps per functional requirements
    created_at = models.DateTimeField(auto_now_add=True)  # timestamps
    updated_at = models.DateTimeField(auto_now=True)  # timestamps
    processed_at = models.DateTimeField(null=True, blank=True)
    failed_at = models.DateTimeField(null=True, blank=True)
    failure_reason = models.TextField(blank=True)
    
    class Meta:
        db_table = 'payments'
        verbose_name = 'Payment'
        verbose_name_plural = 'Payments'
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['status']),
            models.Index(fields=['booking_id']),
            models.Index(fields=['provider']),
            models.Index(fields=['transaction_id']),
            models.Index(fields=['stripe_payment_intent_id']),
            models.Index(fields=['created_at']),
        ]
    
    def __str__(self):
        return f"Payment {self.transaction_id} - {self.amount} {self.currency} via {self.provider}"
    
    def save(self, *args, **kwargs):
        if not self.transaction_id:
            from django.utils import timezone
            import random
            timestamp = timezone.now().strftime('%Y%m%d%H%M%S')
            self.transaction_id = f"{self.provider.upper()}{timestamp}{random.randint(100, 999)}"
        
        super().save(*args, **kwargs)
    
    def get_booking(self):
        """Get associated booking (OOP method)"""
        return self.booking_id
    
    def update_status(self, new_status, response_data=None):
        """Update payment status with response data"""
        from django.utils import timezone
        
        self.status = new_status
        
        if response_data:
            self.raw_response = response_data
        
        if new_status == 'completed':
            self.processed_at = timezone.now()
        elif new_status == 'failed':
            self.failed_at = timezone.now()
            if response_data and 'error' in response_data:
                self.failure_reason = str(response_data['error'])
        
        self.save()


class PaymentStrategy:
    """Strategy pattern base class for payment processors"""
    
    def __init__(self, payment_instance):
        self.payment = payment_instance
    
    def create_payment_intent(self, amount, currency='USD', metadata=None):
        """Create payment intent - to be implemented by concrete strategies"""
        raise NotImplementedError("Subclasses must implement create_payment_intent")
    
    def confirm_payment(self, payment_method_id=None, **kwargs):
        """Confirm payment - to be implemented by concrete strategies"""
        raise NotImplementedError("Subclasses must implement confirm_payment")
    
    def cancel_payment(self):
        """Cancel payment - to be implemented by concrete strategies"""
        raise NotImplementedError("Subclasses must implement cancel_payment")
    
    def refund_payment(self, amount=None):
        """Refund payment - to be implemented by concrete strategies"""
        raise NotImplementedError("Subclasses must implement refund_payment")


class StripePaymentStrategy(PaymentStrategy):
    """Stripe payment strategy implementation"""
    
    def create_payment_intent(self, amount, currency='USD', metadata=None):
        """Create Stripe payment intent"""
        import stripe
        from django.conf import settings
        
        stripe.api_key = settings.STRIPE_SECRET_KEY
        
        try:
            intent = stripe.PaymentIntent.create(
                amount=int(amount * 100),  # Stripe expects cents
                currency=currency.lower(),
                metadata=metadata or {}
            )
            
            self.payment.stripe_payment_intent_id = intent.id
            self.payment.raw_response = intent
            self.payment.save()
            
            return intent
            
        except stripe.error.StripeError as e:
            self.payment.update_status('failed', {'error': str(e)})
            raise
    
    def confirm_payment(self, payment_method_id=None, **kwargs):
        """Confirm Stripe payment intent"""
        import stripe
        from django.conf import settings
        
        stripe.api_key = settings.STRIPE_SECRET_KEY
        
        try:
            intent = stripe.PaymentIntent.confirm(
                self.payment.stripe_payment_intent_id,
                payment_method=payment_method_id,
                return_url=kwargs.get('return_url')
            )
            
            if intent.status == 'succeeded':
                self.payment.update_status('completed', intent)
            else:
                self.payment.update_status('processing', intent)
            
            return intent
            
        except stripe.error.StripeError as e:
            self.payment.update_status('failed', {'error': str(e)})
            raise


class BkashPaymentStrategy(PaymentStrategy):
    """bKash payment strategy implementation for Bangladesh"""
    
    def create_payment_intent(self, amount, currency='BDT', metadata=None):
        """Create bKash checkout"""
        from django.conf import settings
        import requests
        import json
        from django.utils import timezone
        
        checkout_data = {
            'amount': str(amount),
            'currency': currency,
            'intent': 'sale',
            'merchantInvoiceNumber': self.payment.transaction_id,
            'merchantAssociationInfo': metadata.get('booking_id') if metadata else None
        }
        
        # bKash API Integration
        # For production, use: https://checkout.pay.bka.sh/v1.2.0-beta/checkout/payment/create
        # For sandbox: https://checkout.sandbox.bka.sh/v1.2.0-beta/checkout/payment/create
        
        bkash_api_url = getattr(settings, 'BKASH_API_URL', 'https://checkout.sandbox.bka.sh/v1.2.0-beta')
        app_key = getattr(settings, 'BKASH_APP_KEY', '')
        app_secret = getattr(settings, 'BKASH_APP_SECRET', '')
        username = getattr(settings, 'BKASH_USERNAME', '')
        password = getattr(settings, 'BKASH_PASSWORD', '')
        
        try:
            # Step 1: Grant Token
            token_response = requests.post(
                f"{bkash_api_url}/checkout/token/grant",
                json={
                    'app_key': app_key,
                    'app_secret': app_secret
                },
                headers={
                    'Content-Type': 'application/json',
                    'username': username,
                    'password': password
                }
            )
            
            if token_response.status_code == 200:
                token_data = token_response.json()
                id_token = token_data.get('id_token')
                
                # Step 2: Create Payment
                create_response = requests.post(
                    f"{bkash_api_url}/checkout/payment/create",
                    json={
                        'mode': '0011',  # Instant checkout
                        'payerReference': str(self.payment.booking_id.user_id.id),
                        'callbackURL': f"{settings.FRONTEND_URL}/payment/callback",
                        'amount': str(amount),
                        'currency': currency,
                        'intent': 'sale',
                        'merchantInvoiceNumber': self.payment.transaction_id
                    },
                    headers={
                        'Content-Type': 'application/json',
                        'Authorization': id_token,
                        'X-APP-Key': app_key
                    }
                )
                
                if create_response.status_code == 200:
                    response = create_response.json()
                    self.payment.bkash_payment_id = response.get('paymentID')
                    self.payment.bkash_trx_id = response.get('trxID', '')
                    self.payment.raw_response = response
                    self.payment.status = 'pending'
                    self.payment.save()
                    return response
                else:
                    raise Exception(f"bKash payment creation failed: {create_response.text}")
            else:
                raise Exception(f"bKash token grant failed: {token_response.text}")
            
        except Exception as e:
            self.payment.update_status('failed', {'error': str(e)})
            raise
    
    def confirm_payment(self, payment_id=None, **kwargs):
        """Execute bKash payment"""
        from django.conf import settings
        import requests
        from django.utils import timezone
        
        payment_id = payment_id or self.payment.bkash_payment_id
        
        if not payment_id:
            raise ValueError("Payment ID is required for bKash payment execution")
        
        bkash_api_url = getattr(settings, 'BKASH_API_URL', 'https://checkout.sandbox.bka.sh/v1.2.0-beta')
        app_key = getattr(settings, 'BKASH_APP_KEY', '')
        
        try:
            # Get token first (same as create_payment_intent)
            # Then execute payment
            execute_response = requests.post(
                f"{bkash_api_url}/checkout/payment/execute/{payment_id}",
                headers={
                    'Content-Type': 'application/json',
                    'Authorization': kwargs.get('id_token'),
                    'X-APP-Key': app_key
                }
            )
            
            if execute_response.status_code == 200:
                response = execute_response.json()
                if response.get('transactionStatus') == 'Completed':
                    self.payment.bkash_trx_id = response.get('trxID')
                    self.payment.update_status('completed', response)
                    self.payment.processed_at = timezone.now()
                    self.payment.save()
                return response
            else:
                raise Exception(f"bKash payment execution failed: {execute_response.text}")
                
        except Exception as e:
            self.payment.update_status('failed', {'error': str(e)})
            raise
    
    def cancel_payment(self):
        """Cancel bKash payment"""
        self.payment.update_status('cancelled')
    
    def refund_payment(self, amount=None):
        """Refund bKash payment"""
        # bKash refund API implementation
        refund_amount = amount or self.payment.amount
        # Implementation for bKash refund
        pass


def get_payment_strategy(payment_instance):
    """Factory method to get appropriate payment strategy"""
    if payment_instance.provider == 'stripe':
        return StripePaymentStrategy(payment_instance)
    elif payment_instance.provider == 'bkash':
        return BkashPaymentStrategy(payment_instance)
    else:
        raise ValueError(f"Unsupported payment provider: {payment_instance.provider}")


class PaymentRefund(models.Model):
    """Refund transactions for payments"""
    
    REFUND_TYPES = [
        ('full', 'Full Refund'),
        ('partial', 'Partial Refund'),
        ('chargeback', 'Chargeback'),
    ]
    
    REFUND_STATUS = [
        ('pending', 'Pending'),
        ('processing', 'Processing'),
        ('completed', 'Completed'),
        ('failed', 'Failed'),
        ('cancelled', 'Cancelled'),
    ]
    
    payment = models.ForeignKey(Payment, on_delete=models.CASCADE, related_name='refunds')
    refund_id = models.CharField(max_length=100, unique=True, editable=False)
    
    # Refund Details
    refund_type = models.CharField(max_length=15, choices=REFUND_TYPES, default='full')
    amount = models.DecimalField(max_digits=15, decimal_places=2, validators=[MinValueValidator(Decimal('0.01'))])
    currency = models.CharField(max_length=3, default='USD')
    status = models.CharField(max_length=15, choices=REFUND_STATUS, default='pending')
    reason = models.TextField()
    
    # Processor Information
    stripe_refund_id = models.CharField(max_length=255, blank=True)
    processor_fee = models.DecimalField(max_digits=10, decimal_places=2, null=True, blank=True)
    
    # Initiated by
    initiated_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, related_name='initiated_refunds')
    
    # Timestamps
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    processed_at = models.DateTimeField(null=True, blank=True)
    
    class Meta:
        db_table = 'payment_refunds'
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['payment']),
            models.Index(fields=['status']),
            models.Index(fields=['refund_id']),
        ]
    
    def __str__(self):
        return f"Refund {self.refund_id} - {self.amount} {self.currency}"


class PaymentMethod(models.Model):
    """Stored payment methods for users"""
    
    CARD_TYPES = [
        ('visa', 'Visa'),
        ('mastercard', 'Mastercard'),
        ('amex', 'American Express'),
        ('discover', 'Discover'),
        ('other', 'Other'),
    ]
    
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='payment_methods')
    
    # Card Information (encrypted/tokenized)
    stripe_payment_method_id = models.CharField(max_length=255, unique=True)
    card_type = models.CharField(max_length=15, choices=CARD_TYPES)
    last_four = models.CharField(max_length=4)
    exp_month = models.PositiveIntegerField()
    exp_year = models.PositiveIntegerField()
    
    # Billing Information
    billing_name = models.CharField(max_length=255)
    billing_address = models.CharField(max_length=255, blank=True)
    billing_city = models.CharField(max_length=100, blank=True)
    billing_state = models.CharField(max_length=100, blank=True)
    billing_zip = models.CharField(max_length=20, blank=True)
    billing_country = models.CharField(max_length=100, default='US')
    
    # Status and Settings
    is_default = models.BooleanField(default=False)
    is_verified = models.BooleanField(default=False)
    is_active = models.BooleanField(default=True)
    
    # Metadata
    fingerprint = models.CharField(max_length=255, blank=True)
    
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        db_table = 'payment_methods'
        ordering = ['-is_default', '-created_at']
        indexes = [
            models.Index(fields=['user']),
            models.Index(fields=['stripe_payment_method_id']),
            models.Index(fields=['is_default']),
        ]
    
    def __str__(self):
        return f"{self.get_card_type_display()} ****{self.last_four} ({self.user.get_full_name()})"


class Invoice(models.Model):
    """Invoices for property transactions and services"""
    
    INVOICE_TYPES = [
        ('property_sale', 'Property Sale'),
        ('commission', 'Commission'),
        ('service', 'Service Fee'),
        ('consultation', 'Consultation'),
    ]
    
    STATUS_CHOICES = [
        ('draft', 'Draft'),
        ('sent', 'Sent'),
        ('paid', 'Paid'),
        ('partial', 'Partially Paid'),
        ('overdue', 'Overdue'),
        ('cancelled', 'Cancelled'),
    ]
    
    # Basic Information
    invoice_number = models.CharField(max_length=50, unique=True)
    invoice_type = models.CharField(max_length=20, choices=INVOICE_TYPES)
    status = models.CharField(max_length=15, choices=STATUS_CHOICES, default='draft')
    
    # Relationships
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='invoices')
    agent = models.ForeignKey(User, on_delete=models.CASCADE, related_name='agent_invoices', limit_choices_to={'role': 'agent'}, null=True, blank=True)
    property = models.ForeignKey('properties.Property', on_delete=models.CASCADE, related_name='invoices', null=True, blank=True)
    
    # Financial Details
    subtotal = models.DecimalField(max_digits=15, decimal_places=2)
    tax_amount = models.DecimalField(max_digits=10, decimal_places=2, default=Decimal('0'))
    discount_amount = models.DecimalField(max_digits=10, decimal_places=2, default=Decimal('0'))
    total_amount = models.DecimalField(max_digits=15, decimal_places=2)
    currency = models.CharField(max_length=3, default='BDT')  # Bangladeshi Taka
    
    # Payment Information
    amount_paid = models.DecimalField(max_digits=15, decimal_places=2, default=Decimal('0'))
    amount_due = models.DecimalField(max_digits=15, decimal_places=2)
    
    # Dates
    issue_date = models.DateField()
    due_date = models.DateField()
    paid_date = models.DateField(null=True, blank=True)
    
    # Additional Information
    description = models.TextField()
    notes = models.TextField(blank=True)
    
    # File attachment
    invoice_pdf = models.FileField(upload_to='invoices/', blank=True)
    
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        db_table = 'invoices'
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['status']),
            models.Index(fields=['user']),
            models.Index(fields=['due_date']),
            models.Index(fields=['invoice_number']),
        ]
    
    def __str__(self):
        return f"Invoice {self.invoice_number} - {self.total_amount} {self.currency}"
    
    def save(self, *args, **kwargs):
        # Calculate amount due
        self.amount_due = self.total_amount - self.amount_paid
        
        # Update status based on payment
        if self.amount_paid >= self.total_amount:
            self.status = 'paid'
            if not self.paid_date:
                from django.utils import timezone
                self.paid_date = timezone.now().date()
        elif self.amount_paid > 0:
            self.status = 'partial'
        elif self.due_date < timezone.now().date() and self.status == 'sent':
            self.status = 'overdue'
        
        super().save(*args, **kwargs)


class Commission(models.Model):
    """Agent commissions from property sales"""
    
    STATUS_CHOICES = [
        ('pending', 'Pending'),
        ('calculated', 'Calculated'),
        ('approved', 'Approved'),
        ('paid', 'Paid'),
        ('disputed', 'Disputed'),
    ]
    
    agent = models.ForeignKey(User, on_delete=models.CASCADE, related_name='commissions', limit_choices_to={'role': 'agent'})
    property = models.ForeignKey('properties.Property', on_delete=models.CASCADE, related_name='commissions')
    payment = models.ForeignKey(Payment, on_delete=models.CASCADE, related_name='commissions', null=True, blank=True)
    
    # Commission Details
    sale_price = models.DecimalField(max_digits=15, decimal_places=2)
    commission_rate = models.DecimalField(max_digits=5, decimal_places=2, help_text="Commission rate as percentage")
    commission_amount = models.DecimalField(max_digits=12, decimal_places=2)
    currency = models.CharField(max_length=3, default='USD')
    status = models.CharField(max_length=15, choices=STATUS_CHOICES, default='pending')
    
    # Payment Information
    paid_amount = models.DecimalField(max_digits=12, decimal_places=2, default=Decimal('0'))
    paid_date = models.DateField(null=True, blank=True)
    
    # Additional Information
    notes = models.TextField(blank=True)
    
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        db_table = 'commissions'
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['agent']),
            models.Index(fields=['property']),
            models.Index(fields=['status']),
        ]
    
    def __str__(self):
        return f"Commission for {self.agent.get_full_name()} - {self.commission_amount} {self.currency}"
    
    def save(self, *args, **kwargs):
        if not self.commission_amount:
            self.commission_amount = (self.sale_price * self.commission_rate) / 100
        super().save(*args, **kwargs)

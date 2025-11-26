from django.shortcuts import render
from rest_framework import status, viewsets, permissions
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.views import APIView
from .models import Payment, PaymentRefund, PaymentMethod, Invoice, Commission
from .serializers import (
    PaymentSerializer, PaymentRefundSerializer, PaymentMethodSerializer,
    InvoiceSerializer, CommissionSerializer
)

class PaymentViewSet(viewsets.ModelViewSet):
    """Payment management ViewSet"""
    queryset = Payment.objects.all()
    serializer_class = PaymentSerializer
    permission_classes = [permissions.IsAuthenticated]

class PaymentRefundViewSet(viewsets.ModelViewSet):
    """Payment refund management ViewSet"""
    queryset = PaymentRefund.objects.all()
    serializer_class = PaymentRefundSerializer
    permission_classes = [permissions.IsAuthenticated]

class PaymentMethodViewSet(viewsets.ModelViewSet):
    """Payment method management ViewSet"""
    queryset = PaymentMethod.objects.all()
    serializer_class = PaymentMethodSerializer
    permission_classes = [permissions.IsAuthenticated]

class InvoiceViewSet(viewsets.ModelViewSet):
    """Invoice management ViewSet"""
    queryset = Invoice.objects.all()
    serializer_class = InvoiceSerializer
    permission_classes = [permissions.IsAuthenticated]

class CommissionViewSet(viewsets.ModelViewSet):
    """Commission management ViewSet"""
    queryset = Commission.objects.all()
    serializer_class = CommissionSerializer
    permission_classes = [permissions.IsAuthenticated]

class CreatePaymentIntentView(APIView):
    """Create Stripe payment intent"""
    permission_classes = [permissions.IsAuthenticated]
    
    def post(self, request):
        return Response({"client_secret": "mock_client_secret"})

class ConfirmPaymentView(APIView):
    """Confirm payment"""
    permission_classes = [permissions.IsAuthenticated]
    
    def post(self, request):
        return Response({"message": "Payment confirmed"})

class StripeWebhookView(APIView):
    """Stripe webhook handler"""
    permission_classes = [permissions.AllowAny]
    
    def post(self, request):
        return Response({"received": True})

class ProcessRefundView(APIView):
    """Process payment refund"""
    permission_classes = [permissions.IsAuthenticated]
    
    def post(self, request, payment_id):
        return Response({"message": "Refund processed"})

class AddPaymentMethodView(APIView):
    """Add payment method"""
    permission_classes = [permissions.IsAuthenticated]
    
    def post(self, request):
        return Response({"message": "Payment method added"})

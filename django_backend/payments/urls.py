from django.urls import path, include
from rest_framework.routers import DefaultRouter
from . import views

router = DefaultRouter()
router.register(r'payments', views.PaymentViewSet)
router.register(r'refunds', views.PaymentRefundViewSet)
router.register(r'methods', views.PaymentMethodViewSet)
router.register(r'invoices', views.InvoiceViewSet)
router.register(r'commissions', views.CommissionViewSet)

urlpatterns = [
    path('', include(router.urls)),
    path('create-payment-intent/', views.CreatePaymentIntentView.as_view(), name='create-payment-intent'),
    path('confirm-payment/', views.ConfirmPaymentView.as_view(), name='confirm-payment'),
    path('webhook/stripe/', views.StripeWebhookView.as_view(), name='stripe-webhook'),
    path('refund/<uuid:payment_id>/', views.ProcessRefundView.as_view(), name='process-refund'),
    path('add-payment-method/', views.AddPaymentMethodView.as_view(), name='add-payment-method'),
]
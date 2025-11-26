"""
Django URL configuration for the luxury real estate platform API
"""
from django.urls import path, include
from rest_framework.routers import DefaultRouter
from rest_framework_simplejwt.views import TokenRefreshView

from .views import (
    CustomTokenObtainPairView, UserRegistrationView, UserProfileView,
    PropertyViewSet, CategoryViewSet, BookingViewSet, PaymentViewSet,
    dashboard_stats, health_check
)
from .views_admin import (
    admin_stats, property_status_stats, revenue_chart_data,
    bookings_chart_data, recent_activity
)

# Create router for viewsets
router = DefaultRouter()
router.register(r'properties', PropertyViewSet, basename='property')
router.register(r'categories', CategoryViewSet, basename='category')
router.register(r'bookings', BookingViewSet, basename='booking')
router.register(r'payments', PaymentViewSet, basename='payment')

# URL patterns
urlpatterns = [
    # Authentication endpoints
    path('auth/login/', CustomTokenObtainPairView.as_view(), name='token_obtain_pair'),
    path('auth/refresh/', TokenRefreshView.as_view(), name='token_refresh'),
    path('auth/register/', UserRegistrationView.as_view(), name='user_register'),
    
    # User profile endpoints
    path('auth/profile/', UserProfileView.as_view(), name='user_profile'),
    
    # Dashboard and stats
    path('dashboard/stats/', dashboard_stats, name='dashboard_stats'),
    
    # Admin stats endpoints
    path('admin/stats/', admin_stats, name='admin_stats'),
    path('admin/property-status/', property_status_stats, name='property_status_stats'),
    path('admin/revenue-chart/', revenue_chart_data, name='revenue_chart_data'),
    path('admin/bookings-chart/', bookings_chart_data, name='bookings_chart_data'),
    path('admin/recent-activity/', recent_activity, name='recent_activity'),
    
    # Health check
    path('health/', health_check, name='health_check'),
    
    # Include router URLs
    path('', include(router.urls)),
]

# Additional URL patterns for specific API endpoints
api_v1_patterns = [
    # Property-specific endpoints
    path('properties/<int:pk>/recommendations/', 
         PropertyViewSet.as_view({'get': 'recommendations'}), 
         name='property-recommendations'),
    path('properties/search/', 
         PropertyViewSet.as_view({'get': 'search_advanced'}), 
         name='property-search'),
    path('properties/<int:pk>/availability/', 
         PropertyViewSet.as_view({'post': 'check_availability'}), 
         name='property-availability'),
    
    # Category-specific endpoints
    path('categories/tree/', 
         CategoryViewSet.as_view({'get': 'tree'}), 
         name='category-tree'),
    path('categories/<int:pk>/properties/', 
         CategoryViewSet.as_view({'get': 'properties'}), 
         name='category-properties'),
    
    # Booking-specific endpoints
    path('bookings/<int:pk>/calculate/', 
         BookingViewSet.as_view({'post': 'calculate_total'}), 
         name='booking-calculate'),
    path('bookings/<int:pk>/cancel/', 
         BookingViewSet.as_view({'post': 'cancel'}), 
         name='booking-cancel'),
    
    # Payment-specific endpoints
    path('payments/process/', 
         PaymentViewSet.as_view({'post': 'process'}), 
         name='payment-process'),
    path('payments/webhook/', 
         PaymentViewSet.as_view({'post': 'webhook'}), 
         name='payment-webhook'),
    path('payments/<int:pk>/refund/', 
         PaymentViewSet.as_view({'post': 'refund'}), 
         name='payment-refund'),
]

# Add versioned API patterns
urlpatterns += [
    path('v1/', include(api_v1_patterns)),
    # 3D Models and Media API
    path('v1/', include('api.urls_3d')),
]
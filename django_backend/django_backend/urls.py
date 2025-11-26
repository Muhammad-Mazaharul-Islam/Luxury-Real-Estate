"""
Main URL configuration for django_backend
"""
from django.contrib import admin
from django.urls import path, include
from django.conf import settings
from django.conf.urls.static import static
from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt
import json

def api_root(request):
    """API root endpoint with available endpoints"""
    return JsonResponse({
        "message": "Luxury Real Estate Platform API",
        "version": "1.0.0",
        "endpoints": {
            "authentication": {
                "login": "/api/auth/login/",
                "refresh": "/api/auth/refresh/",
                "register": "/api/auth/register/",
                "profile": "/api/auth/profile/"
            },
            "properties": {
                "list": "/api/properties/",
                "detail": "/api/properties/{id}/",
                "search": "/api/properties/search/",
                "recommendations": "/api/properties/{id}/recommendations/",
                "availability": "/api/properties/{id}/availability/"
            },
            "categories": {
                "list": "/api/categories/",
                "tree": "/api/categories/tree/",
                "properties": "/api/categories/{id}/properties/"
            },
            "bookings": {
                "list": "/api/bookings/",
                "create": "/api/bookings/",
                "detail": "/api/bookings/{id}/",
                "calculate": "/api/bookings/{id}/calculate/",
                "cancel": "/api/bookings/{id}/cancel/"
            },
            "payments": {
                "list": "/api/payments/",
                "process": "/api/payments/process/",
                "webhook": "/api/payments/webhook/",
                "refund": "/api/payments/{id}/refund/"
            },
            "dashboard": "/api/dashboard/stats/",
            "health": "/api/health/"
        },
        "documentation": "/api/docs/",
        "admin": "/admin/"
    })

urlpatterns = [
    # Admin interface
    path('admin/', admin.site.urls),
    
    # API root
    path('api/', api_root, name='api-root'),
    
    # API endpoints
    path('api/', include('api.urls')),
    
    # Health check at root
    path('health/', include('api.urls')),
]

# Serve media files during development
if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
    urlpatterns += static(settings.STATIC_URL, document_root=settings.STATIC_ROOT)

# Custom error handlers
handler404 = 'django_backend.views.custom_404'
handler500 = 'django_backend.views.custom_500'
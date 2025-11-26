"""
Custom error handlers for the Django backend
"""
from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt
import logging

logger = logging.getLogger(__name__)

@csrf_exempt
def custom_404(request, exception):
    """Custom 404 error handler"""
    logger.warning(f"404 error: {request.path} not found")
    
    return JsonResponse({
        'error': 'Endpoint not found',
        'message': f'The requested endpoint {request.path} was not found.',
        'status_code': 404,
        'available_endpoints': '/api/'
    }, status=404)

@csrf_exempt
def custom_500(request):
    """Custom 500 error handler"""
    logger.error(f"500 error on {request.path}")
    
    return JsonResponse({
        'error': 'Internal server error',
        'message': 'An unexpected error occurred. Please try again later.',
        'status_code': 500,
        'support': 'Contact support if the problem persists'
    }, status=500)
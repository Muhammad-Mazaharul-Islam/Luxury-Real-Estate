"""
Custom exception handlers for the Django REST API
"""
from rest_framework.views import exception_handler
from rest_framework.response import Response
from rest_framework import status
from django.core.exceptions import ValidationError as DjangoValidationError
from django.http import Http404
from django.db import IntegrityError
import logging

logger = logging.getLogger(__name__)


def custom_exception_handler(exc, context):
    """
    Custom exception handler that provides consistent error responses
    """
    # Call REST framework's default exception handler first
    response = exception_handler(exc, context)
    
    # Get the view and request from context
    view = context.get('view')
    request = context.get('request')
    
    # Log the exception
    if response is not None:
        logger.error(
            f"API Exception in {view.__class__.__name__ if view else 'Unknown'}: "
            f"{exc.__class__.__name__}: {str(exc)}"
        )
    
    # Handle specific exceptions
    if isinstance(exc, Http404):
        custom_response_data = {
            'error': 'Resource not found',
            'message': 'The requested resource was not found.',
            'status_code': 404,
            'timestamp': get_current_timestamp()
        }
        return Response(custom_response_data, status=status.HTTP_404_NOT_FOUND)
    
    elif isinstance(exc, DjangoValidationError):
        custom_response_data = {
            'error': 'Validation error',
            'message': 'The provided data is invalid.',
            'details': exc.message_dict if hasattr(exc, 'message_dict') else str(exc),
            'status_code': 400,
            'timestamp': get_current_timestamp()
        }
        return Response(custom_response_data, status=status.HTTP_400_BAD_REQUEST)
    
    elif isinstance(exc, IntegrityError):
        custom_response_data = {
            'error': 'Data integrity error',
            'message': 'The operation violates database constraints.',
            'details': str(exc),
            'status_code': 400,
            'timestamp': get_current_timestamp()
        }
        return Response(custom_response_data, status=status.HTTP_400_BAD_REQUEST)
    
    elif isinstance(exc, PermissionError):
        custom_response_data = {
            'error': 'Permission denied',
            'message': 'You do not have permission to perform this action.',
            'status_code': 403,
            'timestamp': get_current_timestamp()
        }
        return Response(custom_response_data, status=status.HTTP_403_FORBIDDEN)
    
    # If we have a response from DRF's default handler
    if response is not None:
        # Customize the response format
        custom_response_data = {
            'error': get_error_type(response.status_code),
            'message': get_error_message(response.status_code, response.data),
            'details': format_error_details(response.data),
            'status_code': response.status_code,
            'timestamp': get_current_timestamp()
        }
        
        # Add field errors if present
        if isinstance(response.data, dict):
            field_errors = {}
            for field, errors in response.data.items():
                if isinstance(errors, list):
                    field_errors[field] = errors
                else:
                    field_errors[field] = [str(errors)]
            
            if field_errors:
                custom_response_data['field_errors'] = field_errors
        
        response.data = custom_response_data
        return response
    
    # Handle unexpected exceptions
    logger.error(f"Unhandled exception: {exc.__class__.__name__}: {str(exc)}")
    
    return Response({
        'error': 'Internal server error',
        'message': 'An unexpected error occurred. Please try again later.',
        'status_code': 500,
        'timestamp': get_current_timestamp()
    }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


def get_error_type(status_code):
    """Get error type based on status code"""
    error_types = {
        400: 'Bad Request',
        401: 'Unauthorized',
        403: 'Forbidden',
        404: 'Not Found',
        405: 'Method Not Allowed',
        406: 'Not Acceptable',
        409: 'Conflict',
        410: 'Gone',
        422: 'Unprocessable Entity',
        429: 'Too Many Requests',
        500: 'Internal Server Error',
        502: 'Bad Gateway',
        503: 'Service Unavailable',
        504: 'Gateway Timeout'
    }
    return error_types.get(status_code, 'Error')


def get_error_message(status_code, error_data):
    """Get appropriate error message based on status code and data"""
    default_messages = {
        400: 'The request contains invalid data.',
        401: 'Authentication credentials were not provided or are invalid.',
        403: 'You do not have permission to perform this action.',
        404: 'The requested resource was not found.',
        405: 'The HTTP method is not allowed for this endpoint.',
        409: 'The request conflicts with the current state of the resource.',
        422: 'The request data is well-formed but contains semantic errors.',
        429: 'Too many requests. Please try again later.',
        500: 'An internal server error occurred.',
        503: 'The service is temporarily unavailable.'
    }
    
    # Try to extract message from error data
    if isinstance(error_data, dict):
        if 'detail' in error_data:
            return str(error_data['detail'])
        elif 'message' in error_data:
            return str(error_data['message'])
        elif 'non_field_errors' in error_data:
            errors = error_data['non_field_errors']
            if isinstance(errors, list) and errors:
                return str(errors[0])
    
    return default_messages.get(status_code, 'An error occurred.')


def format_error_details(error_data):
    """Format error details for consistent response"""
    if isinstance(error_data, dict):
        details = {}
        for key, value in error_data.items():
            if key in ['detail', 'message', 'non_field_errors']:
                continue  # These are handled in the main message
            
            if isinstance(value, list):
                details[key] = value
            else:
                details[key] = [str(value)]
        
        return details if details else None
    
    elif isinstance(error_data, list):
        return error_data
    
    else:
        return str(error_data) if error_data else None


def get_current_timestamp():
    """Get current timestamp in ISO format"""
    from django.utils import timezone
    return timezone.now().isoformat()


class APIExceptionMiddleware:
    """
    Middleware to catch and format exceptions that aren't handled by DRF
    """
    
    def __init__(self, get_response):
        self.get_response = get_response
    
    def __call__(self, request):
        try:
            response = self.get_response(request)
            return response
        except Exception as exc:
            logger.error(f"Unhandled middleware exception: {exc.__class__.__name__}: {str(exc)}")
            
            # Only handle API requests
            if request.path.startswith('/api/'):
                from django.http import JsonResponse
                return JsonResponse({
                    'error': 'Internal server error',
                    'message': 'An unexpected error occurred. Please try again later.',
                    'status_code': 500,
                    'timestamp': get_current_timestamp()
                }, status=500)
            
            # Re-raise for non-API requests
            raise


class CORSExceptionMiddleware:
    """
    Middleware to add CORS headers to error responses
    """
    
    def __init__(self, get_response):
        self.get_response = get_response
    
    def __call__(self, request):
        response = self.get_response(request)
        
        # Add CORS headers to error responses
        if response.status_code >= 400:
            origin = request.META.get('HTTP_ORIGIN')
            allowed_origins = [
                'http://localhost:3000',
                'http://127.0.0.1:3000',
                'http://localhost:8080',
                'http://127.0.0.1:8080'
            ]
            
            if origin in allowed_origins:
                response['Access-Control-Allow-Origin'] = origin
                response['Access-Control-Allow-Credentials'] = 'true'
                response['Access-Control-Allow-Headers'] = (
                    'accept, accept-encoding, authorization, content-type, '
                    'dnt, origin, user-agent, x-csrftoken, x-requested-with'
                )
        
        return response
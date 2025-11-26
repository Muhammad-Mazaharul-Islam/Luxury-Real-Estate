"""
Django REST API views for the luxury real estate platform
"""
from rest_framework import status, permissions, filters
from rest_framework.decorators import api_view, permission_classes, action
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework.viewsets import ModelViewSet
from rest_framework.pagination import PageNumberPagination
from rest_framework_simplejwt.views import TokenObtainPairView
from rest_framework_simplejwt.tokens import RefreshToken
from django.contrib.auth import authenticate
from django.db.models import Q, Count, Avg
from django.utils import timezone
from django.core.cache import cache
from django_filters.rest_framework import DjangoFilterBackend
from decimal import Decimal
from datetime import datetime, timedelta
import logging

from .serializers import (
    UserSerializer, PropertySerializer, BookingSerializer, 
    PaymentSerializer, CategorySerializer, PropertyDetailSerializer,
    BookingCreateSerializer, UserRegistrationSerializer,
    CustomTokenObtainPairSerializer
)
from users.models import User, UserActivity
from properties.models import Property, Category
from bookings.models import Booking
from payments.models import Payment
from properties.algorithms import PropertyRecommendationEngine, CategoryTreeAlgorithms
from bookings.algorithms import BookingCalculationEngine, AvailabilityChecker
from payments.algorithms import payment_processor

logger = logging.getLogger(__name__)


class CustomPagination(PageNumberPagination):
    """Custom pagination for consistent API responses"""
    page_size = 20
    page_size_query_param = 'page_size'
    max_page_size = 100

    def get_paginated_response(self, data):
        return Response({
            'count': self.page.paginator.count,
            'total_pages': self.page.paginator.num_pages,
            'current_page': self.page.number,
            'page_size': self.page_size,
            'next': self.get_next_link(),
            'previous': self.get_previous_link(),
            'results': data
        })


# Authentication Views
class CustomTokenObtainPairView(TokenObtainPairView):
    """Custom JWT token view with enhanced response"""
    serializer_class = CustomTokenObtainPairSerializer

    def post(self, request, *args, **kwargs):
        try:
            serializer = self.get_serializer(data=request.data)
            serializer.is_valid(raise_exception=True)
            
            user = serializer.user
            tokens = serializer.validated_data
            
            # Log login activity
            UserActivity.objects.create(
                user=user,
                action='login',
                description='User logged in via API',
                ip_address=self.get_client_ip(request),
                metadata={'login_method': 'jwt', 'user_agent': request.META.get('HTTP_USER_AGENT', '')}
            )
            
            return Response({
                'access': tokens['access'],
                'refresh': tokens['refresh'],
                'user': {
                    'id': user.id,
                    'email': user.email,
                    'first_name': user.first_name,
                    'last_name': user.last_name,
                    'role': user.role,
                    'is_verified': user.is_verified,
                    'profile_complete': user.is_profile_complete()
                }
            })
            
        except Exception as e:
            logger.error(f"Login error: {e}")
            return Response(
                {'error': 'Authentication failed', 'details': str(e)},
                status=status.HTTP_400_BAD_REQUEST
            )
    
    def get_client_ip(self, request):
        """Get client IP address"""
        x_forwarded_for = request.META.get('HTTP_X_FORWARDED_FOR')
        if x_forwarded_for:
            ip = x_forwarded_for.split(',')[0]
        else:
            ip = request.META.get('REMOTE_ADDR')
        return ip


class UserRegistrationView(APIView):
    """User registration endpoint"""
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        try:
            serializer = UserRegistrationSerializer(data=request.data)
            if serializer.is_valid():
                user = serializer.save()
                
                # Generate tokens for immediate login
                refresh = RefreshToken.for_user(user)
                
                # Log registration activity
                UserActivity.objects.create(
                    user=user,
                    action='register',
                    description='User registered via API',
                    ip_address=self.get_client_ip(request),
                    metadata={'registration_method': 'api'}
                )
                
                return Response({
                    'message': 'Registration successful',
                    'user': UserSerializer(user).data,
                    'tokens': {
                        'access': str(refresh.access_token),
                        'refresh': str(refresh)
                    }
                }, status=status.HTTP_201_CREATED)
            
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
            
        except Exception as e:
            logger.error(f"Registration error: {e}")
            return Response(
                {'error': 'Registration failed', 'details': str(e)},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )
    
    def get_client_ip(self, request):
        """Get client IP address"""
        x_forwarded_for = request.META.get('HTTP_X_FORWARDED_FOR')
        if x_forwarded_for:
            ip = x_forwarded_for.split(',')[0]
        else:
            ip = request.META.get('REMOTE_ADDR')
        return ip


class UserProfileView(APIView):
    """User profile management"""
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        """Get current user profile"""
        try:
            serializer = UserSerializer(request.user)
            return Response(serializer.data)
        except Exception as e:
            logger.error(f"Profile retrieval error: {e}")
            return Response(
                {'error': 'Failed to retrieve profile'},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )

    def put(self, request):
        """Update user profile"""
        try:
            serializer = UserSerializer(request.user, data=request.data, partial=True)
            if serializer.is_valid():
                serializer.save()
                
                # Log profile update
                UserActivity.objects.create(
                    user=request.user,
                    action='profile_update',
                    description='User updated profile',
                    ip_address=self.get_client_ip(request)
                )
                
                return Response(serializer.data)
            
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
            
        except Exception as e:
            logger.error(f"Profile update error: {e}")
            return Response(
                {'error': 'Failed to update profile'},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )
    
    def get_client_ip(self, request):
        """Get client IP address"""
        x_forwarded_for = request.META.get('HTTP_X_FORWARDED_FOR')
        if x_forwarded_for:
            ip = x_forwarded_for.split(',')[0]
        else:
            ip = request.META.get('REMOTE_ADDR')
        return ip


# Property Views
class PropertyViewSet(ModelViewSet):
    """Property CRUD operations with advanced features"""
    queryset = Property.objects.filter(status='active').select_related('category', 'agent').prefetch_related('images')
    serializer_class = PropertySerializer
    permission_classes = [permissions.IsAuthenticatedOrReadOnly]
    pagination_class = CustomPagination
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = ['property_type', 'bedrooms', 'bathrooms', 'status', 'is_available']
    search_fields = ['name', 'description', 'location', 'amenities']
    ordering_fields = ['price', 'created_at', 'bedrooms', 'bathrooms']
    ordering = ['-created_at']

    def get_serializer_class(self):
        """Use detailed serializer for retrieve action"""
        if self.action == 'retrieve':
            return PropertyDetailSerializer
        return PropertySerializer

    def get_permissions(self):
        """Set permissions based on action"""
        if self.action in ['create', 'update', 'partial_update', 'destroy']:
            permission_classes = [permissions.IsAuthenticated]
        else:
            permission_classes = [permissions.AllowAny]
        
        return [permission() for permission in permission_classes]

    def perform_create(self, serializer):
        """Set agent when creating property"""
        if self.request.user.role in ['agent', 'admin']:
            serializer.save(agent=self.request.user)
        else:
            raise permissions.PermissionDenied("Only agents can create properties")

    def perform_update(self, serializer):
        """Ensure only agent/admin can update property"""
        property_obj = self.get_object()
        if (self.request.user == property_obj.agent or 
            self.request.user.role == 'admin'):
            serializer.save()
        else:
            raise permissions.PermissionDenied("Only property agent or admin can update")

    @action(detail=True, methods=['get'])
    def recommendations(self, request, pk=None):
        """Get property recommendations based on current property"""
        try:
            property_obj = self.get_object()
            
            # Increment inquiry count
            property_obj.increment_inquiry_count()
            
            # Get recommendations
            engine = PropertyRecommendationEngine()
            recommendations = engine.get_property_recommendations(
                user_id=request.user.id if request.user.is_authenticated else None,
                property_id=property_obj.id,
                limit=10
            )
            
            # Serialize recommended properties
            recommended_properties = Property.objects.filter(id__in=recommendations)
            serializer = PropertySerializer(recommended_properties, many=True)
            
            return Response({
                'property_id': property_obj.id,
                'recommendations': serializer.data,
                'algorithm': 'collaborative_filtering_with_content_based'
            })
            
        except Exception as e:
            logger.error(f"Recommendation error: {e}")
            return Response(
                {'error': 'Failed to get recommendations'},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )

    @action(detail=False, methods=['get'])
    def search_advanced(self, request):
        """Advanced property search with algorithms"""
        try:
            # Parse search parameters
            query = request.GET.get('q', '')
            min_price = request.GET.get('min_price')
            max_price = request.GET.get('max_price')
            property_type = request.GET.get('property_type')
            bedrooms = request.GET.get('bedrooms')
            bathrooms = request.GET.get('bathrooms')
            location = request.GET.get('location')
            amenities = request.GET.getlist('amenities')
            
            # Use property search algorithms
            from properties.algorithms import PropertySearchAlgorithms
            search_engine = PropertySearchAlgorithms()
            
            search_results = search_engine.intelligent_search(
                query=query,
                filters={
                    'min_price': Decimal(min_price) if min_price else None,
                    'max_price': Decimal(max_price) if max_price else None,
                    'property_type': property_type,
                    'bedrooms': int(bedrooms) if bedrooms else None,
                    'bathrooms': int(bathrooms) if bathrooms else None,
                    'location': location,
                    'amenities': amenities
                },
                user_id=request.user.id if request.user.is_authenticated else None
            )
            
            # Get property objects and serialize
            property_ids = [result['property_id'] for result in search_results]
            properties = Property.objects.filter(id__in=property_ids)
            
            # Maintain order from search results
            properties_dict = {prop.id: prop for prop in properties}
            ordered_properties = [properties_dict[prop_id] for prop_id in property_ids if prop_id in properties_dict]
            
            serializer = PropertySerializer(ordered_properties, many=True)
            
            return Response({
                'query': query,
                'filters_applied': {
                    'min_price': min_price,
                    'max_price': max_price,
                    'property_type': property_type,
                    'bedrooms': bedrooms,
                    'bathrooms': bathrooms,
                    'location': location,
                    'amenities': amenities
                },
                'total_results': len(search_results),
                'properties': serializer.data
            })
            
        except Exception as e:
            logger.error(f"Advanced search error: {e}")
            return Response(
                {'error': 'Search failed', 'details': str(e)},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )

    @action(detail=True, methods=['post'])
    def check_availability(self, request, pk=None):
        """Check property availability for booking"""
        try:
            property_obj = self.get_object()
            
            # Parse request data
            requested_datetime_str = request.data.get('requested_datetime')
            duration_hours = request.data.get('duration_hours', 2)
            
            if not requested_datetime_str:
                return Response(
                    {'error': 'requested_datetime is required'},
                    status=status.HTTP_400_BAD_REQUEST
                )
            
            # Parse datetime
            try:
                requested_datetime = datetime.fromisoformat(requested_datetime_str.replace('Z', '+00:00'))
            except ValueError:
                return Response(
                    {'error': 'Invalid datetime format. Use ISO format.'},
                    status=status.HTTP_400_BAD_REQUEST
                )
            
            # Check availability
            availability = AvailabilityChecker.check_property_availability(
                property_obj.id,
                requested_datetime,
                duration_hours
            )
            
            return Response(availability)
            
        except Exception as e:
            logger.error(f"Availability check error: {e}")
            return Response(
                {'error': 'Failed to check availability'},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )


# Category Views
class CategoryViewSet(ModelViewSet):
    """Category management with tree structure"""
    queryset = Category.objects.all()
    serializer_class = CategorySerializer
    permission_classes = [permissions.IsAuthenticatedOrReadOnly]

    def get_permissions(self):
        """Only admin can modify categories"""
        if self.action in ['create', 'update', 'partial_update', 'destroy']:
            permission_classes = [permissions.IsAuthenticated]
            # Additional check in perform_* methods
        else:
            permission_classes = [permissions.AllowAny]
        
        return [permission() for permission in permission_classes]

    def perform_create(self, serializer):
        """Only admin can create categories"""
        if self.request.user.role != 'admin':
            raise permissions.PermissionDenied("Only admin can create categories")
        serializer.save()

    def perform_update(self, serializer):
        """Only admin can update categories"""
        if self.request.user.role != 'admin':
            raise permissions.PermissionDenied("Only admin can update categories")
        serializer.save()

    def perform_destroy(self, instance):
        """Only admin can delete categories"""
        if self.request.user.role != 'admin':
            raise permissions.PermissionDenied("Only admin can delete categories")
        super().perform_destroy(instance)

    @action(detail=False, methods=['get'])
    def tree(self, request):
        """Get category tree structure using DFS algorithm"""
        try:
            tree_algo = CategoryTreeAlgorithms()
            category_tree = tree_algo.get_category_tree()
            
            return Response({
                'category_tree': category_tree,
                'algorithm': 'depth_first_search'
            })
            
        except Exception as e:
            logger.error(f"Category tree error: {e}")
            return Response(
                {'error': 'Failed to build category tree'},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )

    @action(detail=True, methods=['get'])
    def properties(self, request, pk=None):
        """Get properties in category and subcategories"""
        try:
            category = self.get_object()
            tree_algo = CategoryTreeAlgorithms()
            
            # Get all subcategories using DFS
            all_categories = tree_algo.get_subcategories_dfs(category.id)
            all_categories.append(category.id)
            
            # Get properties in these categories
            properties = Property.objects.filter(
                category_id__in=all_categories,
                status='active'
            ).select_related('category', 'agent')
            
            serializer = PropertySerializer(properties, many=True)
            
            return Response({
                'category': CategorySerializer(category).data,
                'included_subcategories': all_categories,
                'properties': serializer.data,
                'total_properties': properties.count()
            })
            
        except Exception as e:
            logger.error(f"Category properties error: {e}")
            return Response(
                {'error': 'Failed to get category properties'},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )


# Booking Views
class BookingViewSet(ModelViewSet):
    """Booking management"""
    serializer_class = BookingSerializer
    permission_classes = [permissions.IsAuthenticated]
    pagination_class = CustomPagination
    filter_backends = [DjangoFilterBackend, filters.OrderingFilter]
    filterset_fields = ['status', 'property_id']
    ordering_fields = ['created_at', 'scheduled_date', 'total_amount']
    ordering = ['-created_at']

    def get_queryset(self):
        """Filter bookings based on user role"""
        user = self.request.user
        if user.role == 'admin':
            return Booking.objects.all().select_related('user_id', 'property_id')
        elif user.role == 'agent':
            return Booking.objects.filter(
                property_id__agent=user
            ).select_related('user_id', 'property_id')
        else:
            return Booking.objects.filter(
                user_id=user
            ).select_related('user_id', 'property_id')

    def get_serializer_class(self):
        """Use create serializer for POST requests"""
        if self.action == 'create':
            return BookingCreateSerializer
        return BookingSerializer

    def perform_create(self, serializer):
        """Create booking with calculations"""
        try:
            user = self.request.user
            property_id = serializer.validated_data['property_id'].id
            duration_hours = serializer.validated_data.get('duration_hours', 2)
            party_size = serializer.validated_data.get('party_size', 1)
            
            # Calculate booking total
            calculation = BookingCalculationEngine.calculate_booking_total(
                property_id=property_id,
                booking_duration_hours=duration_hours,
                party_size=party_size
            )
            
            if 'error' in calculation:
                raise ValueError(calculation['error'])
            
            # Set calculated values
            serializer.validated_data['user_id'] = user
            serializer.validated_data['total_amount'] = calculation['total_amount']
            serializer.validated_data['subtotal'] = calculation['subtotal']
            
            serializer.save()
            
        except Exception as e:
            logger.error(f"Booking creation error: {e}")
            raise

    @action(detail=True, methods=['post'])
    def calculate_total(self, request, pk=None):
        """Calculate booking total before confirmation"""
        try:
            booking = self.get_object()
            duration_hours = request.data.get('duration_hours', 2)
            party_size = request.data.get('party_size', 1)
            add_insurance = request.data.get('add_insurance', True)
            
            calculation = BookingCalculationEngine.calculate_booking_total(
                property_id=booking.property_id.id,
                booking_duration_hours=duration_hours,
                party_size=party_size,
                add_insurance=add_insurance
            )
            
            return Response(calculation)
            
        except Exception as e:
            logger.error(f"Booking calculation error: {e}")
            return Response(
                {'error': 'Failed to calculate booking total'},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )

    @action(detail=True, methods=['post'])
    def cancel(self, request, pk=None):
        """Cancel booking"""
        try:
            booking = self.get_object()
            
            # Check if user can cancel
            if (booking.user_id != request.user and 
                request.user.role not in ['admin', 'agent']):
                return Response(
                    {'error': 'Permission denied'},
                    status=status.HTTP_403_FORBIDDEN
                )
            
            # Update booking status
            from bookings.algorithms import BookingStatusManager
            result = BookingStatusManager.update_booking_status(
                booking.id,
                'canceled',
                request.data.get('reason', 'User requested cancellation')
            )
            
            if result['success']:
                return Response({
                    'message': 'Booking cancelled successfully',
                    'booking_id': booking.id,
                    'new_status': 'canceled'
                })
            else:
                return Response(
                    {'error': result['reason']},
                    status=status.HTTP_400_BAD_REQUEST
                )
                
        except Exception as e:
            logger.error(f"Booking cancellation error: {e}")
            return Response(
                {'error': 'Failed to cancel booking'},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )


# Payment Views
class PaymentViewSet(ModelViewSet):
    """Payment management"""
    serializer_class = PaymentSerializer
    permission_classes = [permissions.IsAuthenticated]
    pagination_class = CustomPagination
    filter_backends = [DjangoFilterBackend, filters.OrderingFilter]
    filterset_fields = ['status', 'provider']
    ordering_fields = ['created_at', 'amount']
    ordering = ['-created_at']

    def get_queryset(self):
        """Filter payments based on user role"""
        user = self.request.user
        if user.role == 'admin':
            return Payment.objects.all().select_related('booking_id')
        else:
            return Payment.objects.filter(
                booking_id__user_id=user
            ).select_related('booking_id')

    @action(detail=False, methods=['post'])
    def process(self, request):
        """Process payment for booking"""
        try:
            # Get payment parameters
            booking_id = request.data.get('booking_id')
            provider = request.data.get('provider', 'stripe')
            
            if not booking_id:
                return Response(
                    {'error': 'booking_id is required'},
                    status=status.HTTP_400_BAD_REQUEST
                )
            
            # Get booking
            try:
                booking = Booking.objects.get(id=booking_id, user_id=request.user)
            except Booking.DoesNotExist:
                return Response(
                    {'error': 'Booking not found'},
                    status=status.HTTP_404_NOT_FOUND
                )
            
            if booking.status != 'pending':
                return Response(
                    {'error': 'Booking is not in pending status'},
                    status=status.HTTP_400_BAD_REQUEST
                )
            
            # Process payment
            result = payment_processor.process_payment(
                provider=provider,
                amount=booking.total_amount,
                currency='USD' if provider == 'stripe' else 'BDT',
                booking_id=booking.id,
                user_data={
                    'user_id': request.user.id,
                    'email': request.user.email,
                    'name': f"{request.user.first_name} {request.user.last_name}"
                },
                metadata=request.data.get('metadata', {})
            )
            
            return Response(result)
            
        except Exception as e:
            logger.error(f"Payment processing error: {e}")
            return Response(
                {'error': 'Payment processing failed', 'details': str(e)},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )

    @action(detail=False, methods=['post'])
    def webhook(self, request):
        """Handle payment webhooks"""
        try:
            provider = request.data.get('provider') or request.GET.get('provider')
            transaction_id = request.data.get('transaction_id')
            
            if not provider or not transaction_id:
                return Response(
                    {'error': 'provider and transaction_id required'},
                    status=status.HTTP_400_BAD_REQUEST
                )
            
            # Verify payment
            verification = payment_processor.verify_payment(
                provider=provider,
                transaction_id=transaction_id,
                webhook_data=request.data
            )
            
            if verification['success']:
                # Update booking status if payment succeeded
                if 'completed' in verification.get('status', '').lower():
                    try:
                        payment = Payment.objects.get(
                            transaction_id=transaction_id,
                            provider=provider
                        )
                        booking = payment.booking_id
                        
                        from bookings.algorithms import BookingStatusManager
                        BookingStatusManager.update_booking_status(
                            booking.id,
                            'paid',
                            'Payment completed via webhook'
                        )
                        
                    except Payment.DoesNotExist:
                        logger.error(f"Payment record not found for webhook: {transaction_id}")
            
            return Response({'status': 'processed'})
            
        except Exception as e:
            logger.error(f"Webhook processing error: {e}")
            return Response(
                {'error': 'Webhook processing failed'},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )

    @action(detail=True, methods=['post'])
    def refund(self, request, pk=None):
        """Process payment refund"""
        try:
            payment = self.get_object()
            
            # Check permissions
            if (request.user.role not in ['admin', 'agent'] and 
                payment.booking_id.user_id != request.user):
                return Response(
                    {'error': 'Permission denied'},
                    status=status.HTTP_403_FORBIDDEN
                )
            
            # Check if refundable
            if payment.status != 'paid':
                return Response(
                    {'error': 'Payment is not in paid status'},
                    status=status.HTTP_400_BAD_REQUEST
                )
            
            # Process refund
            refund_amount = request.data.get('amount')
            if refund_amount:
                refund_amount = Decimal(str(refund_amount))
            
            result = payment_processor.refund_payment(
                provider=payment.provider,
                transaction_id=payment.transaction_id,
                amount=refund_amount
            )
            
            return Response(result)
            
        except Exception as e:
            logger.error(f"Refund processing error: {e}")
            return Response(
                {'error': 'Refund processing failed'},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )


# Dashboard Views
@api_view(['GET'])
@permission_classes([permissions.IsAuthenticated])
def dashboard_stats(request):
    """Get dashboard statistics for authenticated user"""
    try:
        user = request.user
        stats = {}
        
        if user.role == 'admin':
            # Admin dashboard stats
            stats = {
                'total_users': User.objects.count(),
                'total_properties': Property.objects.count(),
                'total_bookings': Booking.objects.count(),
                'total_revenue': Payment.objects.filter(status='paid').aggregate(
                    total=models.Sum('amount')
                )['total'] or 0,
                'recent_activities': UserActivity.objects.select_related('user').order_by('-created_at')[:10]
            }
        elif user.role == 'agent':
            # Agent dashboard stats
            agent_properties = Property.objects.filter(agent=user)
            agent_bookings = Booking.objects.filter(property_id__in=agent_properties)
            
            stats = {
                'my_properties': agent_properties.count(),
                'total_bookings': agent_bookings.count(),
                'revenue': Payment.objects.filter(
                    booking_id__in=agent_bookings,
                    status='paid'
                ).aggregate(total=models.Sum('amount'))['total'] or 0,
                'pending_bookings': agent_bookings.filter(status='pending').count()
            }
        else:
            # User dashboard stats
            user_bookings = Booking.objects.filter(user_id=user)
            
            stats = {
                'total_bookings': user_bookings.count(),
                'upcoming_bookings': user_bookings.filter(
                    status='paid',
                    scheduled_date__gte=timezone.now()
                ).count(),
                'total_spent': Payment.objects.filter(
                    booking_id__in=user_bookings,
                    status='paid'
                ).aggregate(total=models.Sum('amount'))['total'] or 0,
                'recent_bookings': user_bookings.order_by('-created_at')[:5]
            }
        
        # Add common stats
        stats.update({
            'user_profile': UserSerializer(user).data,
            'system_status': 'operational'
        })
        
        return Response(stats)
        
    except Exception as e:
        logger.error(f"Dashboard stats error: {e}")
        return Response(
            {'error': 'Failed to load dashboard stats'},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )


# Health Check
@api_view(['GET'])
@permission_classes([permissions.AllowAny])
def health_check(request):
    """API health check endpoint"""
    try:
        # Basic checks
        db_healthy = True
        cache_healthy = True
        
        try:
            # Test database
            User.objects.exists()
        except Exception:
            db_healthy = False
        
        try:
            # Test cache
            cache.set('health_check', 'ok', 10)
            cache_healthy = cache.get('health_check') == 'ok'
        except Exception:
            cache_healthy = False
        
        status_code = status.HTTP_200_OK
        if not (db_healthy and cache_healthy):
            status_code = status.HTTP_503_SERVICE_UNAVAILABLE
        
        return Response({
            'status': 'healthy' if (db_healthy and cache_healthy) else 'unhealthy',
            'timestamp': timezone.now().isoformat(),
            'database': 'connected' if db_healthy else 'disconnected',
            'cache': 'connected' if cache_healthy else 'disconnected',
            'version': '1.0.0'
        }, status=status_code)
        
    except Exception as e:
        logger.error(f"Health check error: {e}")
        return Response({
            'status': 'error',
            'error': str(e)
        }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
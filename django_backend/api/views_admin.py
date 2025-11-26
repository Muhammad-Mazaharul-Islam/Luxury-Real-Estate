from rest_framework import status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAdminUser, AllowAny
from rest_framework.response import Response
from django.db.models import Count, Sum, Q, Avg
from django.db.models.functions import TruncMonth, TruncWeek, TruncDay
from datetime import datetime, timedelta
from django.utils import timezone
from properties.models import Property
from users.models import User
from bookings.models import Booking
from payments.models import Payment


@api_view(['GET'])
@permission_classes([AllowAny])  # Change to IsAdminUser in production
def admin_stats(request):
    """Get admin dashboard statistics"""
    try:
        # Total counts
        total_properties = Property.objects.count()
        total_users = User.objects.count()
        total_bookings = Booking.objects.count()
        
        print(f"📊 Admin Stats - Properties: {total_properties}, Users: {total_users}, Bookings: {total_bookings}")
        
        # Revenue calculation
        total_revenue = Booking.objects.filter(
            status__in=['paid', 'completed']
        ).aggregate(total=Sum('total_amount'))['total'] or 0
        
        print(f"💰 Total Revenue: {total_revenue}")
        
        # Calculate changes (compared to last month)
        last_month = timezone.now() - timedelta(days=30)
        
        properties_last_month = Property.objects.filter(
            created_at__gte=last_month
        ).count()
        properties_change = (properties_last_month / max(total_properties - properties_last_month, 1)) * 100
        
        users_last_month = User.objects.filter(
            date_joined__gte=last_month
        ).count()
        users_change = (users_last_month / max(total_users - users_last_month, 1)) * 100
        
        bookings_last_month = Booking.objects.filter(
            created_at__gte=last_month
        ).count()
        bookings_change = (bookings_last_month / max(total_bookings - bookings_last_month, 1)) * 100
        
        revenue_last_month = Booking.objects.filter(
            created_at__gte=last_month,
            status__in=['paid', 'completed']
        ).aggregate(total=Sum('total_amount'))['total'] or 0
        revenue_change = (revenue_last_month / max(float(total_revenue) - float(revenue_last_month), 1)) * 100 if total_revenue > 0 else 0
        
        response_data = {
            'success': True,
            'data': {
                'properties': {
                    'total': total_properties,
                    'change': round(properties_change, 1),
                    'trend': 'up' if properties_change > 0 else 'down'
                },
                'users': {
                    'total': total_users,
                    'change': round(users_change, 1),
                    'trend': 'up' if users_change > 0 else 'down'
                },
                'bookings': {
                    'total': total_bookings,
                    'change': round(bookings_change, 1),
                    'trend': 'up' if bookings_change > 0 else 'down'
                },
                'revenue': {
                    'total': float(total_revenue),
                    'change': round(revenue_change, 1),
                    'trend': 'up' if revenue_change > 0 else 'down'
                }
            }
        }
        
        print(f"✅ Returning admin stats: {response_data}")
        return Response(response_data)
    except Exception as e:
        return Response({
            'success': False,
            'error': str(e)
        }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


@api_view(['GET'])
@permission_classes([AllowAny])
def property_status_stats(request):
    """Get property status distribution"""
    try:
        # Count properties by status
        status_counts = Property.objects.values('status').annotate(
            count=Count('id')
        ).order_by('-count')
        
        # If no status field, use availability
        if not status_counts:
            active_count = Property.objects.filter(is_available=True).count()
            inactive_count = Property.objects.filter(is_available=False).count()
            status_counts = [
                {'status': 'active', 'count': active_count},
                {'status': 'inactive', 'count': inactive_count}
            ]
        
        return Response({
            'success': True,
            'data': status_counts
        })
    except Exception as e:
        return Response({
            'success': False,
            'error': str(e)
        }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


@api_view(['GET'])
@permission_classes([AllowAny])
def revenue_chart_data(request):
    """Get monthly revenue data for charts"""
    try:
        # Get revenue for last 6 months
        six_months_ago = timezone.now() - timedelta(days=180)
        
        monthly_revenue = Booking.objects.filter(
            created_at__gte=six_months_ago,
            status__in=['paid', 'completed']
        ).annotate(
            month=TruncMonth('created_at')
        ).values('month').annotate(
            revenue=Sum('total_amount')
        ).order_by('month')
        
        # Format data
        labels = []
        data = []
        for item in monthly_revenue:
            labels.append(item['month'].strftime('%b'))
            data.append(float(item['revenue']))
        
        # Fill in missing months with 0
        if len(labels) < 6:
            current_month = timezone.now().replace(day=1)
            all_labels = []
            all_data = []
            for i in range(5, -1, -1):
                month = (current_month - timedelta(days=30*i)).strftime('%b')
                all_labels.append(month)
                # Find corresponding data
                if month in labels:
                    idx = labels.index(month)
                    all_data.append(data[idx])
                else:
                    all_data.append(0)
            labels = all_labels
            data = all_data
        
        return Response({
            'success': True,
            'data': {
                'labels': labels,
                'data': data
            }
        })
    except Exception as e:
        return Response({
            'success': False,
            'error': str(e)
        }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


@api_view(['GET'])
@permission_classes([AllowAny])
def bookings_chart_data(request):
    """Get weekly bookings data for charts"""
    try:
        # Get bookings for last 7 days
        week_ago = timezone.now() - timedelta(days=7)
        
        daily_bookings = Booking.objects.filter(
            created_at__gte=week_ago
        ).annotate(
            day=TruncDay('created_at')
        ).values('day').annotate(
            count=Count('id')
        ).order_by('day')
        
        # Format data
        labels = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
        data = [0] * 7
        
        for item in daily_bookings:
            day_index = item['day'].weekday()  # 0 = Monday
            data[day_index] = item['count']
        
        return Response({
            'success': True,
            'data': {
                'labels': labels,
                'data': data
            }
        })
    except Exception as e:
        return Response({
            'success': False,
            'error': str(e)
        }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


@api_view(['GET'])
@permission_classes([AllowAny])
def recent_activity(request):
    """Get recent activity for admin dashboard"""
    try:
        activities = []
        
        # Recent bookings (last 10)
        recent_bookings = Booking.objects.select_related(
            'property_id', 'user_id'
        ).order_by('-created_at')[:10]
        
        for booking in recent_bookings:
            user = booking.user_id
            prop = booking.property_id
            user_name = f"{user.first_name} {user.last_name}".strip() or user.username or user.email
            property_name = prop.name if prop else f"Property #{booking.property_id}"
            
            # Calculate time ago
            time_diff = timezone.now() - booking.created_at
            seconds = time_diff.total_seconds()
            if seconds < 60:
                time_ago = 'Just now'
            elif seconds < 3600:
                minutes = int(seconds / 60)
                time_ago = f'{minutes} minute{"s" if minutes != 1 else ""} ago'
            elif seconds < 86400:
                hours = int(seconds / 3600)
                time_ago = f'{hours} hour{"s" if hours != 1 else ""} ago'
            else:
                days = int(seconds / 86400)
                time_ago = f'{days} day{"s" if days != 1 else ""} ago'
            
            activities.append({
                'action': f'Property booking {booking.status}',
                'user': user_name,
                'time': time_ago,
                'type': 'booking'
            })
        
        # Recent users (last 5)
        recent_users = User.objects.order_by('-date_joined')[:5]
        for user in recent_users:
            time_diff = timezone.now() - user.date_joined
            seconds = time_diff.total_seconds()
            if seconds < 60:
                time_ago = 'Just now'
            elif seconds < 3600:
                minutes = int(seconds / 60)
                time_ago = f'{minutes} minute{"s" if minutes != 1 else ""} ago'
            elif seconds < 86400:
                hours = int(seconds / 3600)
                time_ago = f'{hours} hour{"s" if hours != 1 else ""} ago'
            else:
                days = int(seconds / 86400)
                time_ago = f'{days} day{"s" if days != 1 else ""} ago'
            
            activities.append({
                'action': 'New user registration',
                'user': f'{user.first_name} {user.last_name}'.strip() or user.username,
                'time': time_ago,
                'type': 'user'
            })
        
        # Sort all activities and return top 10
        activities.sort(key=lambda x: x['time'])
        
        return Response({
            'success': True,
            'data': activities[:10]
        })
    except Exception as e:
        print(f"❌ Error in recent_activity: {e}")
        import traceback
        traceback.print_exc()
        return Response({
            'success': False,
            'error': str(e)
        }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

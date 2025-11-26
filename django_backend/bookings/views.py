from django.shortcuts import render
from rest_framework import status, viewsets, permissions
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.views import APIView
from .models import Booking, BookingAvailability, BookingReminder, BookingPayment
from .serializers import (
    BookingSerializer, BookingAvailabilitySerializer, 
    BookingReminderSerializer, BookingPaymentSerializer
)

class BookingViewSet(viewsets.ModelViewSet):
    """Booking management ViewSet"""
    queryset = Booking.objects.all()  # Default queryset for router
    serializer_class = BookingSerializer
    permission_classes = [permissions.IsAuthenticated]
    
    def get_queryset(self):
        """Filter bookings based on user role"""
        user = self.request.user
        
        # Admin can see all bookings
        if user.is_staff or (hasattr(user, 'role') and user.role == 'admin'):
            return Booking.objects.all().select_related('property_id', 'user_id').order_by('-created_at')
        
        # Regular users see only their own bookings
        return Booking.objects.filter(user_id=user).select_related('property_id', 'user_id').order_by('-created_at')

class BookingAvailabilityViewSet(viewsets.ModelViewSet):
    """Booking availability management ViewSet"""
    queryset = BookingAvailability.objects.all()
    serializer_class = BookingAvailabilitySerializer
    permission_classes = [permissions.IsAuthenticated]

class BookingReminderViewSet(viewsets.ModelViewSet):
    """Booking reminder management ViewSet"""
    queryset = BookingReminder.objects.all()
    serializer_class = BookingReminderSerializer
    permission_classes = [permissions.IsAuthenticated]

class BookingPaymentViewSet(viewsets.ModelViewSet):
    """Booking payment management ViewSet"""
    queryset = BookingPayment.objects.all()
    serializer_class = BookingPaymentSerializer
    permission_classes = [permissions.IsAuthenticated]

class BookingCreateView(APIView):
    """Create booking endpoint"""
    permission_classes = [permissions.IsAuthenticated]  # Require authentication
    
    def post(self, request):
        # Log the incoming data for debugging
        print("=" * 50)
        print("📥 Received booking request")
        print(f"Data: {request.data}")
        print(f"User authenticated: {request.user.is_authenticated}")
        print(f"User: {request.user} (ID: {request.user.id})")
        print(f"User email: {request.user.email}")
        print("=" * 50)
        
        if not request.user.is_authenticated:
            return Response(
                {'error': 'Authentication required to create booking'},
                status=status.HTTP_401_UNAUTHORIZED
            )
        
        serializer = BookingSerializer(data=request.data, context={'request': request})
        if serializer.is_valid():
            try:
                booking = serializer.save()
                print(f"✅ Booking created: {booking.booking_number} for user {request.user.email}")
                return Response(
                    BookingSerializer(booking).data,
                    status=status.HTTP_201_CREATED
                )
            except Exception as e:
                print(f"❌ Error saving booking: {e}")
                import traceback
                traceback.print_exc()
                return Response(
                    {'error': f'Failed to save booking: {str(e)}'},
                    status=status.HTTP_500_INTERNAL_SERVER_ERROR
                )
        else:
            print(f"❌ Validation errors: {serializer.errors}")
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

class ConfirmBookingView(APIView):
    """Confirm booking endpoint"""
    permission_classes = [permissions.IsAuthenticated]
    
    def post(self, request, pk):
        try:
            booking = Booking.objects.get(pk=pk)
            
            # Check if user has permission (owner or admin)
            if not (request.user.is_staff or (hasattr(request.user, 'role') and request.user.role == 'admin') or booking.user_id == request.user):
                return Response(
                    {'error': 'You do not have permission to confirm this booking'},
                    status=status.HTTP_403_FORBIDDEN
                )
            
            # Update booking status to confirmed
            booking.status = 'confirmed'
            booking.save()
            
            print(f"✅ Booking {booking.booking_number} confirmed by {request.user.email}")
            
            # Return updated booking data
            serializer = BookingSerializer(booking)
            return Response(serializer.data, status=status.HTTP_200_OK)
            
        except Booking.DoesNotExist:
            return Response(
                {'error': 'Booking not found'},
                status=status.HTTP_404_NOT_FOUND
            )
        except Exception as e:
            print(f"❌ Error confirming booking: {e}")
            return Response(
                {'error': f'Failed to confirm booking: {str(e)}'},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )

class CancelBookingView(APIView):
    """Cancel booking endpoint"""
    permission_classes = [permissions.IsAuthenticated]
    
    def post(self, request, pk):
        try:
            booking = Booking.objects.get(pk=pk)
            
            # Check if user has permission to cancel
            if not (request.user.is_staff or (hasattr(request.user, 'role') and request.user.role == 'admin') or booking.user_id == request.user):
                return Response(
                    {'error': 'You do not have permission to cancel this booking'},
                    status=status.HTTP_403_FORBIDDEN
                )
            
            # Update booking status to canceled
            booking.status = 'canceled'
            booking.save()
            
            # Return updated booking data
            serializer = BookingSerializer(booking)
            return Response(serializer.data, status=status.HTTP_200_OK)
            
        except Booking.DoesNotExist:
            return Response(
                {'error': 'Booking not found'},
                status=status.HTTP_404_NOT_FOUND
            )
        except Exception as e:
            return Response(
                {'error': f'Failed to cancel booking: {str(e)}'},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )

class RescheduleBookingView(APIView):
    """Reschedule booking endpoint"""
    permission_classes = [permissions.IsAuthenticated]
    
    def post(self, request, pk):
        try:
            booking = Booking.objects.get(pk=pk)
            
            # Check permission
            if not (request.user.is_staff or (hasattr(request.user, 'role') and request.user.role == 'admin') or booking.user_id == request.user):
                return Response(
                    {'error': 'You do not have permission to reschedule this booking'},
                    status=status.HTTP_403_FORBIDDEN
                )
            
            # Update scheduled date if provided
            if 'scheduled_date' in request.data:
                booking.scheduled_date = request.data['scheduled_date']
            
            booking.save()
            serializer = BookingSerializer(booking)
            return Response(serializer.data, status=status.HTTP_200_OK)
            
        except Booking.DoesNotExist:
            return Response({'error': 'Booking not found'}, status=status.HTTP_404_NOT_FOUND)
        except Exception as e:
            return Response({'error': str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

class CompletePaymentView(APIView):
    """Complete payment for booking with bKash/Nagad/Rocket"""
    permission_classes = [permissions.IsAuthenticated]
    
    def post(self, request, pk):
        try:
            booking = Booking.objects.get(pk=pk)
            
            # Check permission (owner or admin)
            if not (request.user.is_staff or (hasattr(request.user, 'role') and request.user.role == 'admin') or booking.user_id == request.user):
                return Response(
                    {'error': 'You do not have permission to pay for this booking'},
                    status=status.HTTP_403_FORBIDDEN
                )
            
            # Check if booking is confirmed
            if booking.status not in ['confirmed', 'pending']:
                return Response(
                    {'error': f'Cannot pay for booking with status: {booking.status}'},
                    status=status.HTTP_400_BAD_REQUEST
                )
            
            # Get payment details from request
            payment_method = request.data.get('payment_method', 'bkash')
            bkash_number = request.data.get('bkash_number', '')
            
            # Validate mobile number
            if not bkash_number or len(bkash_number) != 11:
                return Response(
                    {'error': 'Please provide a valid 11-digit mobile number'},
                    status=status.HTTP_400_BAD_REQUEST
                )
            
            # Update booking status to paid
            booking.status = 'paid'
            booking.save()
            
            print(f"✅ Payment completed for booking {booking.booking_number}")
            print(f"   Payment Method: {payment_method}")
            print(f"   Mobile Number: {bkash_number}")
            print(f"   Amount: {booking.total_amount}")
            
            # TODO: In production, integrate with actual bKash/Nagad/Rocket API
            # For now, we're simulating successful payment
            
            serializer = BookingSerializer(booking)
            response_data = serializer.data
            response_data['payment_details'] = {
                'method': payment_method,
                'mobile_number': bkash_number,
                'transaction_id': f"TXN{booking.id}{booking.booking_number[-4:]}",
                'amount': str(booking.total_amount),
                'status': 'success'
            }
            
            return Response(response_data, status=status.HTTP_200_OK)
            
        except Booking.DoesNotExist:
            return Response({'error': 'Booking not found'}, status=status.HTTP_404_NOT_FOUND)
        except Exception as e:
            print(f"❌ Payment error: {e}")
            import traceback
            traceback.print_exc()
            return Response({'error': str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

class CompleteBookingView(APIView):
    """Mark booking as completed (admin only)"""
    permission_classes = [permissions.IsAuthenticated]
    
    def post(self, request, pk):
        try:
            booking = Booking.objects.get(pk=pk)
            
            # Check permission (admin only)
            if not (request.user.is_staff or (hasattr(request.user, 'role') and request.user.role == 'admin')):
                return Response(
                    {'error': 'Only admins can mark bookings as completed'},
                    status=status.HTTP_403_FORBIDDEN
                )
            
            # Check if booking is paid
            if booking.status not in ['paid', 'confirmed']:
                return Response(
                    {'error': f'Cannot complete booking with status: {booking.status}. Only paid or confirmed bookings can be completed.'},
                    status=status.HTTP_400_BAD_REQUEST
                )
            
            # Update status to completed
            booking.status = 'completed'
            booking.save()
            
            print(f"✅ Booking {booking.booking_number} marked as completed by admin")
            
            serializer = BookingSerializer(booking)
            return Response(serializer.data, status=status.HTTP_200_OK)
            
        except Booking.DoesNotExist:
            return Response({'error': 'Booking not found'}, status=status.HTTP_404_NOT_FOUND)
        except Exception as e:
            print(f"❌ Complete booking error: {e}")
            import traceback
            traceback.print_exc()
            return Response({'error': str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

class AgentAvailabilityView(APIView):
    """Get agent availability"""
    permission_classes = [permissions.AllowAny]
    
    def get(self, request, agent_id):
        return Response({"availability": []})

"""
Booking algorithms including availability checking and pricing calculations
"""
from typing import Dict, List, Optional, Tuple
from decimal import Decimal
from datetime import datetime, timedelta
from django.db import transaction
from django.core.cache import cache
from django.utils import timezone
from django.db.models import Q, F
from .models import Booking, Property
import logging
import threading

logger = logging.getLogger(__name__)

# Thread-local storage for concurrency safety
_local = threading.local()


class BookingCalculationEngine:
    """Algorithms for booking cost calculations"""
    
    # Base fees and rates
    BASE_SERVICE_FEE_RATE = Decimal('0.05')  # 5% service fee
    INSURANCE_FEE_RATE = Decimal('0.02')     # 2% insurance fee
    TAX_RATE = Decimal('0.08')               # 8% tax rate
    MINIMUM_SERVICE_FEE = Decimal('50.00')   # Minimum $50 service fee
    
    @classmethod
    def calculate_booking_total(
        cls, 
        property_id: int, 
        booking_duration_hours: int = 2,
        party_size: int = 1,
        add_insurance: bool = True
    ) -> Dict[str, Decimal]:
        """
        Calculate comprehensive booking totals with breakdown
        
        Returns:
            Dict with subtotal, fees, taxes, and total
        """
        try:
            property_obj = Property.objects.get(id=property_id, status='active')
            
            # Base calculations
            base_rate = cls._get_property_hourly_rate(property_obj)
            base_cost = base_rate * Decimal(booking_duration_hours)
            
            # Party size adjustment (extra charge for large groups)
            party_adjustment = cls._calculate_party_size_adjustment(party_size)
            adjusted_base_cost = base_cost * (Decimal('1') + party_adjustment)
            
            # Service fee calculation
            service_fee = max(
                adjusted_base_cost * cls.BASE_SERVICE_FEE_RATE,
                cls.MINIMUM_SERVICE_FEE
            )
            
            # Insurance fee (optional)
            insurance_fee = Decimal('0')
            if add_insurance:
                insurance_fee = adjusted_base_cost * cls.INSURANCE_FEE_RATE
            
            # Subtotal before taxes
            subtotal = adjusted_base_cost + service_fee + insurance_fee
            
            # Tax calculation
            tax_amount = subtotal * cls.TAX_RATE
            
            # Final total
            total_amount = subtotal + tax_amount
            
            return {
                'property_id': property_id,
                'property_name': property_obj.name,
                'base_cost': adjusted_base_cost,
                'service_fee': service_fee,
                'insurance_fee': insurance_fee,
                'subtotal': subtotal,
                'tax_amount': tax_amount,
                'total_amount': total_amount,
                'breakdown': {
                    'hourly_rate': base_rate,
                    'duration_hours': booking_duration_hours,
                    'party_size': party_size,
                    'party_adjustment_rate': party_adjustment,
                }
            }
            
        except Property.DoesNotExist:
            logger.error(f"Property {property_id} not found for booking calculation")
            return cls._get_error_calculation_response(property_id, "Property not found")
        except Exception as e:
            logger.error(f"Error calculating booking total for property {property_id}: {e}")
            return cls._get_error_calculation_response(property_id, str(e))
    
    @classmethod
    def _get_property_hourly_rate(cls, property_obj: Property) -> Decimal:
        """Calculate hourly rate based on property value and type"""
        try:
            # Base hourly rate calculation (simplified)
            # In production, this could be more sophisticated based on property characteristics
            base_rate = property_obj.price / Decimal('100000')  # Base rate per 100k property value
            
            # Minimum and maximum rate bounds
            min_rate = Decimal('100.00')  # Minimum $100/hour
            max_rate = Decimal('2000.00')  # Maximum $2000/hour
            
            # Property type multipliers
            type_multipliers = {
                'house': Decimal('1.0'),
                'apartment': Decimal('0.8'),
                'condo': Decimal('0.9'),
                'townhouse': Decimal('1.1'),
                'villa': Decimal('1.5'),
                'penthouse': Decimal('2.0'),
                'mansion': Decimal('2.5'),
                'estate': Decimal('3.0'),
                'commercial': Decimal('1.2'),
            }
            
            multiplier = type_multipliers.get(property_obj.property_type, Decimal('1.0'))
            adjusted_rate = base_rate * multiplier
            
            # Apply bounds
            return max(min_rate, min(max_rate, adjusted_rate))
            
        except Exception as e:
            logger.error(f"Error calculating hourly rate for property {property_obj.id}: {e}")
            return Decimal('150.00')  # Default fallback rate
    
    @classmethod
    def _calculate_party_size_adjustment(cls, party_size: int) -> Decimal:
        """Calculate party size adjustment rate"""
        if party_size <= 2:
            return Decimal('0')  # No adjustment for small groups
        elif party_size <= 5:
            return Decimal('0.1')  # 10% increase for medium groups
        elif party_size <= 10:
            return Decimal('0.25')  # 25% increase for large groups
        else:
            return Decimal('0.5')  # 50% increase for very large groups
    
    @classmethod
    def _get_error_calculation_response(cls, property_id: int, error_message: str) -> Dict:
        """Return error response for calculation failures"""
        return {
            'property_id': property_id,
            'error': error_message,
            'total_amount': Decimal('0'),
            'subtotal': Decimal('0'),
            'service_fee': Decimal('0'),
            'tax_amount': Decimal('0'),
        }


class AvailabilityChecker:
    """Thread-safe availability checking algorithms"""
    
    @staticmethod
    def check_property_availability(
        property_id: int, 
        requested_datetime: datetime,
        duration_hours: int = 2
    ) -> Dict[str, any]:
        """
        Check if property is available for booking at requested time
        Thread-safe implementation with database-level locking
        """
        try:
            with transaction.atomic():
                # Get property with lock to prevent concurrent modifications
                property_obj = Property.objects.select_for_update().filter(
                    id=property_id,
                    status='active',
                    is_available=True
                ).first()
                
                if not property_obj:
                    return {
                        'available': False,
                        'reason': 'Property not found or inactive',
                        'property_id': property_id
                    }
                
                # Check date/time constraints
                availability_check = AvailabilityChecker._check_datetime_constraints(
                    requested_datetime, duration_hours
                )
                
                if not availability_check['valid']:
                    return {
                        'available': False,
                        'reason': availability_check['reason'],
                        'property_id': property_id
                    }
                
                # Check for conflicting bookings
                end_datetime = requested_datetime + timedelta(hours=duration_hours)
                
                conflicting_bookings = Booking.objects.filter(
                    property_id=property_obj,
                    status__in=['pending', 'paid'],  # Active bookings
                    scheduled_date__lt=end_datetime,
                    scheduled_date__gte=requested_datetime - timedelta(hours=4)  # Buffer time
                ).exists()
                
                if conflicting_bookings:
                    return {
                        'available': False,
                        'reason': 'Time slot already booked',
                        'property_id': property_id,
                        'suggested_times': AvailabilityChecker._get_alternative_times(
                            property_id, requested_datetime, duration_hours
                        )
                    }
                
                # Check property-specific availability rules
                property_availability = AvailabilityChecker._check_property_specific_rules(
                    property_obj, requested_datetime
                )
                
                if not property_availability['available']:
                    return property_availability
                
                return {
                    'available': True,
                    'property_id': property_id,
                    'confirmed_datetime': requested_datetime,
                    'duration_hours': duration_hours,
                    'end_datetime': end_datetime
                }
                
        except Exception as e:
            logger.error(f"Error checking availability for property {property_id}: {e}")
            return {
                'available': False,
                'reason': 'System error during availability check',
                'property_id': property_id,
                'error': str(e)
            }
    
    @staticmethod
    def _check_datetime_constraints(requested_datetime: datetime, duration_hours: int) -> Dict:
        """Validate datetime constraints"""
        now = timezone.now()
        
        # Must be at least 2 hours in advance
        min_advance_time = now + timedelta(hours=2)
        if requested_datetime < min_advance_time:
            return {
                'valid': False,
                'reason': 'Booking must be made at least 2 hours in advance'
            }
        
        # Cannot book more than 90 days in advance
        max_advance_time = now + timedelta(days=90)
        if requested_datetime > max_advance_time:
            return {
                'valid': False,
                'reason': 'Cannot book more than 90 days in advance'
            }
        
        # Duration constraints
        if duration_hours < 1 or duration_hours > 8:
            return {
                'valid': False,
                'reason': 'Duration must be between 1 and 8 hours'
            }
        
        # Business hours constraint (9 AM to 6 PM)
        if requested_datetime.hour < 9 or requested_datetime.hour >= 18:
            return {
                'valid': False,
                'reason': 'Bookings only available between 9 AM and 6 PM'
            }
        
        return {'valid': True}
    
    @staticmethod
    def _check_property_specific_rules(property_obj: Property, requested_datetime: datetime) -> Dict:
        """Check property-specific availability rules"""
        try:
            # Check if property has specific availability windows
            if hasattr(property_obj, 'available_from') and property_obj.available_from:
                if requested_datetime.date() < property_obj.available_from:
                    return {
                        'available': False,
                        'reason': f'Property available from {property_obj.available_from}',
                        'property_id': property_obj.id
                    }
            
            if hasattr(property_obj, 'available_until') and property_obj.available_until:
                if requested_datetime.date() > property_obj.available_until:
                    return {
                        'available': False,
                        'reason': f'Property available until {property_obj.available_until}',
                        'property_id': property_obj.id
                    }
            
            # Weekend restrictions for some property types
            if property_obj.property_type == 'commercial' and requested_datetime.weekday() >= 5:  # Saturday/Sunday
                return {
                    'available': False,
                    'reason': 'Commercial properties not available on weekends',
                    'property_id': property_obj.id
                }
            
            return {
                'available': True,
                'property_id': property_obj.id
            }
            
        except Exception as e:
            logger.error(f"Error checking property-specific rules for {property_obj.id}: {e}")
            return {
                'available': True,  # Default to available if check fails
                'property_id': property_obj.id
            }
    
    @staticmethod
    def _get_alternative_times(
        property_id: int, 
        requested_datetime: datetime, 
        duration_hours: int
    ) -> List[datetime]:
        """Get alternative available time slots"""
        try:
            alternatives = []
            base_date = requested_datetime.date()
            
            # Check next 7 days for alternatives
            for day_offset in range(7):
                check_date = base_date + timedelta(days=day_offset)
                
                # Check hourly slots from 9 AM to 6 PM
                for hour in range(9, 18 - duration_hours + 1):
                    alternative_datetime = datetime.combine(
                        check_date, 
                        datetime.min.time().replace(hour=hour)
                    )
                    alternative_datetime = timezone.make_aware(alternative_datetime)
                    
                    # Quick availability check
                    availability = AvailabilityChecker.check_property_availability(
                        property_id, alternative_datetime, duration_hours
                    )
                    
                    if availability['available']:
                        alternatives.append(alternative_datetime)
                        
                        if len(alternatives) >= 5:  # Limit to 5 alternatives
                            return alternatives
            
            return alternatives
            
        except Exception as e:
            logger.error(f"Error getting alternative times for property {property_id}: {e}")
            return []


class BookingStatusManager:
    """Algorithms for managing booking status transitions"""
    
    @staticmethod
    def update_booking_status(booking_id: int, new_status: str, reason: str = "") -> Dict:
        """
        Safely update booking status with business logic validation
        """
        try:
            with transaction.atomic():
                booking = Booking.objects.select_for_update().get(id=booking_id)
                old_status = booking.status
                
                # Validate status transition
                valid_transition = BookingStatusManager._validate_status_transition(
                    old_status, new_status
                )
                
                if not valid_transition['valid']:
                    return {
                        'success': False,
                        'reason': valid_transition['reason'],
                        'booking_id': booking_id
                    }
                
                # Update booking status
                booking.update_status(new_status, reason)
                
                # Handle side effects of status change
                BookingStatusManager._handle_status_change_effects(
                    booking, old_status, new_status
                )
                
                return {
                    'success': True,
                    'booking_id': booking_id,
                    'old_status': old_status,
                    'new_status': new_status,
                    'updated_at': booking.updated_at
                }
                
        except Booking.DoesNotExist:
            return {
                'success': False,
                'reason': 'Booking not found',
                'booking_id': booking_id
            }
        except Exception as e:
            logger.error(f"Error updating booking status {booking_id}: {e}")
            return {
                'success': False,
                'reason': str(e),
                'booking_id': booking_id
            }
    
    @staticmethod
    def _validate_status_transition(old_status: str, new_status: str) -> Dict:
        """Validate if status transition is allowed"""
        # Define valid transitions
        valid_transitions = {
            'pending': ['paid', 'canceled'],
            'paid': ['canceled'],  # Only allow cancellation of paid bookings
            'canceled': []  # Cannot change from canceled
        }
        
        if new_status in valid_transitions.get(old_status, []):
            return {'valid': True}
        else:
            return {
                'valid': False,
                'reason': f'Invalid status transition from {old_status} to {new_status}'
            }
    
    @staticmethod
    def _handle_status_change_effects(booking: Booking, old_status: str, new_status: str):
        """Handle side effects of booking status changes"""
        try:
            # When booking is paid, increment property inquiry count
            if new_status == 'paid' and old_status == 'pending':
                booking.property_id.increment_inquiry_count()
            
            # When booking is canceled, handle refunds if necessary
            if new_status == 'canceled':
                BookingStatusManager._handle_booking_cancellation(booking)
            
            # Log the status change
            from users.models import UserActivity
            UserActivity.objects.create(
                user=booking.user_id,
                action='booking_status_change',
                description=f'Booking {booking.booking_number} status changed to {new_status}',
                ip_address='127.0.0.1',  # This should be from request context
                metadata={
                    'booking_id': booking.id,
                    'old_status': old_status,
                    'new_status': new_status
                }
            )
            
        except Exception as e:
            logger.error(f"Error handling status change effects: {e}")
    
    @staticmethod
    def _handle_booking_cancellation(booking: Booking):
        """Handle booking cancellation logic"""
        try:
            # Check if refund is applicable
            if booking.scheduled_date and booking.can_cancel():
                # Mark for refund processing
                # This would integrate with payment processor refund APIs
                logger.info(f"Booking {booking.booking_number} marked for refund processing")
            
        except Exception as e:
            logger.error(f"Error handling booking cancellation: {e}")


# Utility functions
def calculate_booking_total_wrapper(property_id: int, **kwargs) -> Dict:
    """Wrapper function for booking total calculation"""
    return BookingCalculationEngine.calculate_booking_total(property_id, **kwargs)


def check_availability_wrapper(property_id: int, requested_datetime: datetime, **kwargs) -> Dict:
    """Wrapper function for availability checking"""
    return AvailabilityChecker.check_property_availability(property_id, requested_datetime, **kwargs)
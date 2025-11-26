import os
import sys
import django

# Add the django_backend directory to the path
sys.path.insert(0, os.path.join(os.path.dirname(__file__), 'django_backend'))

# Setup Django
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'luxury_real_estate.settings')
django.setup()

from bookings.models import Booking
from properties.models import Property
from users.models import User

print('Testing database state...')
print(f'Properties: {Property.objects.count()}')
print(f'Users: {User.objects.count()}')
print(f'Bookings: {Booking.objects.count()}')

p = Property.objects.first()
u = User.objects.first()

if p and u:
    print(f'\nProperty ID: {p.id} (type: {type(p.id).__name__})')
    print(f'User ID: {u.id} (type: {type(u.id).__name__})')
    print(f'Property: {p.name}')
    print(f'User: {u.username}')
    
    # Test creating a booking
    print('\nTesting booking creation...')
    from datetime import datetime, timedelta
    
    booking_data = {
        'user_id': u,
        'property_id': p,
        'scheduled_date': datetime.now() + timedelta(days=1),
        'party_size': 3,
        'contact_name': 'Mazaharul Islam',
        'contact_email': 'user@example.com',
        'contact_phone': '+8801307842696',
        'total_amount': p.price,
        'special_requests': 'Test booking'
    }
    
    try:
        booking = Booking.objects.create(**booking_data)
        print(f'✅ Booking created successfully! ID: {booking.id}, Number: {booking.booking_number}')
    except Exception as e:
        print(f'❌ Error creating booking: {e}')
else:
    print('❌ Missing properties or users in database!')

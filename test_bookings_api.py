import os
import django
import sys

# Setup Django
sys.path.insert(0, r'C:\Users\Mazaharul\Desktop\Luxury Real Estate Platform\django_backend')
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'luxury_real_estate.settings')
django.setup()

from users.models import User
from bookings.models import Booking
from bookings.serializers import BookingSerializer

# Get Alice
alice = User.objects.filter(first_name='Alice').first()
if not alice:
    print("❌ Alice not found!")
    exit(1)

print(f"✅ Found Alice: {alice.username} ({alice.email})")

# Get her bookings
bookings = Booking.objects.filter(user_id=alice).select_related('property_id')
print(f"\n📊 Alice has {bookings.count()} bookings")

if bookings.exists():
    print("\n📝 Booking details:")
    for booking in bookings[:3]:
        # Serialize the booking
        serializer = BookingSerializer(booking)
        data = serializer.data
        
        print(f"\n  Booking #{data.get('booking_number', 'N/A')}:")
        print(f"  - Property ID: {data.get('property_id', 'N/A')}")
        print(f"  - Property Name: {data.get('property_name', 'N/A')}")
        print(f"  - Property Location: {data.get('property_location', 'N/A')}")
        print(f"  - Status: {data.get('status', 'N/A')}")
        print(f"  - Date: {data.get('scheduled_date', 'N/A')}")
        print(f"  - Amount: {data.get('total_amount', 'N/A')}")
        print(f"  - User Name: {data.get('user_name', 'N/A')}")
        print(f"  - User Email: {data.get('user_email', 'N/A')}")
        
else:
    print("\n⚠️  No bookings found for Alice")

# Also check total bookings
total = Booking.objects.count()
print(f"\n📊 Total bookings in database: {total}")

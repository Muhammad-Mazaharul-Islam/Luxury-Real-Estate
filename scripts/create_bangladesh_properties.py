"""
Create sample properties with Bangladesh locations and BDT currency
Run from django_backend directory: python ../scripts/create_bangladesh_properties.py
"""
import os
import sys
import django
import random
from decimal import Decimal

# Setup Django
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)) + '/../django_backend')
os.environ.setdefault('DJANGO_SECRET_KEY', 'django-insecure-test-key')
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'luxury_real_estate.settings')
django.setup()

from properties.models import Property, PropertyCategory
from users.models import User

# Bangladesh locations with divisions and popular areas
BANGLADESH_LOCATIONS = [
    # Dhaka Division
    {'city': 'Dhaka', 'state': 'Dhaka Division', 'area': 'Gulshan', 'zip': '1212'},
    {'city': 'Dhaka', 'state': 'Dhaka Division', 'area': 'Banani', 'zip': '1213'},
    {'city': 'Dhaka', 'state': 'Dhaka Division', 'area': 'Dhanmondi', 'zip': '1209'},
    {'city': 'Dhaka', 'state': 'Dhaka Division', 'area': 'Uttara', 'zip': '1230'},
    {'city': 'Dhaka', 'state': 'Dhaka Division', 'area': 'Bashundhara', 'zip': '1229'},
    {'city': 'Dhaka', 'state': 'Dhaka Division', 'area': 'Baridhara', 'zip': '1212'},
    {'city': 'Dhaka', 'state': 'Dhaka Division', 'area': 'Mirpur DOHS', 'zip': '1216'},
    
    # Chattogram Division
    {'city': 'Chittagong', 'state': 'Chattogram Division', 'area': 'Panchlaish', 'zip': '4100'},
    {'city': 'Chittagong', 'state': 'Chattogram Division', 'area': 'Khulshi', 'zip': '4225'},
    {'city': 'Chittagong', 'state': 'Chattogram Division', 'area': 'Agrabad', 'zip': '4100'},
    {'city': 'Chittagong', 'state': 'Chattogram Division', 'area': 'Nasirabad', 'zip': '4220'},
    
    # Sylhet Division
    {'city': 'Sylhet', 'state': 'Sylhet Division', 'area': 'Zindabazar', 'zip': '3100'},
    {'city': 'Sylhet', 'state': 'Sylhet Division', 'area': 'Ambarkhana', 'zip': '3100'},
    
    # Rajshahi Division
    {'city': 'Rajshahi', 'state': 'Rajshahi Division', 'area': 'Shaheb Bazar', 'zip': '6100'},
    
    # Khulna Division
    {'city': 'Khulna', 'state': 'Khulna Division', 'area': 'Sonadanga', 'zip': '9100'},
]

# Realistic BDT prices for luxury properties
PRICE_RANGES = {
    'apartment': (4500000, 35000000),  # 45 Lakh to 3.5 Crore BDT
    'house': (8000000, 80000000),      # 80 Lakh to 8 Crore BDT
    'condo': (6000000, 45000000),      # 60 Lakh to 4.5 Crore BDT
    'villa': (15000000, 150000000),    # 1.5 Crore to 15 Crore BDT
    'penthouse': (25000000, 100000000),  # 2.5 Crore to 10 Crore BDT
    'townhouse': (7000000, 35000000),  # 70 Lakh to 3.5 Crore BDT
}

# Bangladesh-appropriate amenities
AMENITIES = [
    ['Generator Backup', 'Security Guard', 'CCTV', 'Car Parking', 'Lift'],
    ['Swimming Pool', 'Gym', 'Rooftop Garden', 'Community Hall', 'Children Play Area'],
    ['24/7 Water Supply', 'Gas Connection', 'Intercom', 'Fire Safety', 'Waste Management'],
    ['Central AC', 'Modular Kitchen', 'Prayer Room', 'Servant Room', 'Store Room'],
    ['Wide Balcony', 'Natural Light', 'Ventilation', 'Marble Flooring', 'Wooden Doors'],
]

def create_properties():
    """Create sample properties with Bangladesh locations and BDT prices"""
    print("\n" + "="*70)
    print("CREATING BANGLADESH LUXURY REAL ESTATE PROPERTIES")
    print("="*70 + "\n")
    
    # Get agents
    agents = list(User.objects.filter(role='agent'))
    if not agents:
        print("⚠️ No agents found. Please run setup_test_users.py first!")
        return
    
    # Create categories if they don't exist
    categories_to_create = ['Residential', 'Apartment', 'House', 'Villa', 'Penthouse']
    for cat_name in categories_to_create:
        PropertyCategory.objects.get_or_create(
            name=cat_name,
            defaults={'description': f'{cat_name} properties in Bangladesh'}
        )
    
    categories = list(PropertyCategory.objects.all())
    
    properties_created = 0
    
    # Create 20 sample properties
    for i in range(20):
        location = random.choice(BANGLADESH_LOCATIONS)
        property_type = random.choice(['apartment', 'house', 'condo', 'villa', 'penthouse', 'townhouse'])
        agent = random.choice(agents)
        category = random.choice(categories)
        
        # Generate realistic property details
        bedrooms = random.randint(2, 6)
        bathrooms = random.randint(2, bedrooms + 1)
        square_feet = random.randint(1200, 5000)
        
        # Price based on property type and size
        min_price, max_price = PRICE_RANGES.get(property_type, (5000000, 50000000))
        price = random.randint(min_price, max_price)
        price = Decimal(str(price))
        
        # Random amenities
        amenities = random.choice(AMENITIES) + random.sample(random.choice(AMENITIES), 2)
        
        # Generate unique slug
        import time
        timestamp = str(int(time.time() * 1000))  # milliseconds
        slug_base = f"{property_type}-{location['area']}-{location['city']}".lower().replace(' ', '-')
        unique_slug = f"{slug_base}-{timestamp}"
        
        # Create property
        property_obj = Property.objects.create(
            name=f"Luxury {property_type.title()} in {location['area']}, {location['city']}",
            slug=unique_slug,
            description=f"Beautiful {bedrooms} bedroom {property_type} with modern amenities in the prime location of {location['area']}, {location['city']}. Features include {', '.join(amenities[:3])} and more. Perfect for families looking for comfortable living in a secure environment.",
            location=f"{location['area']}, {location['city']}, {location['state']}",
            address=f"Plot {random.randint(1, 500)}, Road {random.randint(1, 50)}, {location['area']}",
            city=location['city'],
            state=location['state'],
            zip_code=location['zip'],
            country='Bangladesh',
            price=price,
            currency='BDT',
            property_type=property_type,
            bedrooms=bedrooms,
            bathrooms=Decimal(str(bathrooms)),
            square_feet=square_feet,
            lot_size=square_feet + random.randint(200, 1000),
            year_built=random.randint(2015, 2024),
            floors=random.randint(1, 3),
            amenities=amenities,
            status='active',
            is_available=random.choice([True, True, True, False]),  # 75% available
            category=category,
            agent=agent,
            inquiry_count=random.randint(0, 30)
        )
        
        properties_created += 1
        
        # Format price in BDT
        price_formatted = f"৳{price:,.0f}"
        if price >= 10000000:  # 1 Crore = 10 Million
            crore = price / 10000000
            price_formatted = f"৳{crore:.2f} Crore"
        elif price >= 100000:  # 1 Lakh = 100 Thousand
            lakh = price / 100000
            price_formatted = f"৳{lakh:.2f} Lakh"
        
        print(f"✓ Created: {property_obj.name}")
        print(f"  Price: {price_formatted} | {bedrooms}BR/{bathrooms}BA | {square_feet} sqft")
        print(f"  Location: {location['area']}, {location['city']}")
        print()
    
    print("="*70)
    print(f"✅ Successfully created {properties_created} properties!")
    print("="*70)
    print("\n📊 Property Summary:")
    print(f"  Total Properties: {Property.objects.count()}")
    print(f"  Available: {Property.objects.filter(is_available=True).count()}")
    print(f"  Price Range: ৳45 Lakh to ৳15 Crore BDT")
    print(f"  Locations: {len(set([p.city for p in Property.objects.all()]))} cities across Bangladesh")
    print("\n" + "="*70 + "\n")

if __name__ == '__main__':
    create_properties()

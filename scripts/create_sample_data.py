import os
import django
from decimal import Decimal

# Setup Django
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'luxury_real_estate.settings')
django.setup()

from django.contrib.auth import get_user_model
from properties.models import Property, PropertyImage
from users.models import UserProfile

User = get_user_model()

def create_sample_data():
    print("Creating sample data...")
    
    # Create sample users
    agent_user, created = User.objects.get_or_create(
        username='john_agent',
        defaults={
            'email': 'john@luxuryrealestate.com',
            'first_name': 'John',
            'last_name': 'Smith',
            'role': 'agent',
            'is_verified': True,
            'license_number': 'RE12345',
            'company_name': 'Luxury Properties Inc',
            'years_experience': 8,
            'phone_number': '+1234567890'
        }
    )
    if created:
        agent_user.set_password('agent123')
        agent_user.save()
        UserProfile.objects.create(
            user=agent_user,
            city='New York',
            state='NY',
            occupation='Real Estate Agent'
        )
        print(f"Created agent: {agent_user.username}")
    
    regular_user, created = User.objects.get_or_create(
        username='jane_doe',
        defaults={
            'email': 'jane@example.com',
            'first_name': 'Jane',
            'last_name': 'Doe',
            'role': 'user',
            'is_verified': True,
            'phone_number': '+1987654321'
        }
    )
    if created:
        regular_user.set_password('user123')
        regular_user.save()
        UserProfile.objects.create(
            user=regular_user,
            city='Los Angeles',
            state='CA',
            occupation='Software Engineer',
            annual_income=120000
        )
        print(f"Created user: {regular_user.username}")
    
    # Create sample properties
    properties_data = [
        {
            'name': 'Luxury Manhattan Penthouse',
            'description': 'Stunning 3-bedroom penthouse in the heart of Manhattan with panoramic city views, modern amenities, and premium finishes.',
            'property_type': 'penthouse',
            'price': Decimal('4500000.00'),
            'bedrooms': 3,
            'bathrooms': Decimal('3.5'),
            'square_feet': 2500,
            'address': '123 Park Avenue',
            'city': 'New York',
            'state': 'NY',
            'zip_code': '10001',
            'features': ['City View', 'Hardwood Floors', 'Modern Kitchen', 'Walk-in Closet', 'Balcony'],
            'amenities': ['Concierge', 'Gym', 'Rooftop Deck', 'Valet Parking'],
            'agent': agent_user,
            'year_built': 2018
        },
        {
            'name': 'Beverly Hills Modern Villa',
            'description': 'Contemporary 5-bedroom villa in prestigious Beverly Hills with pool, spa, and entertainment areas.',
            'property_type': 'villa',
            'price': Decimal('8900000.00'),
            'bedrooms': 5,
            'bathrooms': Decimal('6.0'),
            'square_feet': 4200,
            'lot_size': 12000,
            'address': '456 Rodeo Drive',
            'city': 'Beverly Hills',
            'state': 'CA',
            'zip_code': '90210',
            'features': ['Pool', 'Spa', 'Wine Cellar', 'Home Theater', 'Gourmet Kitchen'],
            'amenities': ['Security Gate', 'Landscaped Gardens', 'Guest House'],
            'agent': agent_user,
            'year_built': 2020
        },
        {
            'name': 'Miami Beach Oceanfront Condo',
            'description': 'Luxurious 2-bedroom oceanfront condominium with direct beach access and resort-style amenities.',
            'property_type': 'condo',
            'price': Decimal('2800000.00'),
            'bedrooms': 2,
            'bathrooms': Decimal('2.0'),
            'square_feet': 1800,
            'address': '789 Ocean Drive',
            'city': 'Miami Beach',
            'state': 'FL',
            'zip_code': '33139',
            'features': ['Ocean View', 'Beach Access', 'Floor-to-Ceiling Windows', 'Marble Bathrooms'],
            'amenities': ['Beach Club', 'Spa', 'Fitness Center', 'Valet Parking'],
            'agent': agent_user,
            'year_built': 2019
        }
    ]
    
    for prop_data in properties_data:
        property_obj, created = Property.objects.get_or_create(
            name=prop_data['name'],
            defaults=prop_data
        )
        if created:
            print(f"Created property: {property_obj.name}")
    
    print("Sample data creation completed!")
    print("\nLogin credentials:")
    print("Admin - Username: admin, Password: admin123")
    print("Agent - Username: john_agent, Password: agent123")
    print("User - Username: jane_doe, Password: user123")
    print("\nDjango Admin: http://127.0.0.1:8000/admin/")
    print("API Base URL: http://127.0.0.1:8000/api/")

if __name__ == '__main__':
    create_sample_data()
"""
Django management command to set up the database with initial data
"""
from django.core.management.base import BaseCommand, CommandError
from django.contrib.auth import get_user_model
from django.db import transaction
from decimal import Decimal
from datetime import datetime, timedelta
from django.utils import timezone
import random

from properties.models import Category, Property
from bookings.models import Booking
from payments.models import Payment

User = get_user_model()


class Command(BaseCommand):
    """
    Management command to seed the database with initial data
    Usage: python manage.py seed_database
    """
    help = 'Seed the database with initial data for development and testing'

    def add_arguments(self, parser):
        parser.add_argument(
            '--clear',
            action='store_true',
            help='Clear existing data before seeding',
        )
        parser.add_argument(
            '--users',
            type=int,
            default=20,
            help='Number of users to create (default: 20)',
        )
        parser.add_argument(
            '--properties',
            type=int,
            default=50,
            help='Number of properties to create (default: 50)',
        )
        parser.add_argument(
            '--bookings',
            type=int,
            default=100,
            help='Number of bookings to create (default: 100)',
        )

    def handle(self, *args, **options):
        """Main command handler"""
        self.stdout.write(self.style.SUCCESS('Starting database seeding...'))
        
        try:
            with transaction.atomic():
                if options['clear']:
                    self.clear_data()
                
                # Create data in order
                self.create_admin_user()
                self.create_categories()
                self.create_users(options['users'])
                self.create_properties(options['properties'])
                self.create_bookings(options['bookings'])
                
                self.stdout.write(
                    self.style.SUCCESS('Database seeding completed successfully!')
                )
                
        except Exception as e:
            self.stdout.write(
                self.style.ERROR(f'Error during seeding: {str(e)}')
            )
            raise CommandError(f'Seeding failed: {str(e)}')

    def clear_data(self):
        """Clear existing data"""
        self.stdout.write('Clearing existing data...')
        
        Payment.objects.all().delete()
        Booking.objects.all().delete()
        Property.objects.all().delete()
        Category.objects.all().delete()
        User.objects.filter(is_superuser=False).delete()
        
        self.stdout.write(self.style.WARNING('Existing data cleared'))

    def create_admin_user(self):
        """Create admin user if not exists"""
        if not User.objects.filter(is_superuser=True).exists():
            admin = User.objects.create_superuser(
                email='admin@luxuryrealestate.com',
                password='admin123',
                first_name='Admin',
                last_name='User'
            )
            admin.role = 'admin'
            admin.is_verified = True
            admin.save()
            
            self.stdout.write(
                self.style.SUCCESS('Created admin user: admin@luxuryrealestate.com / admin123')
            )

    def create_categories(self):
        """Create property categories with hierarchical structure"""
        self.stdout.write('Creating categories...')
        
        categories_data = [
            # Root categories
            {'name': 'Residential', 'parent': None, 'description': 'Residential properties for living'},
            {'name': 'Commercial', 'parent': None, 'description': 'Commercial properties for business'},
            {'name': 'Industrial', 'parent': None, 'description': 'Industrial properties and warehouses'},
            {'name': 'Land', 'parent': None, 'description': 'Raw land and plots'},
            
            # Residential subcategories
            {'name': 'Houses', 'parent': 'Residential', 'description': 'Single family houses'},
            {'name': 'Apartments', 'parent': 'Residential', 'description': 'Apartment units'},
            {'name': 'Condominiums', 'parent': 'Residential', 'description': 'Condominium units'},
            {'name': 'Townhouses', 'parent': 'Residential', 'description': 'Townhouse properties'},
            {'name': 'Luxury Estates', 'parent': 'Residential', 'description': 'High-end luxury properties'},
            
            # House subtypes
            {'name': 'Single Family', 'parent': 'Houses', 'description': 'Detached single family homes'},
            {'name': 'Multi Family', 'parent': 'Houses', 'description': 'Multi-family housing'},
            {'name': 'Villas', 'parent': 'Houses', 'description': 'Luxury villas'},
            {'name': 'Mansions', 'parent': 'Houses', 'description': 'Large luxury mansions'},
            
            # Apartment subtypes
            {'name': 'Studio', 'parent': 'Apartments', 'description': 'Studio apartments'},
            {'name': 'One Bedroom', 'parent': 'Apartments', 'description': 'One bedroom apartments'},
            {'name': 'Two Bedroom', 'parent': 'Apartments', 'description': 'Two bedroom apartments'},
            {'name': 'Three Bedroom', 'parent': 'Apartments', 'description': 'Three bedroom apartments'},
            {'name': 'Penthouse', 'parent': 'Apartments', 'description': 'Luxury penthouses'},
            
            # Commercial subcategories
            {'name': 'Office Space', 'parent': 'Commercial', 'description': 'Office buildings and spaces'},
            {'name': 'Retail', 'parent': 'Commercial', 'description': 'Retail stores and shopping centers'},
            {'name': 'Restaurants', 'parent': 'Commercial', 'description': 'Restaurant and food service properties'},
            {'name': 'Hotels', 'parent': 'Commercial', 'description': 'Hotels and hospitality properties'},
            {'name': 'Mixed Use', 'parent': 'Commercial', 'description': 'Mixed-use developments'},
        ]
        
        created_categories = {}
        
        # Create categories in order (parents first)
        for category_data in categories_data:
            parent_name = category_data['parent']
            parent = created_categories.get(parent_name) if parent_name else None
            
            category = Category.objects.create(
                name=category_data['name'],
                description=category_data['description'],
                parent=parent
            )
            
            created_categories[category.name] = category
        
        self.stdout.write(
            self.style.SUCCESS(f'Created {len(categories_data)} categories')
        )

    def create_users(self, count):
        """Create test users"""
        self.stdout.write(f'Creating {count} users...')
        
        # Predefined agent users
        agents_data = [
            {'email': 'agent1@luxuryrealestate.com', 'first_name': 'John', 'last_name': 'Smith', 'phone': '+1234567890'},
            {'email': 'agent2@luxuryrealestate.com', 'first_name': 'Sarah', 'last_name': 'Johnson', 'phone': '+1234567891'},
            {'email': 'agent3@luxuryrealestate.com', 'first_name': 'Michael', 'last_name': 'Brown', 'phone': '+1234567892'},
            {'email': 'agent4@luxuryrealestate.com', 'first_name': 'Emily', 'last_name': 'Davis', 'phone': '+1234567893'},
            {'email': 'agent5@luxuryrealestate.com', 'first_name': 'David', 'last_name': 'Wilson', 'phone': '+1234567894'},
        ]
        
        # Create agents
        agents = []
        for agent_data in agents_data:
            agent = User.objects.create_user(
                email=agent_data['email'],
                password='password123',
                first_name=agent_data['first_name'],
                last_name=agent_data['last_name'],
                phone_number=agent_data['phone'],
                role='agent',
                is_verified=True
            )
            agents.append(agent)
        
        # Create regular users
        first_names = ['James', 'Mary', 'Robert', 'Patricia', 'Jennifer', 'Michael', 'Linda', 'William', 'Elizabeth', 'David']
        last_names = ['Smith', 'Johnson', 'Williams', 'Brown', 'Jones', 'Garcia', 'Miller', 'Davis', 'Rodriguez', 'Martinez']
        
        users_created = len(agents)
        for i in range(count - len(agents)):
            first_name = random.choice(first_names)
            last_name = random.choice(last_names)
            email = f'user{i+1}@example.com'
            
            User.objects.create_user(
                email=email,
                password='password123',
                first_name=first_name,
                last_name=last_name,
                phone_number=f'+123456{7000+i}',
                role='user',
                is_verified=random.choice([True, False])
            )
            users_created += 1
        
        self.stdout.write(
            self.style.SUCCESS(f'Created {users_created} users (including {len(agents)} agents)')
        )

    def create_properties(self, count):
        """Create test properties"""
        self.stdout.write(f'Creating {count} properties...')
        
        # Get categories and agents
        categories = list(Category.objects.filter(children__isnull=True))  # Leaf categories only
        agents = list(User.objects.filter(role='agent'))
        
        if not categories:
            raise CommandError('No categories found. Please create categories first.')
        
        if not agents:
            raise CommandError('No agents found. Please create agent users first.')
        
        property_types = ['house', 'apartment', 'condo', 'townhouse', 'villa', 'penthouse', 'mansion', 'commercial']
        locations = [
            'Downtown Manhattan, NY',
            'Beverly Hills, CA',
            'Miami Beach, FL',
            'Chicago Loop, IL',
            'Boston Back Bay, MA',
            'San Francisco SOMA, CA',
            'Seattle Capitol Hill, WA',
            'Austin Downtown, TX',
            'Denver LoDo, CO',
            'Phoenix Scottsdale, AZ'
        ]
        
        amenities_list = [
            'Swimming Pool,Gym,Parking,Balcony,Garden',
            'Concierge,Doorman,Rooftop,City View,Modern Kitchen',
            'Beach Access,Ocean View,Private Dock,Spa,Wine Cellar',
            'Smart Home,Solar Panels,Electric Car Charging,Home Theater',
            'Guest House,Tennis Court,Library,Fireplace,Walk-in Closet',
            'High Ceilings,Hardwood Floors,Granite Counters,Stainless Appliances',
            'Washer Dryer,Central Air,Storage,Elevator Access,Pet Friendly'
        ]
        
        for i in range(count):
            category = random.choice(categories)
            agent = random.choice(agents)
            
            # Generate realistic property data
            bedrooms = random.randint(1, 6)
            bathrooms = random.randint(1, bedrooms + 1)
            square_footage = random.randint(800, 8000)
            base_price = random.randint(200000, 5000000)
            
            property_obj = Property.objects.create(
                name=f'Luxury {category.name} #{i+1}',
                description=f'Beautiful {bedrooms} bedroom, {bathrooms} bathroom {category.name.lower()} in a prime location. Features modern amenities and stunning views.',
                location=random.choice(locations),
                price=Decimal(str(base_price)),
                property_type=random.choice(property_types),
                bedrooms=bedrooms,
                bathrooms=bathrooms,
                square_footage=square_footage,
                amenities=random.choice(amenities_list),
                status='active',
                is_available=random.choice([True, True, True, False]),  # 75% available
                category=category,
                agent=agent,
                inquiry_count=random.randint(0, 50)
            )
        
        self.stdout.write(
            self.style.SUCCESS(f'Created {count} properties')
        )

    def create_bookings(self, count):
        """Create test bookings"""
        self.stdout.write(f'Creating {count} bookings...')
        
        # Get users and properties
        users = list(User.objects.filter(role='user'))
        properties = list(Property.objects.filter(status='active'))
        
        if not users:
            self.stdout.write(self.style.WARNING('No regular users found. Skipping booking creation.'))
            return
        
        if not properties:
            self.stdout.write(self.style.WARNING('No properties found. Skipping booking creation.'))
            return
        
        statuses = ['pending', 'paid', 'canceled']
        status_weights = [0.3, 0.6, 0.1]  # 30% pending, 60% paid, 10% canceled
        
        for i in range(count):
            user = random.choice(users)
            property_obj = random.choice(properties)
            
            # Generate random booking date (last 30 days to next 90 days)
            base_date = timezone.now()
            random_days = random.randint(-30, 90)
            scheduled_date = base_date + timedelta(days=random_days, hours=random.randint(9, 17))
            
            # Generate booking details
            duration_hours = random.randint(2, 8)
            party_size = random.randint(1, 10)
            total_amount = Decimal(str(random.randint(500, 5000)))
            subtotal = total_amount * Decimal('0.9')  # Assume 10% fees/taxes
            
            status = random.choices(statuses, weights=status_weights)[0]
            
            booking = Booking.objects.create(
                user_id=user,
                property_id=property_obj,
                scheduled_date=scheduled_date,
                duration_hours=duration_hours,
                party_size=party_size,
                total_amount=total_amount,
                subtotal=subtotal,
                status=status,
                notes=f'Booking for {party_size} people for {duration_hours} hours'
            )
            
            # Create payment for paid bookings
            if status == 'paid':
                provider = random.choice(['stripe', 'bkash'])
                Payment.objects.create(
                    booking_id=booking,
                    provider=provider,
                    transaction_id=f'{provider}_{random.randint(100000, 999999)}',
                    amount=total_amount,
                    status='paid',
                    raw_response={'status': 'succeeded', 'test_data': True}
                )
        
        self.stdout.write(
            self.style.SUCCESS(f'Created {count} bookings with associated payments')
        )
        
        # Print summary
        self.print_summary()

    def print_summary(self):
        """Print summary of created data"""
        self.stdout.write('\n' + '='*50)
        self.stdout.write(self.style.SUCCESS('DATABASE SEEDING SUMMARY'))
        self.stdout.write('='*50)
        
        # Users summary
        total_users = User.objects.count()
        admin_count = User.objects.filter(role='admin').count()
        agent_count = User.objects.filter(role='agent').count()
        user_count = User.objects.filter(role='user').count()
        
        self.stdout.write(f'Users: {total_users} total')
        self.stdout.write(f'  - Admins: {admin_count}')
        self.stdout.write(f'  - Agents: {agent_count}')
        self.stdout.write(f'  - Regular Users: {user_count}')
        
        # Categories summary
        total_categories = Category.objects.count()
        root_categories = Category.objects.filter(parent__isnull=True).count()
        
        self.stdout.write(f'Categories: {total_categories} total ({root_categories} root categories)')
        
        # Properties summary
        total_properties = Property.objects.count()
        active_properties = Property.objects.filter(status='active').count()
        available_properties = Property.objects.filter(is_available=True).count()
        
        self.stdout.write(f'Properties: {total_properties} total')
        self.stdout.write(f'  - Active: {active_properties}')
        self.stdout.write(f'  - Available: {available_properties}')
        
        # Bookings summary
        total_bookings = Booking.objects.count()
        pending_bookings = Booking.objects.filter(status='pending').count()
        paid_bookings = Booking.objects.filter(status='paid').count()
        canceled_bookings = Booking.objects.filter(status='canceled').count()
        
        self.stdout.write(f'Bookings: {total_bookings} total')
        self.stdout.write(f'  - Pending: {pending_bookings}')
        self.stdout.write(f'  - Paid: {paid_bookings}')
        self.stdout.write(f'  - Canceled: {canceled_bookings}')
        
        # Payments summary
        total_payments = Payment.objects.count()
        successful_payments = Payment.objects.filter(status='paid').count()
        
        self.stdout.write(f'Payments: {total_payments} total ({successful_payments} successful)')
        
        self.stdout.write('\n' + self.style.SUCCESS('Login credentials:'))
        self.stdout.write('Admin: admin@luxuryrealestate.com / admin123')
        self.stdout.write('Agent: agent1@luxuryrealestate.com / password123')
        self.stdout.write('User: user1@example.com / password123')
        self.stdout.write('='*50 + '\n')
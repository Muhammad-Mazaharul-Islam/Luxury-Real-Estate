"""
Setup test users for authentication testing
Run from django_backend directory: python ../scripts/setup_test_users.py
"""
import os
import sys
import django

# Setup Django
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)) + '/../django_backend')
os.environ.setdefault('DJANGO_SECRET_KEY', 'django-insecure-test-key')
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'luxury_real_estate.settings')
django.setup()

from users.models import User

def setup_users():
    """Create or reset test users with known passwords"""
    print("\n" + "="*60)
    print("SETTING UP TEST USERS FOR AUTHENTICATION")
    print("="*60 + "\n")
    
    # Admin user
    admin_email = 'admin@luxuryrealestate.com'
    admin, created = User.objects.get_or_create(
        email=admin_email,
        defaults={
            'username': 'admin',
            'first_name': 'Admin',
            'last_name': 'User',
            'role': 'admin',
            'is_staff': True,
            'is_superuser': True,
            'is_verified': True,
        }
    )
    admin.set_password('admin123')
    admin.save()
    print(f"{'✓ Created' if created else '✓ Updated'} Admin: {admin_email} / admin123")
    
    # Agent users
    agents_data = [
        {'email': 'agent1@luxuryrealestate.com', 'first_name': 'John', 'last_name': 'Smith'},
        {'email': 'agent2@luxuryrealestate.com', 'first_name': 'Sarah', 'last_name': 'Johnson'},
        {'email': 'agent3@luxuryrealestate.com', 'first_name': 'Michael', 'last_name': 'Brown'},
    ]
    
    for agent_data in agents_data:
        username = agent_data['email'].split('@')[0]
        agent, created = User.objects.get_or_create(
            email=agent_data['email'],
            defaults={
                'username': username,
                'first_name': agent_data['first_name'],
                'last_name': agent_data['last_name'],
                'role': 'agent',
                'is_verified': True,
            }
        )
        agent.set_password('password123')
        agent.save()
        print(f"{'✓ Created' if created else '✓ Updated'} Agent: {agent_data['email']} / password123")
    
    # Regular users
    users_data = [
        {'email': 'user1@example.com', 'first_name': 'Alice', 'last_name': 'Williams'},
        {'email': 'user2@example.com', 'first_name': 'Bob', 'last_name': 'Davis'},
        {'email': 'user3@example.com', 'first_name': 'Charlie', 'last_name': 'Martinez'},
    ]
    
    for user_data in users_data:
        username = user_data['email'].split('@')[0]
        user, created = User.objects.get_or_create(
            email=user_data['email'],
            defaults={
                'username': username,
                'first_name': user_data['first_name'],
                'last_name': user_data['last_name'],
                'role': 'user',
                'is_verified': True,
            }
        )
        user.set_password('password123')
        user.save()
        print(f"{'✓ Created' if created else '✓ Updated'} User: {user_data['email']} / password123")
    
    print("\n" + "="*60)
    print("TEST USERS SETUP COMPLETE!")
    print("="*60)
    print("\n📋 Available Login Credentials:\n")
    print("  Admin:")
    print("    Email: admin@luxuryrealestate.com")
    print("    Password: admin123\n")
    print("  Agents:")
    print("    Email: agent1@luxuryrealestate.com (or agent2, agent3)")
    print("    Password: password123\n")
    print("  Users:")
    print("    Email: user1@example.com (or user2, user3)")
    print("    Password: password123\n")
    print("="*60 + "\n")

if __name__ == '__main__':
    setup_users()

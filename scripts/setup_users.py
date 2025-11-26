#!/usr/bin/env python
import os
import sys

# Add Django project to path
sys.path.append('/path/to/your/django/project')
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'luxury_real_estate.settings')

import django
django.setup()

from django.contrib.auth import get_user_model
from users.models import UserProfile

User = get_user_model()

def setup_users():
    print("Setting up users for frontend login...")
    
    # Update admin user with email
    try:
        admin = User.objects.get(username='admin')
        admin.email = 'admin@luxuryrealestate.com'
        admin.save()
        print(f"✅ Admin email set to: {admin.email}")
    except User.DoesNotExist:
        print("❌ Admin user not found")
    
    # Ensure all users have proper emails
    users = [
        {'username': 'john_agent', 'email': 'john@luxuryrealestate.com'},
        {'username': 'jane_doe', 'email': 'jane@example.com'},
    ]
    
    for user_data in users:
        try:
            user = User.objects.get(username=user_data['username'])
            user.email = user_data['email']
            user.save()
            print(f"✅ {user.username} email set to: {user.email}")
        except User.DoesNotExist:
            print(f"❌ User {user_data['username']} not found")
    
    print("\n🔐 Login Credentials (use email):")
    print("Admin: admin@luxuryrealestate.com / admin123")
    print("Agent: john@luxuryrealestate.com / agent123") 
    print("User: jane@example.com / user123")

if __name__ == '__main__':
    setup_users()
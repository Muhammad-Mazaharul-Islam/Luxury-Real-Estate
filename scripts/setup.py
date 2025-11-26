#!/usr/bin/env python3
"""
Setup script for the Luxury Real Estate Platform Django backend
This script automates the installation and configuration process
"""
import os
import sys
import subprocess
import psycopg2
from pathlib import Path

def run_command(command, description, check=True):
    """Run a shell command with error handling"""
    print(f"\n🔧 {description}...")
    try:
        if isinstance(command, str):
            result = subprocess.run(command, shell=True, check=check, capture_output=True, text=True)
        else:
            result = subprocess.run(command, check=check, capture_output=True, text=True)
        
        if result.stdout:
            print(f"✅ {result.stdout.strip()}")
        return True
    except subprocess.CalledProcessError as e:
        print(f"❌ Error: {e}")
        if e.stderr:
            print(f"Error details: {e.stderr}")
        return False

def check_python_version():
    """Check if Python version is compatible"""
    if sys.version_info < (3, 8):
        print("❌ Python 3.8 or higher is required")
        return False
    print(f"✅ Python {sys.version_info.major}.{sys.version_info.minor} detected")
    return True

def check_postgresql():
    """Check if PostgreSQL is accessible"""
    try:
        # Try to connect to PostgreSQL
        conn = psycopg2.connect(
            host="127.0.0.1",
            port="5432",
            user="postgres",
            password="admin",
            database="postgres"
        )
        conn.close()
        print("✅ PostgreSQL connection successful")
        return True
    except Exception as e:
        print(f"❌ PostgreSQL connection failed: {e}")
        print("Please ensure PostgreSQL is installed and running with:")
        print("  - Host: 127.0.0.1")
        print("  - Port: 5432")
        print("  - User: postgres")
        print("  - Password: admin")
        return False

def create_database():
    """Create the project database"""
    try:
        conn = psycopg2.connect(
            host="127.0.0.1",
            port="5432",
            user="postgres",
            password="admin",
            database="postgres"
        )
        conn.autocommit = True
        cursor = conn.cursor()
        
        # Check if database exists
        cursor.execute("SELECT 1 FROM pg_database WHERE datname='luxury_real_estate'")
        exists = cursor.fetchone()
        
        if not exists:
            cursor.execute("CREATE DATABASE luxury_real_estate")
            print("✅ Database 'luxury_real_estate' created")
        else:
            print("✅ Database 'luxury_real_estate' already exists")
        
        cursor.close()
        conn.close()
        return True
    except Exception as e:
        print(f"❌ Database creation failed: {e}")
        return False

def create_env_file():
    """Create .env file with default configuration"""
    env_content = """# Django Configuration
DJANGO_SECRET_KEY=luxury-real-estate-platform-secret-key-change-in-production
DEBUG=True
ALLOWED_HOSTS=localhost,127.0.0.1,::1

# Database Configuration
DB_NAME=luxury_real_estate
DB_USER=postgres
DB_PASSWORD=admin
DB_HOST=127.0.0.1
DB_PORT=5432

# MongoDB Configuration (for caching)
MONGODB_HOST=localhost
MONGODB_PORT=27017
MONGODB_DB_NAME=luxury_real_estate_cache

# Redis Configuration
REDIS_URL=redis://127.0.0.1:6379/1

# Email Configuration (optional)
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USE_TLS=True
EMAIL_HOST_USER=your-email@gmail.com
EMAIL_HOST_PASSWORD=your-app-password
DEFAULT_FROM_EMAIL=noreply@luxuryrealestate.com

# Payment Configuration (for production)
# Stripe
STRIPE_PUBLISHABLE_KEY=pk_test_your_stripe_publishable_key
STRIPE_SECRET_KEY=sk_test_your_stripe_secret_key
STRIPE_WEBHOOK_SECRET=whsec_your_webhook_secret

# bKash (for Bangladesh market)
BKASH_APP_KEY=your_bkash_app_key
BKASH_APP_SECRET=your_bkash_app_secret
BKASH_USERNAME=your_bkash_username
BKASH_PASSWORD=your_bkash_password
BKASH_BASE_URL=https://checkout.sandbox.bka.sh/v1.2.0-beta

# Admin Configuration
ADMIN_URL=admin/
"""
    
    env_file = Path('.env')
    if not env_file.exists():
        with open('.env', 'w') as f:
            f.write(env_content)
        print("✅ Created .env file with default configuration")
        print("📝 Please update the .env file with your actual configuration values")
    else:
        print("✅ .env file already exists")
    
    return True

def setup_virtual_environment():
    """Create and activate virtual environment"""
    venv_path = Path('venv')
    
    if not venv_path.exists():
        success = run_command(
            f"{sys.executable} -m venv venv",
            "Creating virtual environment"
        )
        if not success:
            return False
    else:
        print("✅ Virtual environment already exists")
    
    # Get the path to the virtual environment's Python executable
    if os.name == 'nt':  # Windows
        python_path = venv_path / 'Scripts' / 'python.exe'
        pip_path = venv_path / 'Scripts' / 'pip.exe'
    else:  # Unix/Linux/MacOS
        python_path = venv_path / 'bin' / 'python'
        pip_path = venv_path / 'bin' / 'pip'
    
    print(f"📍 Using Python: {python_path}")
    print(f"📍 Using pip: {pip_path}")
    
    return str(python_path), str(pip_path)

def install_dependencies(pip_path):
    """Install Python dependencies"""
    return run_command(
        f"{pip_path} install -r requirements.txt",
        "Installing Python dependencies"
    )

def run_migrations(python_path):
    """Run Django migrations"""
    success = run_command(
        f"{python_path} manage.py makemigrations",
        "Creating migrations"
    )
    if not success:
        return False
    
    return run_command(
        f"{python_path} manage.py migrate",
        "Running migrations"
    )

def create_superuser(python_path):
    """Create Django superuser"""
    print("\n🔧 Creating superuser (admin account)...")
    print("Note: Default admin account will be created automatically when seeding data")
    print("Email: admin@luxuryrealestate.com")
    print("Password: admin123")
    return True

def seed_database(python_path):
    """Seed the database with initial data"""
    return run_command(
        f"{python_path} manage.py seed_database",
        "Seeding database with initial data"
    )

def collect_static(python_path):
    """Collect static files"""
    return run_command(
        f"{python_path} manage.py collectstatic --noinput",
        "Collecting static files"
    )

def test_server(python_path):
    """Test if the server starts properly"""
    print("\n🔧 Testing server startup...")
    print("Starting Django development server for 5 seconds...")
    try:
        import signal
        import time
        
        # Start server in background
        process = subprocess.Popen(
            [python_path, 'manage.py', 'runserver', '127.0.0.1:8000'],
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE
        )
        
        # Wait a bit for server to start
        time.sleep(3)
        
        # Check if process is still running
        if process.poll() is None:
            print("✅ Server started successfully!")
            print("🌐 Development server will be available at: http://127.0.0.1:8000")
            print("🔧 Admin interface available at: http://127.0.0.1:8000/admin")
            print("📡 API root available at: http://127.0.0.1:8000/api/")
            
            # Terminate the test server
            process.terminate()
            process.wait()
            return True
        else:
            stdout, stderr = process.communicate()
            print(f"❌ Server failed to start")
            if stderr:
                print(f"Error: {stderr.decode()}")
            return False
            
    except Exception as e:
        print(f"❌ Server test failed: {e}")
        return False

def print_success_message():
    """Print final success message"""
    print("\n" + "="*60)
    print("🎉 LUXURY REAL ESTATE PLATFORM SETUP COMPLETE! 🎉")
    print("="*60)
    print("\n📋 Setup Summary:")
    print("✅ Virtual environment created")
    print("✅ Dependencies installed")
    print("✅ Database created and migrated")
    print("✅ Initial data seeded")
    print("✅ Static files collected")
    print("✅ Server tested")
    
    print("\n🚀 To start the development server:")
    if os.name == 'nt':  # Windows
        print("   venv\\Scripts\\activate")
    else:  # Unix/Linux/MacOS
        print("   source venv/bin/activate")
    print("   python manage.py runserver")
    
    print("\n🌐 Application URLs:")
    print("   Main API: http://127.0.0.1:8000/api/")
    print("   Admin:    http://127.0.0.1:8000/admin/")
    print("   Health:   http://127.0.0.1:8000/health/")
    
    print("\n🔑 Default Login Credentials:")
    print("   Admin:  admin@luxuryrealestate.com / admin123")
    print("   Agent:  agent1@luxuryrealestate.com / password123")
    print("   User:   user1@example.com / password123")
    
    print("\n📚 API Documentation:")
    print("   Available endpoints are listed at the API root")
    print("   Use tools like Postman or curl to test the API")
    
    print("\n⚙️  Configuration:")
    print("   Update .env file with your actual API keys and settings")
    print("   Configure email settings for user verification")
    print("   Add payment provider credentials for Stripe/bKash")
    
    print("\n📖 Next Steps:")
    print("   1. Review and update .env configuration")
    print("   2. Test API endpoints")
    print("   3. Connect your React frontend")
    print("   4. Configure payment providers")
    print("   5. Set up email for user verification")
    
    print("\n" + "="*60)

def main():
    """Main setup function"""
    print("🏢 Luxury Real Estate Platform - Django Backend Setup")
    print("="*55)
    
    # Check prerequisites
    if not check_python_version():
        return False
    
    if not check_postgresql():
        print("\n📋 PostgreSQL Setup Instructions:")
        print("1. Download and install PostgreSQL from: https://www.postgresql.org/download/")
        print("2. During installation, set the password for 'postgres' user to 'admin'")
        print("3. Ensure PostgreSQL is running on port 5432")
        print("4. Run this setup script again")
        return False
    
    # Create database
    if not create_database():
        return False
    
    # Create environment file
    if not create_env_file():
        return False
    
    # Setup virtual environment
    python_path, pip_path = setup_virtual_environment()
    if not python_path:
        return False
    
    # Install dependencies
    if not install_dependencies(pip_path):
        return False
    
    # Run Django setup
    if not run_migrations(python_path):
        return False
    
    if not create_superuser(python_path):
        return False
    
    if not seed_database(python_path):
        return False
    
    if not collect_static(python_path):
        return False
    
    # Test server
    if not test_server(python_path):
        print("⚠️  Server test failed, but setup is complete. Try running manually.")
    
    # Print success message
    print_success_message()
    return True

if __name__ == "__main__":
    try:
        success = main()
        if success:
            sys.exit(0)
        else:
            print("\n❌ Setup failed. Please check the errors above and try again.")
            sys.exit(1)
    except KeyboardInterrupt:
        print("\n⛔ Setup interrupted by user")
        sys.exit(1)
    except Exception as e:
        print(f"\n💥 Unexpected error: {e}")
        sys.exit(1)
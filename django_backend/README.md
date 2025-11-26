# Luxury Real Estate Platform - Django Backend

A comprehensive REST API backend for a luxury real estate platform built with Django 5.1.4 and Django REST Framework. This platform implements advanced algorithms for property recommendations, booking management, and payment processing using PostgreSQL and MongoDB.

## 🏗️ Architecture Overview

```
┌─────────────────┬─────────────────┬─────────────────┐
│   Frontend      │   Backend API   │   Databases     │
│   (React)       │   (Django)      │                 │
├─────────────────┼─────────────────┼─────────────────┤
│ • React 19.2.0  │ • Django 5.1.4  │ • PostgreSQL    │
│ • Redux Toolkit │ • DRF 3.15.2    │ • MongoDB       │
│ • Material-UI   │ • JWT Auth      │ • Redis Cache   │
│ • Axios         │ • Algorithms    │                 │
└─────────────────┴─────────────────┴─────────────────┘
```

## 🚀 Key Features

### 🏠 Property Management
- **Hierarchical Categories**: Tree-structured property categories using DFS algorithms
- **Advanced Search**: Intelligent property search with multiple filters
- **Recommendation Engine**: ML-based property recommendations using collaborative filtering
- **Availability Checking**: Real-time availability validation with conflict detection
- **Rich Property Data**: Complete property information with amenities, images, and location

### 👤 User Management
- **Multi-Role System**: Admin, Agent, and User roles with appropriate permissions
- **JWT Authentication**: Secure token-based authentication with refresh tokens
- **Profile Management**: Complete user profiles with verification system
- **Activity Tracking**: Comprehensive user activity logging and analytics

### 📅 Booking System
- **Real-time Availability**: Thread-safe availability checking algorithms
- **Dynamic Pricing**: Comprehensive pricing calculation with fees, taxes, and adjustments
- **Booking Lifecycle**: Complete booking flow from creation to completion/cancellation
- **Validation System**: Business rule validation for booking constraints

### 💳 Payment Processing
- **Strategy Pattern**: Support for multiple payment providers (Stripe, bKash)
- **Webhook Integration**: Secure payment verification via webhooks
- **Refund Management**: Automated refund processing capabilities
- **Transaction Tracking**: Complete payment history and status tracking

### 🔍 Advanced Algorithms
- **DFS Category Traversal**: Efficient hierarchical category navigation
- **Property Recommendations**: Intelligent recommendations based on user behavior and preferences
- **Search Intelligence**: Advanced search algorithms with ranking and relevance
- **Caching System**: Performance optimization using Redis and MongoDB caching

## 📚 API Endpoints

### Authentication
```
POST /api/auth/login/          # User login
POST /api/auth/refresh/        # Token refresh
POST /api/auth/register/       # User registration
GET  /api/auth/profile/        # Get user profile
PUT  /api/auth/profile/        # Update user profile
```

### Properties
```
GET    /api/properties/                      # List properties
POST   /api/properties/                      # Create property (agent/admin)
GET    /api/properties/{id}/                 # Property details
PUT    /api/properties/{id}/                 # Update property
DELETE /api/properties/{id}/                 # Delete property
GET    /api/properties/search/               # Advanced search
GET    /api/properties/{id}/recommendations/ # Get recommendations
POST   /api/properties/{id}/availability/    # Check availability
```

### Categories
```
GET    /api/categories/              # List categories
POST   /api/categories/              # Create category (admin)
GET    /api/categories/{id}/         # Category details
PUT    /api/categories/{id}/         # Update category
DELETE /api/categories/{id}/         # Delete category
GET    /api/categories/tree/         # Category tree (DFS)
GET    /api/categories/{id}/properties/ # Properties in category
```

### Bookings
```
GET    /api/bookings/                # List user bookings
POST   /api/bookings/                # Create booking
GET    /api/bookings/{id}/           # Booking details
PUT    /api/bookings/{id}/           # Update booking
DELETE /api/bookings/{id}/           # Cancel booking
POST   /api/bookings/{id}/calculate/ # Calculate booking total
POST   /api/bookings/{id}/cancel/    # Cancel booking
```

### Payments
```
GET    /api/payments/           # List payments
POST   /api/payments/process/   # Process payment
POST   /api/payments/webhook/   # Payment webhooks
POST   /api/payments/{id}/refund/ # Process refund
```

### Dashboard & Utilities
```
GET /api/dashboard/stats/       # Dashboard statistics
GET /api/health/               # Health check
```

## 🛠️ Technology Stack

### Backend Framework
- **Django 5.1.4**: Web framework
- **Django REST Framework 3.15.2**: API framework
- **Django REST Framework SimpleJWT 5.3.0**: JWT authentication

### Databases
- **PostgreSQL**: Primary database for transactional data
- **MongoDB**: Caching and media storage
- **Redis**: Session caching and real-time data

### Key Libraries
- **psycopg2-binary**: PostgreSQL adapter
- **pymongo**: MongoDB driver
- **django-redis**: Redis cache backend
- **django-cors-headers**: CORS handling
- **django-filter**: Advanced filtering
- **python-dotenv**: Environment configuration

## 🔧 Installation & Setup

### Prerequisites
- Python 3.8+
- PostgreSQL 12+
- Redis (optional, for caching)
- MongoDB (optional, for advanced caching)

### Quick Setup
1. **Clone the repository**:
   ```bash
   cd "Luxury Real Estate Platform/django_backend"
   ```

2. **Run the automated setup**:
   ```bash
   python setup.py
   ```
   
   The setup script will:
   - Create virtual environment
   - Install dependencies
   - Set up PostgreSQL database
   - Run migrations
   - Seed with sample data
   - Test the server

3. **Manual setup** (if automated setup fails):
   ```bash
   # Create virtual environment
   python -m venv venv
   
   # Activate virtual environment
   # Windows:
   venv\Scripts\activate
   # Unix/macOS:
   source venv/bin/activate
   
   # Install dependencies
   pip install -r requirements.txt
   
   # Set up environment
   cp .env.example .env  # Edit with your settings
   
   # Run migrations
   python manage.py migrate
   
   # Seed database
   python manage.py seed_database
   
   # Start server
   python manage.py runserver
   ```

### Environment Configuration

Create a `.env` file with the following configuration:

```env
# Django Configuration
DJANGO_SECRET_KEY=your-secret-key
DEBUG=True
ALLOWED_HOSTS=localhost,127.0.0.1

# Database Configuration
DB_NAME=luxury_real_estate
DB_USER=postgres
DB_PASSWORD=admin
DB_HOST=127.0.0.1
DB_PORT=5432

# Payment Configuration
STRIPE_PUBLISHABLE_KEY=pk_test_...
STRIPE_SECRET_KEY=sk_test_...
BKASH_APP_KEY=your_key
BKASH_APP_SECRET=your_secret
```

## 🔐 Authentication & Security

### JWT Implementation
- **Access tokens**: 1 hour expiration
- **Refresh tokens**: 7 days with rotation
- **User roles**: Admin, Agent, User with appropriate permissions
- **Rate limiting**: Configurable throttling for API endpoints

### Security Features
- **CORS**: Configured for frontend integration
- **CSRF Protection**: Built-in Django CSRF protection
- **SQL Injection Prevention**: ORM-based queries
- **Input Validation**: Comprehensive serializer validation
- **Error Handling**: Consistent error responses without information leakage

## 📊 Database Models

### User Model
```python
class User(AbstractBaseUser, PermissionsMixin):
    email = EmailField(unique=True)
    first_name = CharField(max_length=30)
    last_name = CharField(max_length=30)
    phone_number = CharField(max_length=20)
    role = CharField(choices=[('user', 'User'), ('agent', 'Agent'), ('admin', 'Admin')])
    is_verified = BooleanField(default=False)
```

### Property Model
```python
class Property(models.Model):
    name = CharField(max_length=200)
    description = TextField()
    location = CharField(max_length=300)
    price = DecimalField(max_digits=12, decimal_places=2)
    property_type = CharField(max_length=50)
    bedrooms = PositiveIntegerField()
    bathrooms = PositiveIntegerField()
    category = ForeignKey(Category, on_delete=CASCADE)
    agent = ForeignKey(User, on_delete=CASCADE)
```

### Booking Model
```python
class Booking(models.Model):
    user_id = ForeignKey(User, on_delete=CASCADE)
    property_id = ForeignKey(Property, on_delete=CASCADE)
    scheduled_date = DateTimeField()
    duration_hours = PositiveIntegerField()
    total_amount = DecimalField(max_digits=10, decimal_places=2)
    status = CharField(choices=[('pending', 'Pending'), ('paid', 'Paid'), ('canceled', 'Canceled')])
```

### Payment Model
```python
class Payment(models.Model):
    booking_id = ForeignKey(Booking, on_delete=CASCADE)
    provider = CharField(max_length=50)
    transaction_id = CharField(max_length=100, unique=True)
    amount = DecimalField(max_digits=10, decimal_places=2)
    status = CharField(choices=[('pending', 'Pending'), ('paid', 'Paid'), ('failed', 'Failed'), ('refunded', 'Refunded')])
```

## 🧩 Algorithm Implementation

### DFS Category Traversal
```python
def get_subcategories_dfs(self, category_id, visited=None):
    """Get all subcategories using Depth-First Search"""
    if visited is None:
        visited = set()
    
    if category_id in visited:
        return []
    
    visited.add(category_id)
    subcategories = [category_id]
    
    children = Category.objects.filter(parent_id=category_id).values_list('id', flat=True)
    for child_id in children:
        subcategories.extend(self.get_subcategories_dfs(child_id, visited))
    
    return subcategories
```

### Property Recommendation Engine
```python
def get_property_recommendations(self, user_id=None, property_id=None, limit=10):
    """Get property recommendations using collaborative filtering"""
    try:
        # Content-based filtering
        content_based = self._content_based_recommendations(property_id, limit // 2)
        
        # Collaborative filtering (if user provided)
        if user_id:
            collaborative = self._collaborative_filtering_recommendations(user_id, limit // 2)
            recommendations = self._merge_recommendations(content_based, collaborative)
        else:
            recommendations = content_based
        
        return recommendations[:limit]
    except Exception as e:
        logger.error(f"Recommendation error: {e}")
        return self._fallback_recommendations(limit)
```

### Booking Availability Check
```python
def check_property_availability(property_id, requested_datetime, duration_hours=2):
    """Thread-safe availability checking with database-level locking"""
    try:
        with transaction.atomic():
            property_obj = Property.objects.select_for_update().filter(
                id=property_id,
                status='active',
                is_available=True
            ).first()
            
            if not property_obj:
                return {'available': False, 'reason': 'Property not available'}
            
            # Check for conflicting bookings
            end_datetime = requested_datetime + timedelta(hours=duration_hours)
            conflicts = Booking.objects.filter(
                property_id=property_obj,
                status__in=['pending', 'paid'],
                scheduled_date__lt=end_datetime,
                scheduled_date__gte=requested_datetime - timedelta(hours=4)
            ).exists()
            
            return {
                'available': not conflicts,
                'reason': 'Time slot already booked' if conflicts else None
            }
    except Exception as e:
        return {'available': False, 'reason': str(e)}
```

## 📈 Performance Optimization

### Caching Strategy
- **Redis**: Session data, frequently accessed data
- **MongoDB**: Property images, search results cache
- **Database Indexes**: Optimized queries on frequently searched fields
- **Query Optimization**: Select/prefetch related objects, avoid N+1 queries

### Database Optimization
```python
# Efficient queries with proper joins
properties = Property.objects.select_related('category', 'agent').prefetch_related('images')

# Index configuration for frequent searches
class Meta:
    indexes = [
        models.Index(fields=['location', 'price']),
        models.Index(fields=['property_type', 'bedrooms']),
        models.Index(fields=['status', 'is_available']),
    ]
```

## 🧪 Testing

### Running Tests
```bash
# Run all tests
python manage.py test

# Run specific app tests
python manage.py test users
python manage.py test properties

# Run with coverage
pip install coverage
coverage run --source='.' manage.py test
coverage report
```

### Test Categories
- **Unit Tests**: Model methods, utility functions
- **Integration Tests**: API endpoints, database interactions
- **Algorithm Tests**: Recommendation engine, search algorithms
- **Payment Tests**: Payment processing flows

## 🚀 Deployment

### Production Configuration
1. **Environment Variables**: Set production values in `.env`
2. **Database**: Use production PostgreSQL instance
3. **Static Files**: Configure with WhiteNoise or CDN
4. **Security**: Enable HTTPS, secure headers
5. **Monitoring**: Set up logging and error tracking

### Docker Deployment
```dockerfile
# Dockerfile example
FROM python:3.11-slim
WORKDIR /app
COPY requirements.txt .
RUN pip install -r requirements.txt
COPY . .
EXPOSE 8000
CMD ["gunicorn", "--bind", "0.0.0.0:8000", "django_backend.wsgi:application"]
```

## 📞 API Usage Examples

### Authentication
```bash
# Login
curl -X POST http://localhost:8000/api/auth/login/ \
  -H "Content-Type: application/json" \
  -d '{"email": "user@example.com", "password": "password123"}'

# Use token in subsequent requests
curl -H "Authorization: Bearer YOUR_ACCESS_TOKEN" \
  http://localhost:8000/api/properties/
```

### Property Search
```bash
# Advanced property search
curl "http://localhost:8000/api/properties/search/?q=luxury&min_price=500000&bedrooms=3&location=Manhattan"
```

### Booking Creation
```bash
# Create booking
curl -X POST http://localhost:8000/api/bookings/ \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "property_id": 1,
    "scheduled_date": "2024-01-15T14:00:00Z",
    "duration_hours": 3,
    "party_size": 4
  }'
```

### Payment Processing
```bash
# Process payment
curl -X POST http://localhost:8000/api/payments/process/ \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "booking_id": 1,
    "provider": "stripe"
  }'
```

## 🐛 Troubleshooting

### Common Issues

1. **Database Connection Error**:
   - Ensure PostgreSQL is running
   - Check connection settings in `.env`
   - Verify database exists

2. **Migration Errors**:
   ```bash
   python manage.py makemigrations --empty appname
   python manage.py migrate --fake-initial
   ```

3. **Permission Denied Errors**:
   - Check user roles and permissions
   - Ensure JWT token is valid
   - Verify endpoint access requirements

4. **Payment Processing Issues**:
   - Check payment provider credentials
   - Verify webhook endpoints
   - Review transaction logs

### Debug Mode
Enable detailed error reporting:
```python
# settings.py
DEBUG = True
LOGGING = {
    'version': 1,
    'handlers': {
        'console': {
            'class': 'logging.StreamHandler',
        },
    },
    'loggers': {
        'django': {
            'level': 'DEBUG',
        },
    },
}
```

## 🤝 Contributing

1. **Fork the repository**
2. **Create feature branch**: `git checkout -b feature-name`
3. **Commit changes**: `git commit -am 'Add feature'`
4. **Push to branch**: `git push origin feature-name`
5. **Create Pull Request**

### Development Guidelines
- Follow PEP 8 style guide
- Write comprehensive tests
- Document new features
- Update API documentation

## 📄 License

This project is licensed under the MIT License. See the [LICENSE](LICENSE) file for details.

## 📞 Support

For support and questions:
- **Email**: support@luxuryrealestate.com
- **Documentation**: API documentation available at `/api/`
- **Issues**: GitHub Issues for bug reports and feature requests

## 🗺️ Roadmap

### Phase 1 (Completed)
- ✅ Core API development
- ✅ Authentication system
- ✅ Property management
- ✅ Booking system
- ✅ Payment integration
- ✅ Algorithm implementation

### Phase 2 (Future)
- 🔄 Real-time notifications
- 🔄 Advanced analytics
- 🔄 Mobile app API
- 🔄 AI-powered recommendations
- 🔄 Multi-language support
- 🔄 Property virtual tours

---

Built with ❤️ using Django REST Framework
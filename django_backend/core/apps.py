from django.apps import AppConfig


class CoreConfig(AppConfig):
    default_auto_field = 'django.db.models.BigAutoField'
    name = 'core'
    verbose_name = 'Core Utilities'
    
    def ready(self):
        """Initialize MongoDB connections when Django starts"""
        # MongoDB temporarily disabled for development
        # try:
        #     from .mongodb import MongoDBConnection
        #     # Test MongoDB connection
        #     MongoDBConnection.get_client()
        #     print("✅ MongoDB connection established")
        # except Exception as e:
        #     print(f"⚠️ MongoDB connection failed: {e}")
        pass

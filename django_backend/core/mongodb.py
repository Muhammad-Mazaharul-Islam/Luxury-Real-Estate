"""
MongoDB utilities for caching and media asset management
"""
import os
from pymongo import MongoClient, ASCENDING, DESCENDING
from django.conf import settings
import logging

logger = logging.getLogger(__name__)

class MongoDBConnection:
    """MongoDB connection manager for caching and media assets"""
    
    _instance = None
    _client = None
    _database = None
    
    def __new__(cls):
        if cls._instance is None:
            cls._instance = super(MongoDBConnection, cls).__new__(cls)
        return cls._instance
    
    def __init__(self):
        if self._client is None:
            self.connect()
    
    def connect(self):
        """Establish connection to MongoDB"""
        try:
            mongodb_uri = getattr(settings, 'MONGODB_URI', 'mongodb://localhost:27017/luxury_real_estate_cache')
            self._client = MongoClient(mongodb_uri)
            
            # Get database name from URI or settings
            db_name = mongodb_uri.split('/')[-1] if '/' in mongodb_uri else 'luxury_real_estate_cache'
            self._database = self._client[db_name]
            
            # Test connection
            self._client.admin.command('ping')
            logger.info(f"Connected to MongoDB database: {db_name}")
            
            # Create indexes for caching collections
            self._create_cache_indexes()
            
        except Exception as e:
            logger.error(f"Failed to connect to MongoDB: {e}")
            self._client = None
            self._database = None
    
    def _create_cache_indexes(self):
        """Create indexes for cache collections"""
        try:
            # Property cache indexes
            self._database.property_cache.create_index([
                ("property_id", ASCENDING),
                ("cache_key", ASCENDING)
            ])
            
            # Search cache indexes  
            self._database.search_cache.create_index([
                ("search_query", ASCENDING),
                ("created_at", DESCENDING)
            ])
            
            # Media cache indexes
            self._database.media_cache.create_index([
                ("file_path", ASCENDING),
                ("file_hash", ASCENDING)
            ])
            
            # Session cache indexes
            self._database.session_cache.create_index([
                ("session_key", ASCENDING),
                ("expires_at", ASCENDING)
            ])
            
            # TTL index for automatic cleanup (expires after 24 hours)
            self._database.property_cache.create_index([("created_at", ASCENDING)], expireAfterSeconds=86400)
            self._database.search_cache.create_index([("created_at", ASCENDING)], expireAfterSeconds=3600)  # 1 hour
            
            logger.info("MongoDB cache indexes created successfully")
            
        except Exception as e:
            logger.error(f"Failed to create MongoDB indexes: {e}")
    
    @property
    def client(self):
        """Get MongoDB client"""
        if self._client is None:
            self.connect()
        return self._client
    
    @property
    def database(self):
        """Get MongoDB database"""
        if self._database is None:
            self.connect()
        return self._database
    
    def close(self):
        """Close MongoDB connection"""
        if self._client:
            self._client.close()
            self._client = None
            self._database = None


class PropertyCacheManager:
    """MongoDB-based caching for property data"""
    
    def __init__(self):
        self.mongo = MongoDBConnection()
        self.collection = self.mongo.database.property_cache if self.mongo.database else None
    
    def cache_property(self, property_id, data, cache_key="default", ttl_hours=24):
        """Cache property data"""
        if not self.collection:
            return False
        
        try:
            from datetime import datetime, timedelta
            
            cache_doc = {
                "property_id": property_id,
                "cache_key": cache_key,
                "data": data,
                "created_at": datetime.utcnow(),
                "expires_at": datetime.utcnow() + timedelta(hours=ttl_hours)
            }
            
            # Upsert - update if exists, insert if not
            self.collection.replace_one(
                {"property_id": property_id, "cache_key": cache_key},
                cache_doc,
                upsert=True
            )
            return True
            
        except Exception as e:
            logger.error(f"Failed to cache property {property_id}: {e}")
            return False
    
    def get_cached_property(self, property_id, cache_key="default"):
        """Retrieve cached property data"""
        if not self.collection:
            return None
        
        try:
            from datetime import datetime
            
            doc = self.collection.find_one({
                "property_id": property_id,
                "cache_key": cache_key,
                "expires_at": {"$gt": datetime.utcnow()}
            })
            
            return doc["data"] if doc else None
            
        except Exception as e:
            logger.error(f"Failed to get cached property {property_id}: {e}")
            return None
    
    def invalidate_property_cache(self, property_id, cache_key=None):
        """Invalidate property cache"""
        if not self.collection:
            return False
        
        try:
            query = {"property_id": property_id}
            if cache_key:
                query["cache_key"] = cache_key
            
            self.collection.delete_many(query)
            return True
            
        except Exception as e:
            logger.error(f"Failed to invalidate cache for property {property_id}: {e}")
            return False


class SearchCacheManager:
    """MongoDB-based caching for search results"""
    
    def __init__(self):
        self.mongo = MongoDBConnection()
        self.collection = self.mongo.database.search_cache if self.mongo.database else None
    
    def cache_search_results(self, search_query, results, ttl_hours=1):
        """Cache search results"""
        if not self.collection:
            return False
        
        try:
            from datetime import datetime, timedelta
            import hashlib
            
            # Create hash of search query for consistent key
            query_hash = hashlib.md5(str(search_query).encode()).hexdigest()
            
            cache_doc = {
                "search_query": search_query,
                "query_hash": query_hash,
                "results": results,
                "created_at": datetime.utcnow(),
                "expires_at": datetime.utcnow() + timedelta(hours=ttl_hours)
            }
            
            self.collection.replace_one(
                {"query_hash": query_hash},
                cache_doc,
                upsert=True
            )
            return True
            
        except Exception as e:
            logger.error(f"Failed to cache search results: {e}")
            return False
    
    def get_cached_search_results(self, search_query):
        """Retrieve cached search results"""
        if not self.collection:
            return None
        
        try:
            from datetime import datetime
            import hashlib
            
            query_hash = hashlib.md5(str(search_query).encode()).hexdigest()
            
            doc = self.collection.find_one({
                "query_hash": query_hash,
                "expires_at": {"$gt": datetime.utcnow()}
            })
            
            return doc["results"] if doc else None
            
        except Exception as e:
            logger.error(f"Failed to get cached search results: {e}")
            return None


class MediaCacheManager:
    """MongoDB-based caching for media assets"""
    
    def __init__(self):
        self.mongo = MongoDBConnection()
        self.collection = self.mongo.database.media_cache if self.mongo.database else None
    
    def cache_media_metadata(self, file_path, metadata):
        """Cache media file metadata"""
        if not self.collection:
            return False
        
        try:
            from datetime import datetime
            import hashlib
            
            # Create file hash for integrity checking
            file_hash = hashlib.md5(file_path.encode()).hexdigest()
            
            cache_doc = {
                "file_path": file_path,
                "file_hash": file_hash,
                "metadata": metadata,
                "created_at": datetime.utcnow()
            }
            
            self.collection.replace_one(
                {"file_path": file_path},
                cache_doc,
                upsert=True
            )
            return True
            
        except Exception as e:
            logger.error(f"Failed to cache media metadata for {file_path}: {e}")
            return False
    
    def get_media_metadata(self, file_path):
        """Retrieve cached media metadata"""
        if not self.collection:
            return None
        
        try:
            doc = self.collection.find_one({"file_path": file_path})
            return doc["metadata"] if doc else None
            
        except Exception as e:
            logger.error(f"Failed to get media metadata for {file_path}: {e}")
            return None


# Global instances
property_cache = PropertyCacheManager()
search_cache = SearchCacheManager()
media_cache = MediaCacheManager()
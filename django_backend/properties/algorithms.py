"""
Property algorithms including DFS for category traversal and recommendations
"""
from typing import List, Dict, Set, Optional
from collections import deque, defaultdict
from django.core.cache import cache
from django.db.models import Q, Count
from .models import PropertyCategory, Property
import logging

logger = logging.getLogger(__name__)


class CategoryTreeAlgorithms:
    """DFS and tree algorithms for property categories"""
    
    @staticmethod
    def build_category_tree() -> Dict:
        """Build hierarchical category tree structure"""
        try:
            categories = PropertyCategory.objects.filter(is_active=True).select_related('parent')
            tree = {}
            
            # Build adjacency list for tree structure
            children_map = defaultdict(list)
            all_categories = {}
            
            for category in categories:
                all_categories[category.id] = {
                    'id': category.id,
                    'name': category.name,
                    'slug': category.slug,
                    'description': category.description,
                    'parent_id': category.parent_id,
                    'children': []
                }
                
                if category.parent_id:
                    children_map[category.parent_id].append(category.id)
            
            # Build tree structure using DFS
            def build_subtree(category_id: int) -> Dict:
                category = all_categories[category_id]
                children_ids = children_map[category_id]
                
                category['children'] = [build_subtree(child_id) for child_id in children_ids]
                return category
            
            # Find root categories (no parent)
            root_categories = [cat_id for cat_id, cat_data in all_categories.items() 
                             if cat_data['parent_id'] is None]
            
            tree = {
                'roots': [build_subtree(root_id) for root_id in root_categories],
                'total_categories': len(all_categories)
            }
            
            return tree
            
        except Exception as e:
            logger.error(f"Error building category tree: {e}")
            return {'roots': [], 'total_categories': 0}
    
    @staticmethod
    def dfs_category_traversal(category_id: int, visited: Set[int] = None) -> List[int]:
        """
        DFS traversal of category tree starting from given category
        Returns list of all descendant category IDs
        """
        if visited is None:
            visited = set()
        
        if category_id in visited:
            return []
        
        visited.add(category_id)
        descendants = [category_id]
        
        try:
            # Get children of current category
            children = PropertyCategory.objects.filter(
                parent_id=category_id, 
                is_active=True
            ).values_list('id', flat=True)
            
            # Recursively traverse children using DFS
            for child_id in children:
                child_descendants = CategoryTreeAlgorithms.dfs_category_traversal(
                    child_id, visited
                )
                descendants.extend(child_descendants)
            
            return descendants
            
        except Exception as e:
            logger.error(f"Error in DFS traversal for category {category_id}: {e}")
            return [category_id]
    
    @staticmethod
    def get_category_ancestors(category_id: int) -> List[int]:
        """Get all ancestor categories using upward traversal"""
        ancestors = []
        current_id = category_id
        
        try:
            while current_id:
                category = PropertyCategory.objects.filter(id=current_id).first()
                if not category or category.id in ancestors:  # Prevent cycles
                    break
                
                ancestors.append(category.id)
                current_id = category.parent_id
            
            return ancestors
            
        except Exception as e:
            logger.error(f"Error getting ancestors for category {category_id}: {e}")
            return []
    
    @staticmethod
    def find_category_path(category_id: int) -> List[Dict]:
        """Find full path from root to given category"""
        try:
            path = []
            current_id = category_id
            
            while current_id:
                category = PropertyCategory.objects.filter(id=current_id).first()
                if not category:
                    break
                
                path.insert(0, {
                    'id': category.id,
                    'name': category.name,
                    'slug': category.slug
                })
                
                current_id = category.parent_id
            
            return path
            
        except Exception as e:
            logger.error(f"Error finding category path for {category_id}: {e}")
            return []


class PropertyRecommendationEngine:
    """Property recommendation algorithms using category tree and user behavior"""
    
    def __init__(self):
        self.cache_timeout = 3600  # 1 hour cache
    
    def get_similar_properties_by_category(self, property_id: int, limit: int = 5) -> List[Property]:
        """
        Find similar properties using DFS category traversal
        """
        cache_key = f"similar_properties_{property_id}_{limit}"
        cached_result = cache.get(cache_key)
        
        if cached_result:
            return cached_result
        
        try:
            # Get the target property and its category
            target_property = Property.objects.filter(id=property_id).first()
            if not target_property or not target_property.category:
                return []
            
            # Use DFS to get all related categories
            related_category_ids = CategoryTreeAlgorithms.dfs_category_traversal(
                target_property.category.id
            )
            
            # Also include parent categories for broader recommendations
            parent_categories = CategoryTreeAlgorithms.get_category_ancestors(
                target_property.category.id
            )
            related_category_ids.extend(parent_categories)
            related_category_ids = list(set(related_category_ids))  # Remove duplicates
            
            # Find similar properties in related categories
            similar_properties = Property.objects.filter(
                category_id__in=related_category_ids,
                status='active',
                is_available=True
            ).exclude(
                id=property_id
            ).annotate(
                inquiry_count_order=Count('inquiries')
            ).order_by(
                '-inquiry_count_order',  # Most inquired properties first
                '-created_at'
            )[:limit]
            
            result = list(similar_properties)
            cache.set(cache_key, result, self.cache_timeout)
            
            return result
            
        except Exception as e:
            logger.error(f"Error getting similar properties for {property_id}: {e}")
            return []
    
    def get_recommended_properties_for_user(self, user_id: int, limit: int = 10) -> List[Property]:
        """
        Get personalized property recommendations using user's browsing/booking history
        """
        cache_key = f"user_recommendations_{user_id}_{limit}"
        cached_result = cache.get(cache_key)
        
        if cached_result:
            return cached_result
        
        try:
            from users.models import UserActivity
            from bookings.models import Booking
            
            # Get user's interaction history (viewed properties, bookings)
            user_activities = UserActivity.objects.filter(
                user_id=user_id,
                action__in=['view_property', 'book_tour']
            ).values_list('metadata__property_id', flat=True)
            
            user_bookings = Booking.objects.filter(
                user_id=user_id
            ).values_list('property_id', flat=True)
            
            # Combine interacted properties
            interacted_property_ids = list(set(list(user_activities) + list(user_bookings)))
            interacted_property_ids = [pid for pid in interacted_property_ids if pid]
            
            if not interacted_property_ids:
                # If no history, return popular properties
                return Property.objects.filter(
                    status='active',
                    is_available=True
                ).annotate(
                    popularity=Count('inquiries') + Count('bookings')
                ).order_by('-popularity', '-created_at')[:limit]
            
            # Get categories of interacted properties
            interacted_properties = Property.objects.filter(
                id__in=interacted_property_ids
            ).values_list('category_id', flat=True)
            
            preferred_category_ids = list(set(interacted_properties))
            
            # Use DFS to expand preferred categories
            all_preferred_categories = set()
            for category_id in preferred_category_ids:
                if category_id:
                    related_cats = CategoryTreeAlgorithms.dfs_category_traversal(category_id)
                    all_preferred_categories.update(related_cats)
            
            # Find recommended properties
            recommended_properties = Property.objects.filter(
                category_id__in=all_preferred_categories,
                status='active',
                is_available=True
            ).exclude(
                id__in=interacted_property_ids  # Exclude already seen
            ).annotate(
                score=Count('inquiries') + Count('bookings')
            ).order_by('-score', '-created_at')[:limit]
            
            result = list(recommended_properties)
            cache.set(cache_key, result, self.cache_timeout)
            
            return result
            
        except Exception as e:
            logger.error(f"Error getting recommendations for user {user_id}: {e}")
            return []
    
    def get_trending_properties_by_category(self, category_id: int = None, limit: int = 10) -> List[Property]:
        """
        Get trending properties using category-based filtering
        """
        cache_key = f"trending_properties_{category_id}_{limit}"
        cached_result = cache.get(cache_key)
        
        if cached_result:
            return cached_result
        
        try:
            from django.utils import timezone
            from datetime import timedelta
            
            # Get properties from last 30 days
            thirty_days_ago = timezone.now() - timedelta(days=30)
            
            query = Property.objects.filter(
                status='active',
                is_available=True,
                created_at__gte=thirty_days_ago
            )
            
            # If specific category, use DFS to include subcategories
            if category_id:
                related_categories = CategoryTreeAlgorithms.dfs_category_traversal(category_id)
                query = query.filter(category_id__in=related_categories)
            
            trending_properties = query.annotate(
                trending_score=(
                    Count('inquiries') * 2 +  # Inquiries have weight 2
                    Count('bookings') * 5 +   # Bookings have weight 5
                    Count('favorited_by') * 1  # Favorites have weight 1
                )
            ).order_by('-trending_score', '-view_count')[:limit]
            
            result = list(trending_properties)
            cache.set(cache_key, result, self.cache_timeout)
            
            return result
            
        except Exception as e:
            logger.error(f"Error getting trending properties for category {category_id}: {e}")
            return []


class PropertySearchAlgorithms:
    """Advanced search algorithms for properties"""
    
    @staticmethod
    def intelligent_search(
        query: str, 
        category_id: int = None,
        price_min: float = None,
        price_max: float = None,
        bedrooms: int = None,
        bathrooms: float = None,
        limit: int = 20
    ) -> List[Property]:
        """
        Intelligent property search with category expansion using DFS
        """
        try:
            # Start with base query
            properties_query = Property.objects.filter(
                status='active',
                is_available=True
            )
            
            # Text search across multiple fields
            if query:
                properties_query = properties_query.filter(
                    Q(name__icontains=query) |
                    Q(description__icontains=query) |
                    Q(location__icontains=query) |
                    Q(address__icontains=query) |
                    Q(city__icontains=query)
                )
            
            # Category filtering with DFS expansion
            if category_id:
                related_categories = CategoryTreeAlgorithms.dfs_category_traversal(category_id)
                properties_query = properties_query.filter(category_id__in=related_categories)
            
            # Price range filtering
            if price_min is not None:
                properties_query = properties_query.filter(price__gte=price_min)
            if price_max is not None:
                properties_query = properties_query.filter(price__lte=price_max)
            
            # Property specifications filtering
            if bedrooms is not None:
                properties_query = properties_query.filter(bedrooms__gte=bedrooms)
            if bathrooms is not None:
                properties_query = properties_query.filter(bathrooms__gte=bathrooms)
            
            # Order by relevance (view count, inquiries) and date
            results = properties_query.annotate(
                relevance_score=Count('inquiries') + Count('bookings')
            ).order_by('-relevance_score', '-view_count', '-created_at')[:limit]
            
            return list(results)
            
        except Exception as e:
            logger.error(f"Error in intelligent search: {e}")
            return []


# Cache utility for category tree
def get_cached_category_tree():
    """Get cached category tree or build if not exists"""
    cache_key = "property_category_tree"
    tree = cache.get(cache_key)
    
    if not tree:
        tree = CategoryTreeAlgorithms.build_category_tree()
        cache.set(cache_key, tree, 7200)  # Cache for 2 hours
    
    return tree


# Initialize recommendation engine
recommendation_engine = PropertyRecommendationEngine()
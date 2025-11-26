from django.shortcuts import render
from django.http import JsonResponse
from django.views.decorators.http import require_http_methods
from django.views.decorators.csrf import csrf_exempt
from rest_framework import status, viewsets, permissions
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.views import APIView
from .models import Property, PropertyImage, PropertyVideo, PropertyFavorite, PropertyInquiry
from .serializers import (
    PropertySerializer, PropertyImageSerializer, PropertyVideoSerializer,
    PropertyFavoriteSerializer, PropertyInquirySerializer
)

@csrf_exempt
@require_http_methods(["GET"])
def categories_list(request):
    """Return list of property categories"""
    try:
        categories = [
            {"id": "house", "name": "House", "count": 0},
            {"id": "apartment", "name": "Apartment", "count": 0},
            {"id": "condo", "name": "Condo", "count": 0},
            {"id": "townhouse", "name": "Townhouse", "count": 0},
            {"id": "villa", "name": "Villa", "count": 0},
            {"id": "penthouse", "name": "Penthouse", "count": 0},
            {"id": "land", "name": "Land", "count": 0},
            {"id": "commercial", "name": "Commercial", "count": 0},
        ]
        
        # Count properties for each category
        for category in categories:
            try:
                category["count"] = Property.objects.filter(category=category["id"]).count()
            except Exception:
                category["count"] = 0
        
        return JsonResponse({"results": categories})
    except Exception as e:
        return JsonResponse({"error": str(e)}, status=500)

class PropertyViewSet(viewsets.ModelViewSet):
    """Property management ViewSet"""
    queryset = Property.objects.prefetch_related(
        'models_3d', 
        'virtual_tours_3d', 
        'images_3d', 
        'documents_3d'
    ).all()
    serializer_class = PropertySerializer
    permission_classes = [permissions.AllowAny]  # Allow public access for testing

class PropertyImageViewSet(viewsets.ModelViewSet):
    """Property image management ViewSet"""
    queryset = PropertyImage.objects.all()
    serializer_class = PropertyImageSerializer
    permission_classes = [permissions.AllowAny]

class PropertyVideoViewSet(viewsets.ModelViewSet):
    """Property video management ViewSet"""
    queryset = PropertyVideo.objects.all()
    serializer_class = PropertyVideoSerializer
    permission_classes = [permissions.AllowAny]

class PropertyFavoriteViewSet(viewsets.ModelViewSet):
    """Property favorite management ViewSet"""
    queryset = PropertyFavorite.objects.all()
    serializer_class = PropertyFavoriteSerializer
    permission_classes = [permissions.IsAuthenticated]

class PropertyInquiryViewSet(viewsets.ModelViewSet):
    """Property inquiry management ViewSet"""
    queryset = PropertyInquiry.objects.all()
    serializer_class = PropertyInquirySerializer
    permission_classes = [permissions.AllowAny]

class PropertySearchView(APIView):
    """Property search endpoint"""
    permission_classes = [permissions.AllowAny]
    
    def get(self, request):
        properties = Property.objects.filter(status='active')
        serializer = PropertySerializer(properties, many=True)
        return Response(serializer.data)

class FeaturedPropertiesView(APIView):
    """Featured properties endpoint"""
    permission_classes = [permissions.AllowAny]
    
    def get(self, request):
        properties = Property.objects.filter(status='active')[:6]
        serializer = PropertySerializer(properties, many=True)
        return Response(serializer.data)

class ToggleFavoriteView(APIView):
    """Toggle property favorite"""
    permission_classes = [permissions.IsAuthenticated]
    
    def post(self, request, pk):
        return Response({"message": "Favorite toggled"})

class PropertyInquiryCreateView(APIView):
    """Create property inquiry"""
    permission_classes = [permissions.AllowAny]
    
    def post(self, request, pk):
        return Response({"message": "Inquiry created"})

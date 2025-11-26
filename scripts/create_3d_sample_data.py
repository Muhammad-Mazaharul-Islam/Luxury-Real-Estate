#!/usr/bin/env python
"""
Create sample 3D model data for properties
"""
import os
import sys
import django

# Setup Django environment
sys.path.append('/Users/Mazaharul/Desktop/Luxury Real Estate Platform/django_backend')
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'luxury_real_estate.settings')
django.setup()

from properties.models import Property
from properties.models_3d import Property3DModel, PropertyImage3D, PropertyVirtualTour3D
from django.core.files.base import ContentFile
import json

def create_sample_3d_data():
    """Create sample 3D model data for all properties"""
    
    properties = Property.objects.all()
    print(f"Found {properties.count()} properties")
    
    for property_obj in properties:
        print(f"\nCreating 3D data for: {property_obj.name}")
        
        # Create a sample 3D model
        model_3d = Property3DModel.objects.create(
            property_obj=property_obj,
            title=f"{property_obj.name} - Virtual Model",
            description=f"Interactive 3D model of {property_obj.name}",
            model_type='full_property',
            file_format='glb',
            file_size=5242880,  # 5MB
            polygon_count=50000,
            vertex_count=75000,
            camera_position={
                'x': 5, 'y': 5, 'z': 5,
                'rotationX': 0, 'rotationY': 0.5, 'rotationZ': 0
            },
            lighting_config={
                'ambient': 0.4,
                'directional': 0.6,
                'shadows': True
            },
            is_featured=True,
            is_active=True,
            quality_level='high',
            order=1,
            has_animations=False,
            has_interactions=True,
            interactive_hotspots=[
                {"id": 1, "x": 0, "y": 1, "z": 0, "title": "Living Room", "description": "Spacious living area"},
                {"id": 2, "x": 2, "y": 1, "z": 1, "title": "Kitchen", "description": "Modern kitchen with premium appliances"}
            ]
        )
        
        # Create fake model file path (for demo purposes)
        model_3d.model_file = f'properties/models_3d/{property_obj.id}/model.glb'
        model_3d.save()
        print(f"  ✓ Created 3D model: {model_3d.title}")
        
        # Create a sample virtual tour
        virtual_tour = PropertyVirtualTour3D.objects.create(
            property_obj=property_obj,
            title=f"{property_obj.name} - Virtual Tour",
            description=f"Complete virtual walkthrough of {property_obj.name}",
            tour_url="https://demo-tour.example.com/embed",
            provider='matterport',
            embed_code='<iframe src="https://demo-tour.example.com/embed" width="100%" height="400"></iframe>',
            duration_minutes=15,
            hotspot_count=8,
            is_featured=True,
            is_active=True,
            access_level='public'
        )
        print(f"  ✓ Created virtual tour: {virtual_tour.title}")
        
        # Create some sample images
        for i in range(3):
            image_3d = PropertyImage3D.objects.create(
                property_obj=property_obj,
                title=f"{property_obj.name} - View {i+1}",
                description=f"Professional photograph {i+1}",
                alt_text=f"View {i+1} of {property_obj.name}",
                is_primary=(i == 0),
                is_360_view=False,
                is_featured=(i < 2),
                view_angle=f"angle_{i+1}",
                room_type='living_room' if i == 0 else 'bedroom' if i == 1 else 'kitchen',
                sort_order=i+1
            )
            # Create fake image path
            image_3d.image = f'properties/images/{property_obj.id}/image_{i+1}.jpg'
            image_3d.save()
            print(f"  ✓ Created image: {image_3d.title}")

    print(f"\n✅ Sample 3D data creation completed!")
    print(f"Created data for {properties.count()} properties")

if __name__ == '__main__':
    create_sample_3d_data()
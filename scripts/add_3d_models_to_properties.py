#!/usr/bin/env python
"""
Add 3D models to all existing properties
"""
import os
import sys
import django
from pathlib import Path

# Setup Django environment - works on both Windows and Unix
BASE_DIR = Path(__file__).resolve().parent.parent
sys.path.append(str(BASE_DIR / 'django_backend'))
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'luxury_real_estate.settings')
django.setup()

from properties.models import Property
from properties.models_3d import Property3DModel, PropertyImage3D, PropertyVirtualTour3D

def add_3d_models():
    """Add 3D models to all properties that don't have them"""
    
    properties = Property.objects.all()
    print(f"Found {properties.count()} properties")
    
    added_count = 0
    
    for prop in properties:
        # Check if property already has 3D models
        existing_models = Property3DModel.objects.filter(property_obj=prop).count()
        
        if existing_models > 0:
            print(f"✓ {prop.name} already has {existing_models} 3D model(s)")
            continue
        
        print(f"\nAdding 3D data for: {prop.name}")
        
        # Create a 3D model
        model = Property3DModel.objects.create(
            property_obj=prop,
            title=f"{prop.name} - 3D Model",
            description=f"Interactive 3D model of {prop.name}",
            model_type='full_property',
            file_format='glb',
            model_file=f'properties/models_3d/{prop.id}/property_model.glb',
            file_size=5242880,  # 5MB
            polygon_count=50000,
            vertex_count=75000,
            camera_position={'x': 5.0, 'y': 5.0, 'z': 5.0, 'rotationX': 0, 'rotationY': 0.5, 'rotationZ': 0},
            is_featured=True,
            is_active=True,
            quality_level='high',
            order=1,
            has_animations=False,
            has_interactions=True,
            interactive_hotspots=[
                {
                    "id": 1,
                    "x": 0, "y": 1.5, "z": 0,
                    "title": "Living Room",
                    "description": "Spacious living area with modern furnishings",
                    "label": "Living Room"
                },
                {
                    "id": 2,
                    "x": 3, "y": 1.5, "z": 0,
                    "title": "Master Bedroom",
                    "description": "Luxurious master bedroom with ensuite",
                    "label": "Master Bedroom"
                },
                {
                    "id": 3,
                    "x": -3, "y": 1.5, "z": 0,
                    "title": "Kitchen",
                    "description": "State-of-the-art kitchen with premium appliances",
                    "label": "Kitchen"
                }
            ]
        )
        print(f"  ✓ Created 3D model: {model.title}")
        
        # Create virtual tour
        tour = PropertyVirtualTour3D.objects.create(
            property_obj=prop,
            title=f"{prop.name} - Virtual Tour",
            description=f"360° virtual walkthrough of {prop.name}",
            tour_type='interactive',
            tour_data={
                'url': f"https://my.matterport.com/show/?m=demo_{prop.id}",
                'provider': 'matterport',
                'embed_code': f'<iframe width="853" height="480" src="https://my.matterport.com/show/?m=demo_{prop.id}" frameborder="0" allowfullscreen allow="xr-spatial-tracking"></iframe>',
                'duration_minutes': 12,
                'hotspot_count': 8
            },
            is_featured=True,
            is_active=True
        )
        print(f"  ✓ Created virtual tour: {tour.title}")
        
        # Create sample 3D images
        image_types = [
            ('Exterior View', 'exterior', True),
            ('Living Room', 'living_room', True),
            ('Kitchen', 'kitchen', False),
            ('Master Bedroom', 'bedroom', False),
        ]
        
        for idx, (title, room_type, is_featured) in enumerate(image_types):
            image = PropertyImage3D.objects.create(
                property_obj=prop,
                title=f"{prop.name} - {title}",
                description=f"Professional {title.lower()} photograph",
                alt_text=f"{title} of {prop.name}",
                image=f'properties/images_3d/{prop.id}/image_{idx+1}.jpg',
                is_primary=(idx == 0),
                is_featured=is_featured,
                room_type=room_type,
                order=idx + 1
            )
            print(f"  ✓ Created image: {image.title}")
        
        added_count += 1
    
    print(f"\n✅ Completed! Added 3D data to {added_count} properties")
    
    # Summary
    total_models = Property3DModel.objects.count()
    total_tours = PropertyVirtualTour3D.objects.count()
    total_images = PropertyImage3D.objects.count()
    
    print(f"\n📊 Summary:")
    print(f"   Total 3D Models: {total_models}")
    print(f"   Total Virtual Tours: {total_tours}")
    print(f"   Total 3D Images: {total_images}")

if __name__ == '__main__':
    add_3d_models()

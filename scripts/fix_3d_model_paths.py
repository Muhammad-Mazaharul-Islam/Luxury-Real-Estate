#!/usr/bin/env python
"""
Fix 3D model paths to use existing GLB files based on property type
"""
import os
import sys
import django
from pathlib import Path

# Setup Django environment
BASE_DIR = Path(__file__).resolve().parent.parent
sys.path.append(str(BASE_DIR / 'django_backend'))
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'luxury_real_estate.settings')
django.setup()

from properties.models import Property
from properties.models_3d import Property3DModel

# Map property types to existing 3D model files
MODEL_MAPPING = {
    'villa': 'properties/3d_models/beverly_hills_villa.glb',
    'house': 'properties/3d_models/house_model.glb',
    'condo': 'properties/3d_models/miami_beach_condo.glb',
    'apartment': 'properties/3d_models/miami_beach_condo.glb',  # Use condo model
    'penthouse': 'properties/3d_models/house_model.glb',  # Use house model
    'townhouse': 'properties/3d_models/sample_house.glb',  # Use sample house
}

def fix_model_paths():
    """Update all 3D models to use existing GLB files"""
    
    models = Property3DModel.objects.all()
    print(f"Found {models.count()} 3D models to update")
    
    updated_count = 0
    
    for model in models:
        prop = model.property_obj
        property_type = prop.property_type.lower()
        
        # Get appropriate model file
        model_file = MODEL_MAPPING.get(property_type, 'properties/3d_models/sample_house.glb')
        
        # Only update if it's different
        if model.model_file != model_file:
            old_file = model.model_file
            model.model_file = model_file
            model.save()
            print(f"✓ Updated: {prop.name}")
            print(f"  Type: {property_type}")
            print(f"  Old: {old_file}")
            print(f"  New: {model_file}")
            updated_count += 1
        else:
            print(f"✓ Already correct: {prop.name} ({property_type})")
    
    print(f"\n✅ Updated {updated_count} 3D models")
    
    # Summary by type
    print(f"\n📊 Summary by property type:")
    for prop_type, model_file in MODEL_MAPPING.items():
        count = Property3DModel.objects.filter(
            property_obj__property_type__iexact=prop_type
        ).count()
        if count > 0:
            print(f"   {prop_type.capitalize()}: {count} properties → {model_file}")

if __name__ == '__main__':
    fix_model_paths()

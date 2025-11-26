#!/usr/bin/env python
"""
Update 3D model mapping to use better models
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

# Updated mapping with better models
MODEL_MAPPING = {
    'villa': 'properties/3d_models/beverly_hills_villa.glb',
    'house': 'properties/3d_models/luxury_house.glb',  # Use villa model for houses (better quality)
    'condo': 'properties/3d_models/miami_beach_condo.glb',
    'apartment': 'properties/3d_models/miami_beach_condo.glb',
    'penthouse': 'properties/3d_models/miami_beach_condo.glb',  # Use condo for penthouses
    'townhouse': 'properties/3d_models/townhouse_model.glb',  # Use house model copy
}

def update_models():
    """Update models to use better quality GLB files"""
    
    models = Property3DModel.objects.all()
    print(f"Updating {models.count()} 3D models...")
    
    updated = 0
    for model in models:
        prop = model.property_obj
        property_type = prop.property_type.lower()
        
        new_file = MODEL_MAPPING.get(property_type, 'properties/3d_models/house_model.glb')
        
        if model.model_file != new_file:
            model.model_file = new_file
            model.save()
            print(f"✓ {prop.name} ({property_type}) → {new_file}")
            updated += 1
    
    print(f"\n✅ Updated {updated} models")
    
    # Summary
    print(f"\n📊 Final distribution:")
    for prop_type, model_file in MODEL_MAPPING.items():
        count = Property3DModel.objects.filter(
            property_obj__property_type__iexact=prop_type
        ).count()
        if count > 0:
            print(f"   {prop_type.capitalize()}: {count} → {model_file.split('/')[-1]}")

if __name__ == '__main__':
    update_models()

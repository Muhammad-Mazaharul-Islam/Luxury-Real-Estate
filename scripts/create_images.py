import os
import django

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'luxury_real_estate.settings')
django.setup()

from properties.models import Property
from properties.models_3d import PropertyImage3D

properties = Property.objects.all()
print(f'Creating sample images for {properties.count()} properties')

for prop in properties:
    print(f'Creating images for: {prop.name}')
    rooms = ['living_room', 'kitchen', 'bedroom', 'bathroom', 'exterior']
    for j, room in enumerate(rooms):
        room_title = room.replace('_', ' ').title()
        room_desc = room.replace('_', ' ')
        
        image = PropertyImage3D.objects.create(
            property_obj=prop,
            image=f'properties/images/{room}_sample.jpg',
            title=f'{room_title} - {prop.name}',
            description=f'High-quality image of the {room_desc}',
            alt_text=f'{room_title} view',
            room_type=room,
            order=j,
            is_primary=(j == 0),
            is_featured=(j < 3),
            width=1920,
            height=1080,
            file_size=512000
        )
        print(f'  Created image: {image.title}')

print('Final verification:')
print(f'Total 3D Images: {PropertyImage3D.objects.count()}')
"""
Generate Miami Beach Oceanfront Condo 3D model
Colors: Dark Gray #1A1A1A and Luxury Gold #D4AF37
"""
import trimesh
import numpy as np
import os

def hex_to_rgb(hex_color):
    hex_color = hex_color.lstrip('#')
    return tuple(int(hex_color[i:i+2], 16) for i in (0, 2, 4)) + (255,)

def create_box(width, height, depth, color):
    box = trimesh.creation.box(extents=[width, height, depth])
    box.visual.vertex_colors = color
    return box

DARK_GRAY = hex_to_rgb('#1A1A1A')
CHARCOAL = (35, 35, 35, 255)
LUXURY_GOLD = hex_to_rgb('#D4AF37')
GLASS_DARK = (20, 20, 25, 220)
OCEAN_BLUE = (14, 165, 233, 200)

print("🏗️  Creating Miami Beach Oceanfront Condo...")

# Mid-rise condo tower (6 floors)
# Base section
base = create_box(7, 2, 5, DARK_GRAY)
base.apply_translation([0, 1, 0])

# Mid section
mid = create_box(6.8, 2.5, 4.8, CHARCOAL)
mid.apply_translation([0, 3.25, 0])

# Upper section
upper = create_box(6.6, 2, 4.6, DARK_GRAY)
upper.apply_translation([0, 5.5, 0])

# Penthouse top
penthouse = create_box(5, 1.5, 3.5, CHARCOAL)
penthouse.apply_translation([0, 7.25, 0])

# Gold balcony rails (wraparound)
def create_balcony_rail(y_level, width):
    rail_front = create_box(width, 0.08, 0.06, LUXURY_GOLD)
    rail_front.apply_translation([0, y_level, width/2.8 + 0.15])
    
    rail_left = create_box(0.06, 0.08, width/1.4, LUXURY_GOLD)
    rail_left.apply_translation([-width/2 + 0.03, y_level, 0])
    
    rail_right = create_box(0.06, 0.08, width/1.4, LUXURY_GOLD)
    rail_right.apply_translation([width/2 - 0.03, y_level, 0])
    
    return [rail_front, rail_left, rail_right]

balconies = []
balconies.extend(create_balcony_rail(2, 7))
balconies.extend(create_balcony_rail(4.5, 6.8))
balconies.extend(create_balcony_rail(6.5, 6.6))
balconies.extend(create_balcony_rail(8, 5))

# Gold floor dividers
dividers = []
for y in [2.05, 4.55, 6.55]:
    div = create_box(7.2, 0.1, 5.2, LUXURY_GOLD)
    div.apply_translation([0, y, 0])
    dividers.append(div)

# Large glass facades (oceanfront views)
glass_front_base = create_box(6.6, 1.8, 0.08, GLASS_DARK)
glass_front_base.apply_translation([0, 1, 2.56])

glass_front_mid = create_box(6.4, 2.3, 0.08, GLASS_DARK)
glass_front_mid.apply_translation([0, 3.25, 2.46])

glass_front_upper = create_box(6.2, 1.8, 0.08, GLASS_DARK)
glass_front_upper.apply_translation([0, 5.5, 2.36])

glass_penthouse = create_box(4.6, 1.3, 0.08, GLASS_DARK)
glass_penthouse.apply_translation([0, 7.25, 1.81])

# Side glass
glass_side_left = create_box(0.08, 6, 4.6, GLASS_DARK)
glass_side_left.apply_translation([-3.46, 4, 0])

glass_side_right = create_box(0.08, 6, 4.6, GLASS_DARK)
glass_side_right.apply_translation([3.46, 4, 0])

# Entrance
entrance_gold = create_box(2.5, 2.5, 0.12, LUXURY_GOLD)
entrance_gold.apply_translation([0, 1.25, 2.6])

entrance_door = create_box(2.3, 2.3, 0.08, GLASS_DARK)
entrance_door.apply_translation([0, 1.25, 2.62])

# Rooftop features
roof_crown = create_box(5.2, 0.2, 3.7, LUXURY_GOLD)
roof_crown.apply_translation([0, 8.1, 0])

# Gold corner accent beams
corner_beams = []
for x_sign in [-1, 1]:
    for z_sign in [-1, 1]:
        beam = create_box(0.15, 6.5, 0.15, LUXURY_GOLD)
        beam.apply_translation([x_sign * 3.37, 4.25, z_sign * 2.37])
        corner_beams.append(beam)

# Windows grid
windows = []
for floor_y in [1, 3.25, 5.5]:
    for x_off in [-2.5, -1, 0.5, 2]:
        frame = create_box(0.75, 0.85, 0.04, LUXURY_GOLD)
        frame.apply_translation([x_off, floor_y, 2.58])
        glass = create_box(0.65, 0.75, 0.02, GLASS_DARK)
        glass.apply_translation([x_off, floor_y, 2.56])
        windows.extend([frame, glass])

# Beach plaza
beach_plaza = create_box(9, 0.1, 7, CHARCOAL)
beach_plaza.apply_translation([0, 0.05, 0])

# Gold trim around base
gold_border = create_box(9.2, 0.04, 7.2, LUXURY_GOLD)
gold_border.apply_translation([0, 0.12, 0])

# Ocean water feature
ocean = create_box(8, 0.12, 4, OCEAN_BLUE)
ocean.apply_translation([0, 0.06, 4.5])

print("🔧 Assembling condo...")
all_meshes = [
    base, mid, upper, penthouse,
    glass_front_base, glass_front_mid, glass_front_upper, glass_penthouse,
    glass_side_left, glass_side_right,
    entrance_gold, entrance_door,
    roof_crown, beach_plaza, gold_border, ocean
] + balconies + dividers + corner_beams + windows

condo_scene = trimesh.Scene(all_meshes)

output_path = os.path.join(os.path.dirname(__file__), 'media', 'properties', '3d_models', 'miami_beach_condo.glb')
os.makedirs(os.path.dirname(output_path), exist_ok=True)

condo_scene.export(output_path, file_type='glb')
print(f"✅ Miami Beach Condo created! Size: {os.path.getsize(output_path) / 1024:.2f} KB")

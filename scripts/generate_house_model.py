"""
Generate a photorealistic modern luxury property 3D model
Colors: Dark Gray #1A1A1A and Luxury Gold #D4AF37
"""
import trimesh
import numpy as np
import os

def hex_to_rgb(hex_color):
    """Convert hex color to RGB tuple"""
    hex_color = hex_color.lstrip('#')
    return tuple(int(hex_color[i:i+2], 16) for i in (0, 2, 4)) + (255,)

def create_box(width, height, depth, color):
    """Create a colored box mesh"""
    box = trimesh.creation.box(extents=[width, height, depth])
    box.visual.vertex_colors = color
    return box

# Realistic color palette - darker, more metallic
DARK_GRAY = hex_to_rgb('#1A1A1A')
CHARCOAL = (35, 35, 35, 255)  # Slightly lighter for depth
LUXURY_GOLD = hex_to_rgb('#D4AF37')
GOLD_METALLIC = (200, 165, 55, 255)  # More muted gold
GLASS_DARK = (20, 20, 25, 220)  # Very dark tinted glass

print("🏗️  Creating photorealistic luxury tower...")

# Main tower structure - tall modern building (3 sections)
# Lower section - dark gray
lower_section = create_box(6, 3, 4, DARK_GRAY)
lower_section.apply_translation([0, 1.5, 0])

# Middle section - charcoal (creates depth variation)
middle_section = create_box(5.8, 3.5, 3.8, CHARCOAL)
middle_section.apply_translation([0, 5, 0])

# Upper section - dark gray with gold accents
upper_section = create_box(5.6, 2.5, 3.6, DARK_GRAY)
upper_section.apply_translation([0, 8, 0])

# Penthouse top - smaller, luxury gold framed
penthouse = create_box(4, 1.5, 2.5, CHARCOAL)
penthouse.apply_translation([0, 10, 0])

# Gold structural frames (vertical lines - modern architecture)
def create_vertical_beam(x, z, height, y_start):
    beam = create_box(0.15, height, 0.15, LUXURY_GOLD)
    beam.apply_translation([x, y_start + height/2, z])
    return beam

vertical_beams = []
# Front corners
vertical_beams.append(create_vertical_beam(-2.9, 1.9, 7, 0))
vertical_beams.append(create_vertical_beam(2.9, 1.9, 7, 0))
# Back corners
vertical_beams.append(create_vertical_beam(-2.9, -1.9, 7, 0))
vertical_beams.append(create_vertical_beam(2.9, -1.9, 7, 0))
# Mid beams
vertical_beams.append(create_vertical_beam(0, 1.9, 7, 0))
vertical_beams.append(create_vertical_beam(0, -1.9, 7, 0))

# Horizontal gold bands (floor separators)
def create_horizontal_band(y, width, depth):
    band = create_box(width, 0.12, depth, LUXURY_GOLD)
    band.apply_translation([0, y, 0])
    return band

bands = []
bands.append(create_horizontal_band(3, 6.2, 4.2))
bands.append(create_horizontal_band(6.5, 6, 4))
bands.append(create_horizontal_band(9.25, 5.8, 3.8))
bands.append(create_horizontal_band(10.75, 4.2, 2.7))

# Large glass facades (dark tinted glass - very reflective look)
# Front facade
glass_front_lower = create_box(5.6, 2.7, 0.08, GLASS_DARK)
glass_front_lower.apply_translation([0, 1.5, 2.06])

glass_front_middle = create_box(5.4, 3.2, 0.08, GLASS_DARK)
glass_front_middle.apply_translation([0, 5, 1.96])

glass_front_upper = create_box(5.2, 2.2, 0.08, GLASS_DARK)
glass_front_upper.apply_translation([0, 8, 1.86])

# Side facades
glass_side_right = create_box(0.08, 7, 3.6, GLASS_DARK)
glass_side_right.apply_translation([2.96, 4.5, 0])

glass_side_left = create_box(0.08, 7, 3.6, GLASS_DARK)
glass_side_left.apply_translation([-2.96, 4.5, 0])

# Rooftop features
# Gold crown/cornice
crown = create_box(4.3, 0.25, 2.8, LUXURY_GOLD)
crown.apply_translation([0, 10.85, 0])

# Helipad marking (gold circle on top)
helipad = trimesh.creation.cylinder(radius=0.8, height=0.05)
helipad.visual.vertex_colors = GOLD_METALLIC
rotation_matrix = trimesh.transformations.rotation_matrix(np.pi/2, [1, 0, 0])
helipad.apply_transform(rotation_matrix)
helipad.apply_translation([0, 11, 0])

# Ground level - modern plaza
plaza = create_box(8, 0.15, 6, CHARCOAL)
plaza.apply_translation([0, 0.075, 0])

# Gold entrance portal
entrance_frame_vertical_left = create_box(0.2, 2.5, 0.2, LUXURY_GOLD)
entrance_frame_vertical_left.apply_translation([-1.2, 1.25, 2.12])

entrance_frame_vertical_right = create_box(0.2, 2.5, 0.2, LUXURY_GOLD)
entrance_frame_vertical_right.apply_translation([1.2, 1.25, 2.12])

entrance_frame_horizontal = create_box(2.6, 0.2, 0.2, LUXURY_GOLD)
entrance_frame_horizontal.apply_translation([0, 2.6, 2.12])

# Dark glass door
entrance_door = create_box(2.2, 2.3, 0.1, GLASS_DARK)
entrance_door.apply_translation([0, 1.25, 2.1])

# Luxury gold door handles
handle_left = create_box(0.08, 0.8, 0.12, GOLD_METALLIC)
handle_left.apply_translation([-0.9, 1.25, 2.13])

handle_right = create_box(0.08, 0.8, 0.12, GOLD_METALLIC)
handle_right.apply_translation([0.9, 1.25, 2.13])

# Window grid (small individual windows for realism)
def create_window(x, y, z, rotation_y=0):
    # Thin gold frame
    frame = create_box(0.9, 1.1, 0.05, GOLD_METALLIC)
    if rotation_y != 0:
        rotation_matrix = trimesh.transformations.rotation_matrix(rotation_y, [0, 1, 0])
        frame.apply_transform(rotation_matrix)
    frame.apply_translation([x, y, z])
    
    # Dark glass pane (slightly behind frame)
    glass = create_box(0.8, 1.0, 0.03, GLASS_DARK)
    if rotation_y != 0:
        rotation_matrix = trimesh.transformations.rotation_matrix(rotation_y, [0, 1, 0])
        glass.apply_transform(rotation_matrix)
    glass.apply_translation([x, y, z - 0.01])
    
    return [frame, glass]

# Front windows array (grid pattern)
windows = []
for floor_y in [1.5, 3.5, 5.5, 7.5, 9]:
    for x_offset in [-2, 0, 2]:
        if not (floor_y == 1.5 and abs(x_offset) <= 1.2):  # Skip entrance area
            windows.extend(create_window(x_offset, floor_y, 2.06))

# Side windows
for floor_y in [2, 4, 6, 8]:
    for z_offset in [-1.2, 0, 1.2]:
        windows.extend(create_window(2.96, floor_y, z_offset, np.pi/2))
        windows.extend(create_window(-2.96, floor_y, z_offset, np.pi/2))

# Gold accent lighting strips (thin horizontal lines)
accent_lights = []
for y_level in [2.5, 4.5, 6.7, 8.5]:
    light = create_box(5.8, 0.04, 0.04, LUXURY_GOLD)
    light.apply_translation([0, y_level, 2.05])
    accent_lights.append(light)

# Modern base pillars (dark gray support columns)
def create_pillar(x, z):
    pillar = create_box(0.4, 1.3, 0.4, CHARCOAL)
    pillar.apply_translation([x, 0.65, z])
    # Gold capital
    capital = create_box(0.5, 0.1, 0.5, LUXURY_GOLD)
    capital.apply_translation([x, 1.35, z])
    return [pillar, capital]

pillars = []
pillars.extend(create_pillar(-2.5, 2.5))
pillars.extend(create_pillar(2.5, 2.5))

# Combine all meshes
print("🔧 Assembling photorealistic model...")
all_meshes = [
    lower_section,
    middle_section,
    upper_section,
    penthouse,
    glass_front_lower,
    glass_front_middle,
    glass_front_upper,
    glass_side_right,
    glass_side_left,
    crown,
    helipad,
    plaza,
    entrance_frame_vertical_left,
    entrance_frame_vertical_right,
    entrance_frame_horizontal,
    entrance_door,
    handle_left,
    handle_right,
] + vertical_beams + bands + windows + accent_lights + pillars

tower_scene = trimesh.Scene(all_meshes)

# Export to GLB
output_path = os.path.join(os.path.dirname(__file__), 'media', 'properties', '3d_models', 'house_model.glb')
os.makedirs(os.path.dirname(output_path), exist_ok=True)

print(f"💾 Exporting photorealistic model...")
tower_scene.export(output_path, file_type='glb')

file_size = os.path.getsize(output_path)
print(f"✅ Photorealistic luxury tower created!")
print(f"🎨 Dark Gray (#1A1A1A) + Luxury Gold (#D4AF37)")
print(f"🏢 Features: Glass facades, gold structural beams, modern tower design")
print(f"📊 File size: {file_size / 1024:.2f} KB")
print(f"📁 Path: {output_path}")

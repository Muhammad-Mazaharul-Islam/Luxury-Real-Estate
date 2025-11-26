"""
Generate Beverly Hills Modern Villa 3D model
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

print("🏗️  Creating Beverly Hills Modern Villa...")

# Main villa sections - horizontal luxury design
# Left wing
left_wing = create_box(4, 2.5, 3, DARK_GRAY)
left_wing.apply_translation([-4, 1.25, 0])

# Center main section (taller)
center_section = create_box(5, 3.5, 4, CHARCOAL)
center_section.apply_translation([0, 1.75, 0])

# Right wing
right_wing = create_box(4, 2.5, 3, DARK_GRAY)
right_wing.apply_translation([4, 1.25, 0])

# Gold crown trim on center
crown = create_box(5.2, 0.15, 4.2, LUXURY_GOLD)
crown.apply_translation([0, 3.58, 0])

# Flat modern roofs
roof_left = create_box(4.2, 0.12, 3.2, CHARCOAL)
roof_left.apply_translation([-4, 2.56, 0])

roof_center = create_box(5.2, 0.12, 4.2, DARK_GRAY)
roof_center.apply_translation([0, 3.56, 0])

roof_right = create_box(4.2, 0.12, 3.2, CHARCOAL)
roof_right.apply_translation([4, 2.56, 0])

# Large glass walls
glass_center_front = create_box(4.6, 3.2, 0.08, GLASS_DARK)
glass_center_front.apply_translation([0, 1.75, 2.06])

glass_left_front = create_box(3.6, 2.2, 0.08, GLASS_DARK)
glass_left_front.apply_translation([-4, 1.25, 1.56])

glass_right_front = create_box(3.6, 2.2, 0.08, GLASS_DARK)
glass_right_front.apply_translation([4, 1.25, 1.56])

# Gold entrance
entrance_frame = create_box(2, 2.8, 0.15, LUXURY_GOLD)
entrance_frame.apply_translation([0, 1.5, 2.1])

entrance_door = create_box(1.8, 2.6, 0.1, GLASS_DARK)
entrance_door.apply_translation([0, 1.5, 2.12])

# Gold vertical accent beams
beams = []
for x_pos in [-2.2, 2.2]:
    beam = create_box(0.12, 3.5, 0.12, LUXURY_GOLD)
    beam.apply_translation([x_pos, 1.75, 2.05])
    beams.append(beam)

# Gold horizontal bands
bands = []
band1 = create_box(12, 0.08, 0.08, LUXURY_GOLD)
band1.apply_translation([0, 2.5, 1.8])
bands.append(band1)

# Base/plaza
plaza = create_box(13, 0.12, 8, CHARCOAL)
plaza.apply_translation([0, 0.06, 0])

# Gold border trim
border_front = create_box(13.2, 0.04, 0.08, LUXURY_GOLD)
border_front.apply_translation([0, 0.14, 4.04])

border_back = create_box(13.2, 0.04, 0.08, LUXURY_GOLD)
border_back.apply_translation([0, 0.14, -4.04])

# Windows
windows = []
# Center windows
for x_off in [-1.5, 0, 1.5]:
    for y_off in [1.2, 2.5]:
        frame = create_box(0.8, 0.9, 0.05, LUXURY_GOLD)
        frame.apply_translation([x_off, y_off, 2.08])
        glass = create_box(0.7, 0.8, 0.03, GLASS_DARK)
        glass.apply_translation([x_off, y_off, 2.06])
        windows.extend([frame, glass])

# Side wing windows
for wing_x in [-4, 4]:
    for x_off in [-1, 1]:
        frame = create_box(0.7, 0.8, 0.05, LUXURY_GOLD)
        frame.apply_translation([wing_x + x_off, 1.25, 1.58])
        glass = create_box(0.6, 0.7, 0.03, GLASS_DARK)
        glass.apply_translation([wing_x + x_off, 1.25, 1.56])
        windows.extend([frame, glass])

# Pool in front
pool = trimesh.creation.box(extents=[8, 0.15, 3])
pool.visual.vertex_colors = (14, 165, 233, 220)
pool.apply_translation([0, 0.08, 5.5])

pool_edge = create_box(8.2, 0.04, 3.2, LUXURY_GOLD)
pool_edge.apply_translation([0, 0.16, 5.5])

print("🔧 Assembling villa...")
all_meshes = [
    left_wing, center_section, right_wing,
    crown, roof_left, roof_center, roof_right,
    glass_center_front, glass_left_front, glass_right_front,
    entrance_frame, entrance_door,
    plaza, border_front, border_back,
    pool, pool_edge
] + beams + bands + windows

villa_scene = trimesh.Scene(all_meshes)

output_path = os.path.join(os.path.dirname(__file__), 'media', 'properties', '3d_models', 'beverly_hills_villa.glb')
os.makedirs(os.path.dirname(output_path), exist_ok=True)

villa_scene.export(output_path, file_type='glb')
print(f"✅ Beverly Hills Villa created! Size: {os.path.getsize(output_path) / 1024:.2f} KB")

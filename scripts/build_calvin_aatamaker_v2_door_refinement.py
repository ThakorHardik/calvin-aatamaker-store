import math
import os
import bpy
import bmesh

bpy.ops.wm.read_factory_settings(use_empty=True)

scene = bpy.context.scene
scene.unit_settings.system = "METRIC"
scene.unit_settings.scale_length = 1.0

COLLECTIONS = [
    "Cabinet",
    "Front_Door",
    "Front_Print_Surface",
    "Drawer_Recess",
    "CALVIN_Logo",
    "Left_Wing_Panels",
    "Side_Details",
    "Top_Assembly",
    "Caster_Wheels",
]
col_map = {}
for name in COLLECTIONS:
    c = bpy.data.collections.new(name)
    scene.collection.children.link(c)
    col_map[name] = c


def link_to(obj, col_name):
    for c in list(obj.users_collection):
        c.objects.unlink(obj)
    col_map[col_name].objects.link(obj)


def make_mat(name, color, metallic=0.1, roughness=0.5):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    if bsdf:
        bsdf.inputs["Base Color"].default_value = (*color, 1.0)
        bsdf.inputs["Metallic"].default_value = metallic
        bsdf.inputs["Roughness"].default_value = roughness
    return mat


mat_charcoal = make_mat("SatinGraphiteBody", (0.091, 0.099, 0.109), metallic=0.22, roughness=0.44)
mat_door_black = make_mat("WhiteDoorFrame", (0.96, 0.96, 0.95), metallic=0.05, roughness=0.38)
mat_recess = make_mat("RecessContrast", (0.22, 0.22, 0.24), metallic=0.15, roughness=0.35)
mat_vent_dark = make_mat("VentGraphite", (0.018, 0.022, 0.025), metallic=0.25, roughness=0.46)
mat_vent_louver = make_mat("VentLouverCharcoal", (0.034, 0.040, 0.047), metallic=0.35, roughness=0.38)
mat_vent_cavity = make_mat("VentCavity", (0.005, 0.006, 0.008), metallic=0.05, roughness=0.85)
mat_screw_metal = make_mat("ScrewMetal", (0.42, 0.43, 0.45), metallic=0.85, roughness=0.30)
mat_hinge_brushed = make_mat("HingeBrushed", (0.50, 0.51, 0.53), metallic=0.88, roughness=0.28)
mat_handle_matte = make_mat("HandleMatte", (0.04, 0.04, 0.045), metallic=0.20, roughness=0.55)
mat_drawer_grey = make_mat("Drawer_Side_Grey", (0.584, 0.584, 0.558), metallic=0.0, roughness=0.5)
mat_rubber = make_mat("DarkRubberWheel", (0.08, 0.08, 0.09), metallic=0.05, roughness=0.82)
mat_print = make_mat("PrintSurface", (0.99, 0.99, 0.99), metallic=0.02, roughness=0.35)
mat_chrome = make_mat("ChromeLatch", (0.75, 0.77, 0.80), metallic=0.85, roughness=0.25)

# Real CALVIN Logo texture material
mat_logo = bpy.data.materials.new(name="CALVIN_Logo_Mat")
mat_logo.use_nodes = True
bsdf_logo = mat_logo.node_tree.nodes.get("Principled BSDF")
tex_node = mat_logo.node_tree.nodes.new("ShaderNodeTexImage")
logo_path = os.path.abspath("public/images/calvin-aatamaker-logo.png")
if os.path.exists(logo_path):
    tex_node.image = bpy.data.images.load(logo_path)
if bsdf_logo:
    mat_logo.node_tree.links.new(tex_node.outputs["Color"], bsdf_logo.inputs["Base Color"])
    bsdf_logo.inputs["Roughness"].default_value = 0.30


def add_beveled_box(name, col_name, mat, center, size, bevel_width=0.002):
    mesh = bpy.data.meshes.new(name)
    obj = bpy.data.objects.new(name, mesh)
    link_to(obj, col_name)

    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.scale(bm, vec=size, verts=bm.verts)
    if bevel_width > 0:
        bmesh.ops.bevel(bm, geom=list(bm.edges), offset=bevel_width, segments=2, affect="EDGES")
    bm.to_mesh(mesh)
    bm.free()

    obj.location = center
    obj.data.materials.append(mat)
    return obj


# Preserved V2 Body (400 mm front width x 500 mm side depth x 900 mm height)
for wname, (wx, wy) in [
    ("Caster_Wheel_FL", (-0.14, -0.18)),
    ("Caster_Wheel_FR", (0.14, -0.18)),
    ("Caster_Wheel_BL", (-0.14, 0.18)),
    ("Caster_Wheel_BR", (0.14, 0.18)),
]:
    bpy.ops.mesh.primitive_cylinder_add(
        vertices=24, radius=0.025, depth=0.042, location=(wx, wy, 0.025), rotation=(0, math.pi / 2, 0)
    )
    w_obj = bpy.context.active_object
    w_obj.name = wname
    w_obj.data.materials.append(mat_rubber)
    link_to(w_obj, "Caster_Wheels")
    add_beveled_box(f"{wname}_Bracket", "Caster_Wheels", mat_charcoal, (wx, wy, 0.052), (0.036, 0.036, 0.016), 0.001)

add_beveled_box("Cabinet_Body", "Cabinet", mat_charcoal, (0.0, 0.01, 0.4675), (0.400, 0.480, 0.815), 0.003)
add_beveled_box("Top_Lid", "Top_Assembly", mat_charcoal, (0.0, 0.0, 0.8875), (0.400, 0.500, 0.025), 0.0025)
add_beveled_box("Left_Wing_Panel", "Left_Wing_Panels", mat_charcoal, (-0.201, 0.01, 0.4675), (0.006, 0.468, 0.795), 0.0015)
# Matching Left & Right Lower Side Vents (mirrored, industrial graphite + cavity + screws)
for side_label, vx_cav, vx_frame, vx_slat, vx_scr in [
    ("Left", -0.2045, -0.206, -0.208, -0.2088),
    ("Right", 0.2005, 0.202, 0.204, 0.2048),
]:
    add_beveled_box(
        f"Side_Vent_{side_label}_Cavity",
        "Side_Details",
        mat_vent_cavity,
        (vx_cav, 0.01, 0.24),
        (0.002, 0.112, 0.190),
        0.0,
    )
    add_beveled_box(
        f"Side_Vent_{side_label}_Frame",
        "Side_Details",
        mat_vent_dark,
        (vx_frame, 0.01, 0.24),
        (0.005, 0.122, 0.202),
        0.0012,
    )
    for i in range(8):
        add_beveled_box(
            f"Side_Vent_{side_label}_Slat_{i+1}",
            "Side_Details",
            mat_vent_louver,
            (vx_slat, 0.01, 0.165 + i * 0.021),
            (0.004, 0.104, 0.009),
            0.0006,
        )
    for sy, sz in [(-0.048, 0.150), (0.068, 0.150), (-0.048, 0.330), (0.068, 0.330)]:
        add_beveled_box(
            f"Side_Vent_{side_label}_Screw_{sy}_{sz}",
            "Side_Details",
            mat_screw_metal,
            (vx_scr, sy, sz),
            (0.002, 0.004, 0.004),
            0.0004,
        )

# Two Rear Ventilation Assemblies (Upper & Lower, cavity + support bar + 6 screws each)
for sec_label, vz in [("Upper", 0.575), ("Lower", 0.305)]:
    add_beveled_box(
        f"Rear_Vent_{sec_label}_Cavity",
        "Side_Details",
        mat_vent_cavity,
        (0.0, 0.2512, vz),
        (0.306, 0.002, 0.224),
        0.0,
    )
    add_beveled_box(
        f"Rear_Vent_{sec_label}_Frame",
        "Side_Details",
        mat_vent_dark,
        (0.0, 0.253, vz),
        (0.322, 0.004, 0.242),
        0.0012,
    )
    add_beveled_box(
        f"Rear_Vent_{sec_label}_SupportBar",
        "Side_Details",
        mat_vent_dark,
        (0.0, 0.2545, vz),
        (0.304, 0.003, 0.008),
        0.0005,
    )
    for i in range(11):
        sx = -0.135 + i * 0.027
        add_beveled_box(
            f"Rear_Vent_{sec_label}_Slat_{i+1}",
            "Side_Details",
            mat_vent_louver,
            (sx, 0.255, vz),
            (0.008, 0.004, 0.212),
            0.0006,
        )
    for fx, fz in [
        (-0.150, vz + 0.112), (0.0, vz + 0.112), (0.150, vz + 0.112),
        (-0.150, vz - 0.112), (0.0, vz - 0.112), (0.150, vz - 0.112),
    ]:
        add_beveled_box(
            f"Rear_Vent_{sec_label}_Screw_{fx}_{fz}",
            "Side_Details",
            mat_screw_metal,
            (fx, 0.256, fz),
            (0.005, 0.0025, 0.005),
            0.0004,
        )

# Rear Upper Hardware: Left & Right Brushed Metal Hinge Plates + Central Pull Handle
for h_label, hx in [("Left", -0.125), ("Right", 0.125)]:
    add_beveled_box(
        f"Rear_Hinge_{h_label}_Plate",
        "Side_Details",
        mat_hinge_brushed,
        (hx, 0.2525, 0.842),
        (0.056, 0.004, 0.022),
        0.0008,
    )
    add_beveled_box(
        f"Rear_Hinge_{h_label}_Pin",
        "Side_Details",
        mat_hinge_brushed,
        (hx, 0.255, 0.848),
        (0.044, 0.005, 0.005),
        0.001,
    )
    for sx in (hx - 0.020, hx + 0.020):
        add_beveled_box(
            f"Rear_Hinge_{h_label}_Screw_{sx}",
            "Side_Details",
            mat_screw_metal,
            (sx, 0.2552, 0.838),
            (0.004, 0.002, 0.004),
            0.0003,
        )

add_beveled_box("Rear_Pull_Handle_Base_L", "Side_Details", mat_handle_matte, (-0.028, 0.254, 0.842), (0.012, 0.008, 0.014), 0.001)
add_beveled_box("Rear_Pull_Handle_Base_R", "Side_Details", mat_handle_matte, (0.028, 0.254, 0.842), (0.012, 0.008, 0.014), 0.001)
add_beveled_box("Rear_Pull_Handle_Bar", "Side_Details", mat_handle_matte, (0.0, 0.260, 0.842), (0.068, 0.007, 0.010), 0.002)
add_beveled_box("Door_Latch", "Side_Details", mat_chrome, (-0.204, -0.235, 0.57), (0.008, 0.014, 0.024), 0.001)

# Refined Front Door Assembly
add_beveled_box("Front_Door_Frame", "Front_Door", mat_door_black, (0.0, -0.239, 0.4685), (0.396, 0.018, 0.807), 0.002)

# Curved Upper Recessed Grip (matching 2D customizer SVG profile)
grip_mesh = bpy.data.meshes.new("Front_Drawer_Recess")
grip_obj = bpy.data.objects.new("Front_Drawer_Recess", grip_mesh)
link_to(grip_obj, "Drawer_Recess")

bm = bmesh.new()
y_g = -0.2498
pts = [
    (-0.165, 0.872),
    (0.165, 0.872),
    (0.145, 0.862),
    (0.125, 0.846),
    (0.105, 0.836),
    (-0.105, 0.836),
    (-0.125, 0.846),
    (-0.145, 0.862),
]
verts_front = [bm.verts.new((x, y_g, z)) for x, z in pts]
verts_back = [bm.verts.new((x, y_g + 0.006, z)) for x, z in pts]
bm.faces.new(verts_front)
bm.faces.new(list(reversed(verts_back)))
for i in range(len(pts)):
    j = (i + 1) % len(pts)
    bm.faces.new((verts_front[i], verts_front[j], verts_back[j], verts_back[i]))
bm.to_mesh(grip_mesh)
bm.free()
grip_obj.data.materials.append(mat_recess)

# Drawer Side Grey Sections (#C8C8C3) beside Front_Drawer_Recess, leaving 6mm outer borders
for side_name, sx0, sx1 in [("Drawer_Side_Left", -0.192, -0.105), ("Drawer_Side_Right", 0.105, 0.192)]:
    s_mesh = bpy.data.meshes.new(side_name)
    s_obj = bpy.data.objects.new(side_name, s_mesh)
    link_to(s_obj, "Drawer_Recess")
    bm_s = bmesh.new()
    y_s = -0.2495
    sv0 = bm_s.verts.new((sx0, y_s, 0.836))
    sv1 = bm_s.verts.new((sx1, y_s, 0.836))
    sv2 = bm_s.verts.new((sx1, y_s, 0.872))
    sv3 = bm_s.verts.new((sx0, y_s, 0.872))
    bm_s.faces.new((sv0, sv1, sv2, sv3))
    bm_s.to_mesh(s_mesh)
    bm_s.free()
    s_obj.data.materials.append(mat_drawer_grey)

# Front_Print_Surface (UV-mapped 0..1 quad on -Y, 384 x 737 mm, 6mm slim side borders, starts at z=0.812)
ps_mesh = bpy.data.meshes.new("Front_Print_Surface")
ps_obj = bpy.data.objects.new("Front_Print_Surface", ps_mesh)
link_to(ps_obj, "Front_Print_Surface")

bm = bmesh.new()
hw = 0.192
z0, z1 = 0.075, 0.836
y_front = -0.2495
v0 = bm.verts.new((-hw, y_front, z0))
v1 = bm.verts.new((hw, y_front, z0))
v2 = bm.verts.new((hw, y_front, z1))
v3 = bm.verts.new((-hw, y_front, z1))
face = bm.faces.new((v0, v1, v2, v3))
uv_layer = bm.loops.layers.uv.new("UVMap")
for loop, uv in zip(face.loops, [(0.0, 0.0), (1.0, 0.0), (1.0, 1.0), (0.0, 1.0)]):
    loop[uv_layer].uv = uv
bm.to_mesh(ps_mesh)
bm.free()
ps_obj.data.materials.append(mat_print)

# Fixed CALVIN Logo (UV-mapped quad with real calvin-aatamaker-logo.png)
logo_mesh = bpy.data.meshes.new("CALVIN_Fixed_Logo")
logo_obj = bpy.data.objects.new("CALVIN_Fixed_Logo", logo_mesh)
link_to(logo_obj, "CALVIN_Logo")

bm = bmesh.new()
lx0, lx1 = 0.0775, 0.1625
lz0, lz1 = 0.741, 0.769
ly = -0.2505
lv0 = bm.verts.new((lx0, ly, lz0))
lv1 = bm.verts.new((lx1, ly, lz0))
lv2 = bm.verts.new((lx1, ly, lz1))
lv3 = bm.verts.new((lx0, ly, lz1))
lface = bm.faces.new((lv0, lv1, lv2, lv3))
luv = bm.loops.layers.uv.new("UVMap")
for loop, uv in zip(lface.loops, [(0.0, 0.0), (1.0, 0.0), (1.0, 1.0), (0.0, 1.0)]):
    loop[luv].uv = uv
bm.to_mesh(logo_mesh)
bm.free()
logo_obj.data.materials.append(mat_logo)

os.makedirs("public/models/blender", exist_ok=True)
blend_path = os.path.abspath("public/models/blender/calvin-aatamaker-product-v2-door-refined.blend")
bpy.ops.wm.save_as_mainfile(filepath=blend_path)

glb_path = os.path.abspath("public/models/calvin-aatamaker-product-v2-door-refined.glb")
bpy.ops.export_scene.gltf(
    filepath=glb_path,
    export_format="GLB",
    use_visible=True,
    export_yup=True,
    export_apply=True,
)
print("BLENDER_V2_REFINED_COMPLETE", blend_path, glb_path)

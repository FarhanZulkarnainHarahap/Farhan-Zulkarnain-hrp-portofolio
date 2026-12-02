"""
Midnight Ocean hero scene: a seated first-person view of a wooden desk in a modern corporate
office cafeteria at evening. ONE fixed camera origin and lens; the only animation is a pitch tilt
from looking down at the desk to (nearly) horizontal eye level.

Run headless (from WSL, see design/hero/README.md):
  blender.exe -b --factory-startup --python build_scene.py -- --out <path/office-hero.blend>

Units: metres, Z up, the viewer looks along +Y. Floor at z = 0, desk top at z = 0.74.
No people, hands or silhouettes. No text is baked except the prop textures (laptop screen,
printed sheets, notebook), which are illustrative props, not site copy.
"""
import bpy, bmesh, math, os, random, sys
from mathutils import Vector, Euler

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
def arg(name, default=None):
    return argv[argv.index(name) + 1] if name in argv else default

HERE = os.path.dirname(os.path.abspath(__file__))
TEX = os.path.normpath(os.path.join(HERE, "..", "textures"))
OUT = arg("--out", os.path.join(HERE, "office-hero.blend"))
random.seed(7)

# ---------------------------------------------------------------- camera contract (shared)
CAM_LOC = (0.0, 0.0, 1.18)          # fixed origin: seated eye height
PITCH_START = -40.0                  # degrees below horizontal, looking at the desk
PITCH_END = -3.0                     # settles just below eye level
MOBILE_PITCH_START = -30.0           # portrait frustum is taller: start shallower (no under-desk band)
FRAMES = 600                         # desktop master length
LENS = 26.0                          # fixed lens (mm, 36 mm sensor)

def ease(t):
    """Smootherstep: zero velocity at both ends, never flat in between (no dead interval)."""
    t = max(0.0, min(1.0, t))
    return t * t * t * (t * (t * 6 - 15) + 10)

def pitch_at(frame, frames=FRAMES, start=PITCH_START):
    t = (frame - 1) / (frames - 1)
    return start + (PITCH_END - start) * ease(t)

# ---------------------------------------------------------------- reset
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.name = "OfficeHero"

def coll(name):
    c = bpy.data.collections.new(name)
    scene.collection.children.link(c)
    return c

C_DESK, C_ROOM, C_CAFE, C_CITY, C_LIGHT, C_TRACK = (coll(n) for n in
    ("Desk", "Room", "Cafeteria", "City", "Lights", "Tracking"))

# ---------------------------------------------------------------- materials
def principled(mat):
    return next(n for n in mat.node_tree.nodes if n.type == "BSDF_PRINCIPLED")

def set_in(node, names, value):
    for n in names:
        if n in node.inputs:
            node.inputs[n].default_value = value
            return

def mat_basic(name, color, rough=0.5, metal=0.0, emit=None, emit_strength=0.0, transmission=0.0, coat=0.0, alpha=1.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    p = principled(m)
    p.inputs["Base Color"].default_value = (*color, 1)
    p.inputs["Roughness"].default_value = rough
    p.inputs["Metallic"].default_value = metal
    if transmission:
        set_in(p, ("Transmission Weight", "Transmission"), transmission)
        p.inputs["IOR"].default_value = 1.45
    if coat:
        set_in(p, ("Coat Weight", "Clearcoat"), coat)
    if emit:
        set_in(p, ("Emission Color", "Emission"), (*emit, 1))
        p.inputs["Emission Strength"].default_value = emit_strength
    if alpha < 1:
        p.inputs["Alpha"].default_value = alpha
    return m

def srgb(h):
    h = h.lstrip("#")
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c)

def mat_image(name, file, emit_strength=0.0, rough=0.6):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    p = principled(m)
    img = nt.nodes.new("ShaderNodeTexImage")
    img.image = bpy.data.images.load(os.path.join(TEX, file))
    img.interpolation = "Cubic"
    p.inputs["Roughness"].default_value = rough
    if emit_strength:
        # A glossy black panel that emits the screen image (reflections stay subtle).
        key = "Emission Color" if "Emission Color" in p.inputs else "Emission"
        nt.links.new(img.outputs["Color"], p.inputs[key])
        p.inputs["Emission Strength"].default_value = emit_strength
        p.inputs["Base Color"].default_value = (0.0, 0.0, 0.0, 1)
        p.inputs["Roughness"].default_value = 0.18
    else:
        nt.links.new(img.outputs["Color"], p.inputs["Base Color"])
    return m

def mat_wood(name, base_hex, dark_hex, scale=6.0, rough=0.42, stretch=(1, 14, 1)):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    p = principled(m)
    tc = nt.nodes.new("ShaderNodeTexCoord")
    mp = nt.nodes.new("ShaderNodeMapping")
    mp.inputs["Scale"].default_value = stretch
    wave = nt.nodes.new("ShaderNodeTexWave")
    wave.wave_type = "RINGS"
    wave.inputs["Scale"].default_value = scale
    wave.inputs["Distortion"].default_value = 6.0
    wave.inputs["Detail"].default_value = 3.0
    noise = nt.nodes.new("ShaderNodeTexNoise")
    noise.inputs["Scale"].default_value = 40.0
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].color = (*srgb(dark_hex), 1)
    ramp.color_ramp.elements[1].color = (*srgb(base_hex), 1)
    mix = nt.nodes.new("ShaderNodeMath")
    mix.operation = "MULTIPLY_ADD"
    mix.inputs[1].default_value = 0.85
    nt.links.new(tc.outputs["Object"], mp.inputs["Vector"])
    nt.links.new(mp.outputs["Vector"], wave.inputs["Vector"])
    nt.links.new(mp.outputs["Vector"], noise.inputs["Vector"])
    nt.links.new(wave.outputs["Fac"], mix.inputs[0])
    nt.links.new(noise.outputs["Fac"], mix.inputs[2])
    nt.links.new(mix.outputs[0], ramp.inputs["Fac"])
    nt.links.new(ramp.outputs["Color"], p.inputs["Base Color"])
    p.inputs["Roughness"].default_value = rough
    set_in(p, ("Coat Weight",), 0.25)
    set_in(p, ("Coat Roughness",), 0.2)
    return m

M = {
    "walnut": mat_wood("Walnut", "#7a5236", "#3f2717", scale=5.0, rough=0.38),
    "oak": mat_wood("Oak floor", "#6d5440", "#3e2e22", scale=3.0, rough=0.32, stretch=(1, 8, 1)),
    "slat": mat_wood("Slat wood", "#8a6444", "#4b3322", scale=4.0, rough=0.5, stretch=(1, 1, 10)),
    "alu": mat_basic("Aluminium", srgb("#9aa3ab"), rough=0.28, metal=1.0),
    "alu_dark": mat_basic("Dark aluminium", srgb("#2a2f35"), rough=0.35, metal=1.0),
    "black": mat_basic("Black frame", srgb("#15181c"), rough=0.4, metal=0.6),
    "keys": None,
    "glass": mat_basic("Glass", (1, 1, 1), rough=0.02, transmission=1.0),
    "ceramic": mat_basic("Ceramic", srgb("#e9e4da"), rough=0.22, coat=0.4),
    "coffee": mat_basic("Coffee", srgb("#2b170c"), rough=0.08),
    "paper": mat_basic("Paper", srgb("#efe9dd"), rough=0.75),
    "kraft": mat_basic("Kraft", srgb("#c7a477"), rough=0.8),
    "folder_blue": mat_basic("Folder blue", srgb("#355575"), rough=0.6),
    "folder_manila": mat_basic("Folder manila", srgb("#d8b97e"), rough=0.7),
    "folder_grey": mat_basic("Folder grey", srgb("#4a525b"), rough=0.6),
    "leather": mat_basic("Notebook cover", srgb("#233447"), rough=0.55),
    "pen": mat_basic("Pen", srgb("#1d2b3a"), rough=0.25, metal=0.3),
    "terracotta": mat_basic("Planter", srgb("#d7d2c8"), rough=0.5),
    "soil": mat_basic("Soil", srgb("#2a1f17"), rough=0.95),
    "leaf": mat_basic("Leaf", srgb("#3f6a45"), rough=0.45),
    "leaf2": mat_basic("Leaf dark", srgb("#2c5236"), rough=0.5),
    "concrete": mat_basic("Ceiling", srgb("#2a3038"), rough=0.85),
    "wall": mat_basic("Wall", srgb("#3a4552"), rough=0.8),
    "stone": mat_basic("Counter stone", srgb("#cfc9bf"), rough=0.25, coat=0.3),
    "fabric": mat_basic("Upholstery", srgb("#2f4a63"), rough=0.9),
    "fabric_warm": mat_basic("Upholstery warm", srgb("#8c6a4a"), rough=0.9),
    "steel": mat_basic("Steel", srgb("#b8bec4"), rough=0.22, metal=1.0),
    "bulb": mat_basic("Bulb", (1, 1, 1), emit=srgb("#ffc98a"), emit_strength=18.0),
    "strip": mat_basic("Light strip", (1, 1, 1), emit=srgb("#ffe2bd"), emit_strength=7.0),
    "strip_cool": mat_basic("Light strip cool", (1, 1, 1), emit=srgb("#dbe8f5"), emit_strength=3.5),
    "screen": mat_image("Laptop screen", "vscode.png", emit_strength=1.35),
    "report": mat_image("Report sheet", "report-sheet.png", rough=0.8),
    "chart": mat_image("Chart sheet", "chart-sheet.png", rough=0.8),
    "notebook": mat_image("Notebook pages", "notebook.png", rough=0.85),
    "menu": mat_basic("Menu board", srgb("#1b232c"), rough=0.7),
}

def mat_keys():
    m = bpy.data.materials.new("Keyboard")
    m.use_nodes = True
    nt = m.node_tree
    p = principled(m)
    tc = nt.nodes.new("ShaderNodeTexCoord")
    br = nt.nodes.new("ShaderNodeTexBrick")
    br.offset = 0.0
    br.inputs["Scale"].default_value = 1.0
    br.inputs["Brick Width"].default_value = 0.0185
    br.inputs["Row Height"].default_value = 0.0185
    br.inputs["Mortar Size"].default_value = 0.0025
    br.inputs["Color1"].default_value = (*srgb("#16191d"), 1)
    br.inputs["Color2"].default_value = (*srgb("#1a1d22"), 1)
    br.inputs["Mortar"].default_value = (*srgb("#5d646c"), 1)
    nt.links.new(tc.outputs["Object"], br.inputs["Vector"])
    nt.links.new(br.outputs["Color"], p.inputs["Base Color"])
    p.inputs["Roughness"].default_value = 0.55
    return m

M["keys"] = mat_keys()

# ---------------------------------------------------------------- geometry helpers
def link(obj, c):
    for old in obj.users_collection:
        old.objects.unlink(obj)
    c.objects.link(obj)
    return obj

def box(name, size, loc, mat, c, rot=(0, 0, 0), bevel=0.0):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc, rotation=rot)
    o = bpy.context.active_object
    o.name = name
    o.scale = size
    bpy.ops.object.transform_apply(scale=True)
    if bevel:
        b = o.modifiers.new("Bevel", "BEVEL")
        b.width = bevel
        b.segments = 3
        b.limit_method = "ANGLE"
    o.data.materials.append(mat)
    return link(o, c)

def cyl(name, r, h, loc, mat, c, rot=(0, 0, 0), verts=48, bevel=0.0):
    bpy.ops.mesh.primitive_cylinder_add(vertices=verts, radius=r, depth=h, location=loc, rotation=rot)
    o = bpy.context.active_object
    o.name = name
    if bevel:
        b = o.modifiers.new("Bevel", "BEVEL")
        b.width = bevel
        b.segments = 2
    bpy.ops.object.shade_smooth()
    o.data.materials.append(mat)
    return link(o, c)

def plane(name, w, h, loc, mat, c, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_plane_add(size=1, location=loc, rotation=rot)
    o = bpy.context.active_object
    o.name = name
    o.scale = (w, h, 1)
    bpy.ops.object.transform_apply(scale=True)
    o.data.materials.append(mat)
    return link(o, c)

def empty(name, loc, c=None):
    e = bpy.data.objects.new(name, None)
    e.location = loc
    e.empty_display_size = 0.03
    (c or C_TRACK).objects.link(e)
    return e

def leaf_plant(name, base, pot_r, pot_h, leaves, leaf_len, c, spread=0.9, mat_pot=None):
    cyl(f"{name} pot", pot_r, pot_h, (base[0], base[1], base[2] + pot_h / 2), mat_pot or M["terracotta"], c, bevel=0.004)
    cyl(f"{name} soil", pot_r * 0.92, 0.01, (base[0], base[1], base[2] + pot_h - 0.008), M["soil"], c)
    bpy.ops.mesh.primitive_uv_sphere_add(segments=16, ring_count=8, radius=1)
    proto = bpy.context.active_object
    proto.scale = (leaf_len * 0.22, leaf_len * 0.5, leaf_len * 0.02)
    bpy.ops.object.transform_apply(scale=True)
    bpy.ops.object.shade_smooth()
    proto.data.materials.append(M["leaf"])
    proto.data.materials.append(M["leaf2"])
    for i in range(leaves):
        o = proto.copy()
        a = i * 2.399 + random.uniform(-0.2, 0.2)          # golden angle
        tilt = random.uniform(0.35, spread)
        r = leaf_len * 0.45 * math.sin(tilt)
        o.location = (base[0] + math.cos(a) * r, base[1] + math.sin(a) * r,
                      base[2] + pot_h + leaf_len * 0.45 * math.cos(tilt) + random.uniform(0, leaf_len * 0.2))
        o.rotation_euler = Euler((tilt, 0, a - math.pi / 2), "XYZ")
        o.name = f"{name} leaf {i}"
        if i % 3 == 0:
            o.material_slots[0].link = "OBJECT"
            o.material_slots[0].material = M["leaf2"]
        c.objects.link(o)
    bpy.data.objects.remove(proto)

# ---------------------------------------------------------------- the desk (work nook)
TOP = 0.74
box("Desk top", (1.9, 0.9, 0.04), (0, 0.6, TOP - 0.02), M["walnut"], C_DESK, bevel=0.006)
for x in (-0.9, 0.9):
    box(f"Desk leg {x}", (0.04, 0.75, 0.70), (x, 0.6, 0.35), M["black"], C_DESK, bevel=0.004)
box("Desk modesty panel", (1.76, 0.02, 0.45), (0, 1.02, 0.47), M["black"], C_DESK)

# Laptop: base + hinged lid with the VS Code screen texture.
LX, LY = 0.0, 0.60
lap_base = box("Laptop base", (0.31, 0.215, 0.014), (LX, LY, TOP + 0.007), M["alu"], C_DESK, bevel=0.003)
box("Laptop keyboard", (0.27, 0.10, 0.001), (LX, LY + 0.03, TOP + 0.0145), M["keys"], C_DESK)
box("Laptop trackpad", (0.10, 0.065, 0.0008), (LX, LY - 0.06, TOP + 0.0144), M["alu_dark"], C_DESK)
hinge = bpy.data.objects.new("Laptop hinge", None)
hinge.location = (LX, LY + 0.1075, TOP + 0.014)
hinge.rotation_euler = (math.radians(-18), 0, 0)          # lid opened ~108 degrees
C_DESK.objects.link(hinge)
lid = box("Laptop lid", (0.31, 0.006, 0.205), (0, 0.003, 0.1025), M["alu"], C_DESK, bevel=0.002)
lid.parent = hinge
screen = plane("Laptop screen", 0.29, 0.181, (0, -0.0005, 0.106), M["screen"], C_DESK, rot=(math.radians(90), 0, 0))
screen.parent = hinge
# UV is the default plane UV; the texture is 16:10 like the panel (0.29 : 0.181).

# Printed reports: spreadsheet on top of a chart sheet, slightly fanned.
plane("Chart sheet", 0.21, 0.297, (-0.25, 0.50, TOP + 0.0006), M["chart"], C_DESK, rot=(0, 0, math.radians(-9)))
plane("Report sheet", 0.21, 0.297, (-0.31, 0.40, TOP + 0.0012), M["report"], C_DESK, rot=(0, 0, math.radians(11)))
plane("Report sheet 2", 0.21, 0.297, (-0.32, 0.395, TOP + 0.0009), M["paper"], C_DESK, rot=(0, 0, math.radians(14)))

# Document folders stacked on the left.
for i, (mat, rz) in enumerate(((M["folder_grey"], 4), (M["folder_manila"], -3), (M["folder_blue"], 7))):
    box(f"Folder {i}", (0.24, 0.32, 0.012), (-0.56, 0.74, TOP + 0.006 + i * 0.013), mat, C_DESK,
        rot=(0, 0, math.radians(rz)), bevel=0.002)

# Open notebook (spread) with a pen.
nb_rot = math.radians(-12)
box("Notebook cover", (0.31, 0.215, 0.006), (0.31, 0.37, TOP + 0.003), M["leather"], C_DESK, rot=(0, 0, nb_rot), bevel=0.002)
plane("Notebook pages", 0.30, 0.206, (0.31, 0.37, TOP + 0.0068), M["notebook"], C_DESK, rot=(0, 0, nb_rot))
cyl("Pen", 0.0048, 0.145, (0.35, 0.33, TOP + 0.012), M["pen"], C_DESK, rot=(0, math.radians(90), math.radians(28)), verts=16)

# Envelope (contact affordance) near the front right.
env_rot = math.radians(-6)
box("Envelope", (0.22, 0.11, 0.003), (0.02, 0.33, TOP + 0.0015), M["kraft"], C_DESK, rot=(0, 0, env_rot))

# Coffee mug (steam is an HTML overlay, never baked).
MX, MY = 0.34, 0.80
cyl("Mug body", 0.043, 0.095, (MX, MY, TOP + 0.0475), M["ceramic"], C_DESK, bevel=0.003)
cyl("Coffee", 0.039, 0.002, (MX, MY, TOP + 0.086), M["coffee"], C_DESK)
bpy.ops.mesh.primitive_torus_add(major_radius=0.026, minor_radius=0.006, location=(MX + 0.05, MY, TOP + 0.05), rotation=(math.radians(90), 0, 0))
h = bpy.context.active_object
h.name = "Mug handle"
h.data.materials.append(M["ceramic"])
bpy.ops.object.shade_smooth()
link(h, C_DESK)

# Desk lamp (warm amber key light).
LPX, LPY = 0.58, 1.10
cyl("Lamp base", 0.075, 0.02, (LPX, LPY, TOP + 0.01), M["black"], C_DESK, bevel=0.004)
cyl("Lamp arm low", 0.008, 0.30, (LPX - 0.02, LPY - 0.03, TOP + 0.16), M["black"], C_DESK, rot=(math.radians(10), math.radians(-8), 0), verts=16)
cyl("Lamp arm high", 0.008, 0.24, (LPX - 0.08, LPY - 0.11, TOP + 0.31), M["black"], C_DESK, rot=(math.radians(55), math.radians(-25), math.radians(20)), verts=16)
bpy.ops.mesh.primitive_cone_add(vertices=48, radius1=0.07, radius2=0.026, depth=0.10, location=(LPX - 0.15, LPY - 0.21, TOP + 0.33), rotation=(math.radians(-35), math.radians(15), 0))
shade = bpy.context.active_object
shade.name = "Lamp shade"
shade.data.materials.append(M["black"])
sol = shade.modifiers.new("Solidify", "SOLIDIFY")
sol.thickness = 0.003
bpy.ops.object.shade_smooth()
link(shade, C_DESK)
bpy.ops.mesh.primitive_uv_sphere_add(radius=0.019, location=(LPX - 0.145, LPY - 0.22, TOP + 0.317))
bulb = bpy.context.active_object
bulb.name = "Lamp bulb"
bulb.data.materials.append(M["bulb"])
link(bulb, C_DESK)
lamp_light = bpy.data.lights.new("Lamp light", "SPOT")
lamp_light.energy = 22.0
lamp_light.color = srgb("#ffc78a")
lamp_light.spot_size = math.radians(95)
lamp_light.spot_blend = 0.6
lamp_light.shadow_soft_size = 0.03
lo = bpy.data.objects.new("Lamp light", lamp_light)
lo.location = (LPX - 0.14, LPY - 0.23, TOP + 0.305)
lo.rotation_euler = (math.radians(-35 + 0), math.radians(15), 0)
C_LIGHT.objects.link(lo)
fill = bpy.data.lights.new("Lamp bounce", "POINT")
fill.energy = 6.0
fill.color = srgb("#ffcf9a")
fill.shadow_soft_size = 0.25
fo = bpy.data.objects.new("Lamp bounce", fill)
fo.location = (LPX - 0.17, LPY - 0.25, TOP + 0.2)
C_LIGHT.objects.link(fo)

# Small desk plant.
leaf_plant("Desk plant", (-0.56, 1.0, TOP), 0.055, 0.10, 11, 0.16, C_DESK, spread=1.0)

# ---------------------------------------------------------------- room shell
ROOM_X, ROOM_Y0, ROOM_Y1, CEIL = 7.2, -2.0, 13.0, 3.4
BX = -4.5                            # coffee bar line (left)
plane("Floor", ROOM_X * 2, ROOM_Y1 - ROOM_Y0, (0, (ROOM_Y0 + ROOM_Y1) / 2, 0), M["oak"], C_ROOM)
plane("Ceiling", ROOM_X * 2, ROOM_Y1 - ROOM_Y0, (0, (ROOM_Y0 + ROOM_Y1) / 2, CEIL), M["concrete"], C_ROOM, rot=(math.pi, 0, 0))
box("Back wall", (ROOM_X * 2, 0.1, CEIL), (0, ROOM_Y0, CEIL / 2), M["wall"], C_ROOM)
box("Left wall", (0.1, ROOM_Y1 - ROOM_Y0, CEIL), (BX - 1.75, (ROOM_Y0 + ROOM_Y1) / 2, CEIL / 2), M["wall"], C_ROOM)
# Right wall with vertical wood slats.
box("Right wall", (0.1, ROOM_Y1 - ROOM_Y0, CEIL), (ROOM_X, (ROOM_Y0 + ROOM_Y1) / 2, CEIL / 2), M["wall"], C_ROOM)
y = ROOM_Y0 + 0.5
while y < ROOM_Y1 - 0.3:
    box("Slat", (0.04, 0.05, CEIL - 0.2), (ROOM_X - 0.08, y, CEIL / 2), M["slat"], C_ROOM)
    y += 0.12

# Floor-to-ceiling window wall at the far end: mullions + glass, the city beyond.
x = -ROOM_X
while x <= ROOM_X + 0.01:
    box("Mullion", (0.06, 0.12, CEIL), (x, ROOM_Y1, CEIL / 2), M["black"], C_ROOM)
    x += 1.6
box("Window sill", (ROOM_X * 2, 0.2, 0.08), (0, ROOM_Y1, 0.04), M["black"], C_ROOM)
box("Window head", (ROOM_X * 2, 0.2, 0.12), (0, ROOM_Y1, CEIL - 0.06), M["black"], C_ROOM)
box("Window transom", (ROOM_X * 2, 0.1, 0.04), (0, ROOM_Y1, 2.55), M["black"], C_ROOM)
plane("Window glass", ROOM_X * 2, CEIL, (0, ROOM_Y1 + 0.02, CEIL / 2), M["glass"], C_ROOM, rot=(math.radians(90), 0, 0))

# Glass partition between the work nook and the cafeteria, with a central opening.
PY = 3.3
for x0, x1 in ((-ROOM_X, -1.1), (1.1, ROOM_X)):
    w = x1 - x0
    plane("Partition glass", w, CEIL, ((x0 + x1) / 2, PY, CEIL / 2), M["glass"], C_ROOM, rot=(math.radians(90), 0, 0))
    xx = x0
    while xx <= x1 + 0.01:
        box("Partition post", (0.04, 0.06, CEIL), (xx, PY, CEIL / 2), M["black"], C_ROOM)
        xx += 1.2
    box("Partition rail", (w, 0.06, 0.05), ((x0 + x1) / 2, PY, 2.3), M["black"], C_ROOM)
box("Partition header", (2.2, 0.08, 0.06), (0, PY, 2.3), M["black"], C_ROOM)

# ---------------------------------------------------------------- cafeteria furniture
def chair(name, loc, facing, mat_seat):
    x, y = loc
    yaw = math.radians(facing)
    parts = []
    parts.append(box(f"{name} seat", (0.44, 0.42, 0.05), (x, y, 0.46), mat_seat, C_CAFE, bevel=0.01))
    bx, by = x - math.sin(yaw) * 0.2, y - math.cos(yaw) * 0.2
    back = box(f"{name} back", (0.44, 0.04, 0.34), (bx, by, 0.70), mat_seat, C_CAFE, rot=(math.radians(-6), 0, 0), bevel=0.01)
    parts[0].rotation_euler.z = -yaw
    back.rotation_euler.z = -yaw
    for dx in (-0.18, 0.18):
        for dy in (-0.17, 0.17):
            ox = x + dx * math.cos(yaw) + dy * math.sin(yaw)
            oy = y - dx * math.sin(yaw) + dy * math.cos(yaw)
            cyl(f"{name} leg", 0.011, 0.44, (ox, oy, 0.22), M["black"], C_CAFE, verts=12)

def round_table(name, loc, r=0.42):
    x, y = loc
    cyl(f"{name} top", r, 0.035, (x, y, 0.74), M["stone"], C_CAFE, verts=64, bevel=0.006)
    cyl(f"{name} stem", 0.035, 0.72, (x, y, 0.37), M["black"], C_CAFE, verts=16)
    cyl(f"{name} foot", 0.24, 0.02, (x, y, 0.01), M["black"], C_CAFE, verts=48)

for i, (tx, ty) in enumerate(((-2.7, 5.2), (2.6, 5.4), (-2.9, 8.6), (2.8, 8.9), (0.2, 10.6))):
    round_table(f"Table {i}", (tx, ty))
    chair(f"Chair {i}a", (tx, ty - 0.62), 0, M["fabric"] if i % 2 else M["fabric_warm"])
    chair(f"Chair {i}b", (tx, ty + 0.62), 180, M["fabric_warm"] if i % 2 else M["fabric"])

# Long communal table with benches through the middle.
box("Communal table", (0.9, 3.2, 0.05), (0.2, 7.2, 0.74), M["walnut"], C_CAFE, bevel=0.008)
for yy in (5.8, 8.6):
    box("Communal leg", (0.8, 0.06, 0.7), (0.2, yy, 0.36), M["black"], C_CAFE)
for xx in (-0.45, 0.85):
    box("Bench", (0.34, 3.0, 0.05), (xx, 7.2, 0.45), M["walnut"], C_CAFE, bevel=0.006)
    for yy in (6.0, 8.4):
        box("Bench leg", (0.3, 0.05, 0.43), (xx, yy, 0.21), M["black"], C_CAFE)

# Lounge sofa by the windows (right).
box("Sofa base", (2.2, 0.85, 0.42), (4.6, 11.7, 0.21), M["fabric"], C_CAFE, bevel=0.04)
box("Sofa back", (2.2, 0.2, 0.45), (4.6, 12.05, 0.62), M["fabric"], C_CAFE, bevel=0.05)
box("Sofa table", (0.9, 0.5, 0.04), (4.6, 10.9, 0.42), M["walnut"], C_CAFE, bevel=0.01)

# Coffee bar along the left wall.
# BX (coffee bar line) is defined with the room shell.
box("Bar counter", (0.8, 6.2, 1.02), (BX, 8.0, 0.51), M["slat"], C_CAFE, bevel=0.01)
box("Bar top", (0.9, 6.3, 0.05), (BX, 8.0, 1.045), M["stone"], C_CAFE, bevel=0.008)
box("Back counter", (0.6, 6.2, 0.9), (BX - 1.25, 8.0, 0.45), M["wall"], C_CAFE)
box("Back counter top", (0.62, 6.2, 0.04), (BX - 1.25, 8.0, 0.92), M["stone"], C_CAFE)
for zz in (1.55, 2.05):
    box("Shelf", (0.3, 5.0, 0.03), (BX - 1.4, 8.0, zz), M["walnut"], C_CAFE)
    for k in range(14):
        hgt = random.uniform(0.12, 0.26)
        cyl("Jar", random.uniform(0.04, 0.06), hgt, (BX - 1.4, 5.8 + k * 0.32, zz + 0.015 + hgt / 2),
            random.choice((M["ceramic"], M["steel"], M["folder_manila"], M["glass"])), C_CAFE, verts=20)
box("Espresso machine", (0.5, 0.75, 0.42), (BX - 1.25, 7.0, 1.15), M["steel"], C_CAFE, bevel=0.02)
box("Espresso panel", (0.02, 0.6, 0.12), (BX - 0.99, 7.0, 1.28), M["black"], C_CAFE)
box("Grinder", (0.25, 0.25, 0.5), (BX - 1.25, 7.7, 1.19), M["black"], C_CAFE, bevel=0.02)
box("Menu board", (0.04, 1.6, 0.8), (BX - 1.6, 9.6, 2.65), M["menu"], C_CAFE)
for k in range(5):
    box("Menu line", (0.01, random.uniform(0.6, 1.2), 0.03), (BX - 1.57, 9.6, 2.9 - k * 0.12), M["strip_cool"], C_CAFE)
for k in range(5):
    box("Bar stool seat", (0.36, 0.36, 0.05), (BX + 0.75, 5.6 + k * 1.2, 0.76), M["fabric_warm"], C_CAFE, bevel=0.015)
    cyl("Bar stool stem", 0.02, 0.74, (BX + 0.75, 5.6 + k * 1.2, 0.37), M["steel"], C_CAFE, verts=12)
    cyl("Bar stool foot", 0.19, 0.015, (BX + 0.75, 5.6 + k * 1.2, 0.008), M["steel"], C_CAFE, verts=32)

# Big planters.
for i, (px, py) in enumerate(((-5.6, 4.2), (6.2, 4.0), (6.3, 9.2), (-1.6, 12.2), (2.2, 12.3), (-3.8, 3.8))):
    leaf_plant(f"Planter {i}", (px, py, 0), 0.28, 0.55, 26, 0.75, C_CAFE, spread=1.2, mat_pot=M["wall"])

# ---------------------------------------------------------------- lighting
# Linear ceiling luminaires (soft warm white) over the cafeteria, dimmed for evening.
for row_x in (-2.8, 0.2, 3.0):
    for yy in (5.0, 8.6):
        box("Linear light housing", (0.12, 2.6, 0.05), (row_x, yy, CEIL - 0.45), M["black"], C_LIGHT)
        box("Linear light diffuser", (0.09, 2.55, 0.01), (row_x, yy, CEIL - 0.478), M["strip"], C_LIGHT)
        cyl("Suspension", 0.003, 0.42, (row_x, yy - 1.1, CEIL - 0.21), M["black"], C_LIGHT, verts=6)
        cyl("Suspension", 0.003, 0.42, (row_x, yy + 1.1, CEIL - 0.21), M["black"], C_LIGHT, verts=6)
        a = bpy.data.lights.new("Linear area", "AREA")
        a.shape = "RECTANGLE"
        a.size, a.size_y = 0.1, 2.5
        a.energy = 90.0
        a.color = srgb("#ffe1bb")
        ao = bpy.data.objects.new("Linear area", a)
        ao.location = (row_x, yy, CEIL - 0.49)
        ao.visible_camera = False
        C_LIGHT.objects.link(ao)

# Pendants over the coffee bar (warm amber accents).
for k in range(4):
    yy = 6.0 + k * 1.3
    cyl("Pendant cord", 0.003, 1.2, (BX, yy, CEIL - 0.6), M["black"], C_LIGHT, verts=6)
    bpy.ops.mesh.primitive_cone_add(vertices=40, radius1=0.16, radius2=0.03, depth=0.2, location=(BX, yy, CEIL - 1.28))
    s = bpy.context.active_object
    s.name = "Pendant shade"
    s.data.materials.append(M["black"])
    s.modifiers.new("Solidify", "SOLIDIFY").thickness = 0.004
    link(s, C_LIGHT)
    bpy.ops.mesh.primitive_uv_sphere_add(radius=0.04, location=(BX, yy, CEIL - 1.36))
    b = bpy.context.active_object
    b.name = "Pendant bulb"
    b.data.materials.append(M["bulb"])
    link(b, C_LIGHT)
    pl = bpy.data.lights.new("Pendant", "POINT")
    pl.energy = 45.0
    pl.color = srgb("#ffc68a")
    pl.shadow_soft_size = 0.05
    po = bpy.data.objects.new("Pendant", pl)
    po.location = (BX, yy, CEIL - 1.42)
    C_LIGHT.objects.link(po)

# Under-shelf LED strip at the bar.
box("Shelf LED", (0.02, 5.0, 0.01), (BX - 1.28, 8.0, 1.535), M["strip"], C_LIGHT)

# Cool evening light spilling in through the windows.
win = bpy.data.lights.new("Window spill", "AREA")
win.shape = "RECTANGLE"
win.size, win.size_y = ROOM_X * 2, CEIL
win.energy = 600.0
win.color = srgb("#7fa3c8")
wo = bpy.data.objects.new("Window spill", win)
wo.location = (0, ROOM_Y1 - 0.15, CEIL / 2)
wo.rotation_euler = (math.radians(90), 0, 0)           # faces -Y, into the room
wo.visible_camera = False                               # light only, never seen as a panel
wo.visible_glossy = False
C_LIGHT.objects.link(wo)

# Soft ambient fill for the nook so the desk never crushes to black.
nook = bpy.data.lights.new("Nook fill", "AREA")
nook.shape = "DISK"
nook.size = 2.0
nook.energy = 30.0
nook.color = srgb("#9bb8d6")
no = bpy.data.objects.new("Nook fill", nook)
no.location = (0, 0.8, CEIL - 0.05)
no.visible_camera = False
C_LIGHT.objects.link(no)

# ---------------------------------------------------------------- city at dusk
city_mat = bpy.data.materials.new("City facade")
city_mat.use_nodes = True
nt = city_mat.node_tree
nt.nodes.clear()
out = nt.nodes.new("ShaderNodeOutputMaterial")
emit = nt.nodes.new("ShaderNodeEmission")
diff = nt.nodes.new("ShaderNodeBsdfDiffuse")
diff.inputs["Color"].default_value = (*srgb("#121a24"), 1)
add = nt.nodes.new("ShaderNodeAddShader")
geo = nt.nodes.new("ShaderNodeNewGeometry")
sep = nt.nodes.new("ShaderNodeSeparateXYZ")
comb = nt.nodes.new("ShaderNodeCombineXYZ")
addxy = nt.nodes.new("ShaderNodeMath")
addxy.operation = "ADD"
nt.links.new(geo.outputs["Position"], sep.inputs[0])
nt.links.new(sep.outputs["X"], addxy.inputs[0])
nt.links.new(sep.outputs["Y"], addxy.inputs[1])
nt.links.new(addxy.outputs[0], comb.inputs["X"])
nt.links.new(sep.outputs["Z"], comb.inputs["Y"])
brick = nt.nodes.new("ShaderNodeTexBrick")
brick.inputs["Scale"].default_value = 1.0
brick.inputs["Brick Width"].default_value = 1.7
brick.inputs["Row Height"].default_value = 3.6
brick.inputs["Mortar Size"].default_value = 0.42
brick.inputs["Bias"].default_value = 0.45
brick.offset = 0.0
brick.inputs["Color1"].default_value = (*srgb("#ffcf8f"), 1)
brick.inputs["Color2"].default_value = (*srgb("#0c121a"), 1)
brick.inputs["Mortar"].default_value = (*srgb("#0a0f16"), 1)
nt.links.new(comb.outputs[0], brick.inputs["Vector"])
tint = nt.nodes.new("ShaderNodeTexNoise")
tint.inputs["Scale"].default_value = 0.02
cool = nt.nodes.new("ShaderNodeMix")
cool.data_type = "RGBA"
cool.blend_type = "MULTIPLY"
cool.inputs["Factor"].default_value = 1.0
cramp = nt.nodes.new("ShaderNodeValToRGB")
cramp.color_ramp.elements[0].color = (*srgb("#9cc3ea"), 1)
cramp.color_ramp.elements[1].color = (1, 1, 1, 1)
cramp.color_ramp.elements[0].position = 0.45
cramp.color_ramp.elements[1].position = 0.55
nt.links.new(geo.outputs["Position"], tint.inputs["Vector"])
nt.links.new(tint.outputs["Fac"], cramp.inputs["Fac"])
nt.links.new(brick.outputs["Color"], cool.inputs[6])
nt.links.new(cramp.outputs["Color"], cool.inputs[7])
nt.links.new(cool.outputs[2], emit.inputs["Color"])
emit.inputs["Strength"].default_value = 1.1
nt.links.new(diff.outputs[0], add.inputs[0])
nt.links.new(emit.outputs[0], add.inputs[1])
nt.links.new(add.outputs[0], out.inputs["Surface"])

bm = bmesh.new()
GROUND = -48.0
placed = 0
while placed < 260:
    bx = random.uniform(-260, 260)
    by = random.uniform(70, 520)
    w = random.uniform(14, 36)
    d = random.uniform(14, 36)
    hgt = random.uniform(18, 70) + (random.random() ** 3) * 150
    mtx = bmesh.ops.create_cube(bm, size=1.0)["verts"]
    for v in mtx:
        v.co.x = v.co.x * w + bx
        v.co.y = v.co.y * d + by
        v.co.z = v.co.z * hgt + GROUND + hgt / 2
    placed += 1
city_mesh = bpy.data.meshes.new("City blocks")
bm.to_mesh(city_mesh)
bm.free()
city = bpy.data.objects.new("City blocks", city_mesh)
city.data.materials.append(city_mat)
C_CITY.objects.link(city)
ground = plane("City ground", 1400, 1400, (0, 400, GROUND), mat_basic("City ground", srgb("#0b1018"), rough=0.9), C_CITY)
# Sparse street lights far below, read as a warm haze between towers.
street = mat_basic("Street glow", (1, 1, 1), emit=srgb("#ffb46b"), emit_strength=6.0)
for k in range(120):
    cyl("Street light", 0.6, 0.2, (random.uniform(-250, 250), random.uniform(30, 400), GROUND + 0.2), street, C_CITY, verts=8)

# Sky: deep navy zenith to a dusky blue horizon with a faint warm band.
world = bpy.data.worlds.new("Evening")
scene.world = world
world.use_nodes = True
wn = world.node_tree
wn.nodes.clear()
wout = wn.nodes.new("ShaderNodeOutputWorld")
bg = wn.nodes.new("ShaderNodeBackground")
tc = wn.nodes.new("ShaderNodeTexCoord")
sz = wn.nodes.new("ShaderNodeSeparateXYZ")
ramp = wn.nodes.new("ShaderNodeValToRGB")
els = ramp.color_ramp.elements
els[0].position, els[0].color = 0.40, (*srgb("#2b3d55"), 1)
els[1].position, els[1].color = 0.75, (*srgb("#0a1423"), 1)
e2 = els.new(0.50)
e2.color = (*srgb("#4d6a8b"), 1)
e3 = els.new(0.47)
e3.color = (*srgb("#8a7a78"), 1)
mr = wn.nodes.new("ShaderNodeMapRange")
mr.inputs["From Min"].default_value = -1.0
mr.inputs["From Max"].default_value = 1.0
wn.links.new(tc.outputs["Generated"], sz.inputs[0])
wn.links.new(sz.outputs["Z"], mr.inputs["Value"])
wn.links.new(mr.outputs["Result"], ramp.inputs["Fac"])
wn.links.new(ramp.outputs["Color"], bg.inputs["Color"])
bg.inputs["Strength"].default_value = 1.0
wn.links.new(bg.outputs[0], wout.inputs["Surface"])

# ---------------------------------------------------------------- camera (fixed origin + lens)
cam_data = bpy.data.cameras.new("Seat camera")
cam_data.lens = LENS
cam_data.sensor_width = 36.0
cam_data.sensor_fit = "HORIZONTAL"
cam_data.clip_start = 0.05
cam_data.clip_end = 2000
cam = bpy.data.objects.new("Seat camera", cam_data)
cam.location = CAM_LOC
C_TRACK.objects.link(cam)
scene.camera = cam

# Portrait camera for the separately art-directed mobile sequence: same origin, same tilt curve.
mcam_data = bpy.data.cameras.new("Seat camera mobile")
mcam_data.lens = 24.0
mcam_data.sensor_width = 36.0
mcam_data.sensor_fit = "VERTICAL"
mcam_data.clip_start = 0.05
mcam_data.clip_end = 2000
mcam = bpy.data.objects.new("Seat camera mobile", mcam_data)
mcam.location = CAM_LOC
C_TRACK.objects.link(mcam)

def key_camera(obj, frames, start=PITCH_START):
    obj.animation_data_clear()
    for f in range(1, frames + 1):
        obj.rotation_euler = (math.radians(90 + pitch_at(f, frames, start)), 0.0, 0.0)
        obj.keyframe_insert("rotation_euler", index=0, frame=f)
    for fc in getattr(obj.animation_data.action, "fcurves", []):
        for kp in fc.keyframe_points:
            kp.interpolation = "LINEAR"

key_camera(cam, FRAMES)
key_camera(mcam, 360, MOBILE_PITCH_START)

# ---------------------------------------------------------------- tracking anchors for HTML hotspots
ANCHORS = {
    "report": (-0.31, 0.40, TOP + 0.002),
    "notebook": (0.31, 0.37, TOP + 0.008),
    "envelope": (0.02, 0.33, TOP + 0.004),
    "coffee": (MX, MY, TOP + 0.095),
    "lamp": (LPX - 0.15, LPY - 0.21, TOP + 0.35),
    "plant": (-0.56, 1.0, TOP + 0.22),
}
for k, v in ANCHORS.items():
    empty(f"anchor:{k}", v)

# Points on the hinged screen are parented to the hinge so they follow the lid exactly.
# Screen plane: 0.29 x 0.181 m centred at hinge-local (0, -0.0005, 0.106); texture 1680 x 1050.
def screen_point(name, u_px, v_px):
    e = empty(name, (0, 0, 0))
    e.parent = hinge
    e.location = ((u_px / 1680 - 0.5) * 0.29, -0.0015, 0.106 + (0.5 - v_px / 1050) * 0.181)
    return e

screen_point("anchor:laptop", 840, 525)      # screen centre
screen_point("anchor:caret", 532, 852)       # VS Code caret at the end of line 33

# ---------------------------------------------------------------- render settings
try:
    scene.render.engine = "CYCLES"
except TypeError as e:
    print("engine error", e)
cy = scene.cycles
cy.device = "GPU"
cy.samples = 160
cy.use_adaptive_sampling = True
cy.adaptive_threshold = 0.015
cy.use_denoising = True
cy.max_bounces = 6
cy.diffuse_bounces = 3
cy.glossy_bounces = 3
cy.transmission_bounces = 6
cy.caustics_reflective = False
cy.caustics_refractive = False
cy.sample_clamp_indirect = 4.0
cy.seed = 7
cy.use_animated_seed = False
scene.render.use_persistent_data = True
scene.render.resolution_x = 1600
scene.render.resolution_y = 900
scene.render.resolution_percentage = 100
scene.render.fps = 60
scene.frame_start = 1
scene.frame_end = FRAMES
scene.render.image_settings.file_format = "PNG"
scene.render.image_settings.color_mode = "RGB"
scene.render.image_settings.color_depth = "8"
try:
    scene.view_settings.view_transform = "AgX"
    scene.view_settings.look = "AgX - Medium High Contrast"
except TypeError:
    pass
scene.view_settings.exposure = 0.35

prefs = bpy.context.preferences.addons["cycles"].preferences
for t in ("CUDA",):  # OptiX kernel fails to compile on this GTX 1650 driver
    try:
        prefs.compute_device_type = t
        prefs.get_devices()
        for d in prefs.devices:
            d.use = d.type == t
        break
    except Exception:
        continue

os.makedirs(os.path.dirname(OUT), exist_ok=True)
bpy.ops.wm.save_as_mainfile(filepath=OUT, relative_remap=True)
print("SAVED", OUT, "objects", len(bpy.data.objects))

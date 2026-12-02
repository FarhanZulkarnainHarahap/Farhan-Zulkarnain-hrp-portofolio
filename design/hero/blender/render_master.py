"""
Render the single wide rectilinear master from the fixed seat position.

Why this is exact: every hero frame is the same pinhole camera at the same origin, rotated about
its own X axis only. For a static scene, a rotation about the projection centre changes no ray and
no view vector, so each frame equals a rotation homography of any wider image taken from that
origin. design/hero/extract-frames.mjs performs that warp; checkpoint frames are rendered for real
by render_frames.py and compared (PSNR) to prove the equivalence.

Coverage: pitch -40 .. -3 for the desktop camera (26 mm, 16:9, horizontal fit) and the portrait
camera (24 mm, 9:16, vertical fit) -> master pitched at -21.5 deg, horizontal half-tan 0.88,
vertical half-tan 1.45.

  blender.exe -b office-hero.blend --python render_master.py -- --out <master.png> [--samples 768] [--scale 1.0]
"""
import bpy, math, sys

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
def arg(name, default=None):
    return argv[argv.index(name) + 1] if name in argv else default

MASTER_PITCH = -21.5
HALF_TAN_X = 0.88
HALF_TAN_Y = 1.45
PX_PER_TAN = 1160          # >= desktop output density (1600 px / (2 * 18/26))

scale = float(arg("--scale", "1.0"))
scene = bpy.context.scene
src = bpy.data.objects["Seat camera"]
data = bpy.data.cameras.new("Master camera")
data.sensor_fit = "HORIZONTAL"
data.sensor_width = 36.0
data.lens = 18.0 / HALF_TAN_X
data.clip_start = 0.05
data.clip_end = 2000
cam = bpy.data.objects.new("Master camera", data)
cam.location = src.location.copy()
cam.rotation_euler = (math.radians(90 + MASTER_PITCH), 0, 0)
scene.collection.objects.link(cam)
scene.camera = cam
scene.render.resolution_x = int(round(2 * HALF_TAN_X * PX_PER_TAN * scale / 2) * 2)
scene.render.resolution_y = int(round(2 * HALF_TAN_Y * PX_PER_TAN * scale / 2) * 2)
scene.render.resolution_percentage = 100
scene.render.image_settings.file_format = "PNG"
scene.render.image_settings.color_mode = "RGB"
scene.render.image_settings.color_depth = "16"

prefs = bpy.context.preferences.addons["cycles"].preferences
prefs.compute_device_type = "CUDA"     # OptiX kernel fails to compile on this GTX 1650 driver
prefs.get_devices()
for d in prefs.devices:
    d.use = d.type == "CUDA"
scene.cycles.device = "GPU"
scene.cycles.samples = int(arg("--samples", "384"))
scene.cycles.adaptive_threshold = 0.01
# 4 GB GPU: small tiles, and denoise on the CPU (a GPU denoise of the full 6.9 MP frame ran the
# CUDA device out of memory: "Illegal address in cuMemFree").
scene.cycles.use_auto_tile = True
scene.cycles.tile_size = 512
try:
    scene.cycles.denoising_use_gpu = False
except AttributeError:
    pass
scene.cycles.denoiser = "OPENIMAGEDENOISE"

print("MASTER", scene.render.resolution_x, "x", scene.render.resolution_y, "lens", data.lens, flush=True)
scene.render.filepath = arg("--out")
bpy.ops.render.render(write_still=True)
print("MASTER_DONE", arg("--out"), flush=True)

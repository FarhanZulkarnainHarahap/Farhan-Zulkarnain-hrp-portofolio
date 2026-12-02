"""
Render the hero tilt from office-hero.blend, or export the hotspot tracking metadata.

  blender.exe -b <office-hero.blend> --python render_frames.py -- \
      --variant desktop|mobile --out <dir> [--start 1] [--end 600] [--step 1] [--samples N] [--pct 100]
  blender.exe -b <office-hero.blend> --python render_frames.py -- --variant desktop --track <file.json> [--every 5]

desktop: "Seat camera", 600 frames, 1600x900.   mobile: "Seat camera mobile", 360 frames, 720x1280.
Frames are written as <out>/f_0001.png ... (8-bit sRGB PNG masters; web encodes are made by
design/hero/encode.mjs). Existing frames are skipped, so an interrupted run resumes.
"""
import bpy, json, os, sys, time
from bpy_extras.object_utils import world_to_camera_view

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
def arg(name, default=None):
    return argv[argv.index(name) + 1] if name in argv else default

scene = bpy.context.scene
variant = arg("--variant", "desktop")
if variant == "mobile":
    cam = bpy.data.objects["Seat camera mobile"]
    frames, rx, ry = 360, 720, 1280
else:
    cam = bpy.data.objects["Seat camera"]
    frames, rx, ry = 600, 1600, 900
scene.camera = cam
scene.render.resolution_x, scene.render.resolution_y = rx, ry
scene.render.resolution_percentage = int(arg("--pct", "100"))
scene.frame_end = frames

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
scene.cycles.device = "GPU"
if arg("--samples"):
    scene.cycles.samples = int(arg("--samples"))

track = arg("--track")
if track:
    every = int(arg("--every", "5"))
    anchors = sorted((o for o in bpy.data.objects if o.name.startswith("anchor:")), key=lambda o: o.name)
    deps = bpy.context.evaluated_depsgraph_get()
    keys = []
    f = 1
    while f <= frames:
        scene.frame_set(f)
        deps = bpy.context.evaluated_depsgraph_get()
        origin = cam.matrix_world.translation
        row = {"frame": f}
        for o in anchors:
            p = o.matrix_world.translation
            ndc = world_to_camera_view(scene, cam, p)
            x, y = ndc.x, 1.0 - ndc.y                      # top-left origin like CSS
            inside = 0.0 <= x <= 1.0 and 0.0 <= y <= 1.0 and ndc.z > 0
            occluded = False
            if inside:
                d = p - origin
                hit, loc, *_ = scene.ray_cast(deps, origin, d.normalized(), distance=d.length - 0.02)
                # A hit on the anchor's own object (within 8 cm, e.g. the lamp shade around its
                # bulb) is not an occlusion.
                occluded = bool(hit) and (loc - p).length > 0.08
            row[o.name.split(":", 1)[1]] = [round(x, 4), round(y, 4), int(inside and not occluded)]
        keys.append(row)
        f = f + every if f + every <= frames or f == frames else frames
    data = {"variant": variant, "frames": frames, "width": rx, "height": ry, "every": every,
            "space": "normalized frame coords, origin top-left; v=1 visible and unoccluded", "keys": keys}
    with open(track, "w") as fh:
        json.dump(data, fh, separators=(",", ":"))
    print("TRACK", track, len(keys))
    sys.exit(0)

out = arg("--out")
start, end, step = int(arg("--start", "1")), int(arg("--end", str(frames))), int(arg("--step", "1"))
os.makedirs(out, exist_ok=True)
t0 = time.time()
done = 0
for f in range(start, end + 1, step):
    path = os.path.join(out, f"f_{f:04d}.png")
    if os.path.exists(path) and os.path.getsize(path) > 0:
        continue
    scene.frame_set(f)
    scene.render.filepath = path
    t = time.time()
    bpy.ops.render.render(write_still=True)
    done += 1
    print(f"FRAME {f} {time.time() - t:.1f}s", flush=True)
print(f"DONE {done} frames in {time.time() - t0:.0f}s")

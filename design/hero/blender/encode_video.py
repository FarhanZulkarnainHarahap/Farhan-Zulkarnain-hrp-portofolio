"""
Encode an image sequence into a scrub-friendly H.264 MP4 with Blender's built-in FFmpeg (no
external ffmpeg on this machine). Dense GOP (keyframe every N frames, no B-frames) so seeking to
any time decodes few frames, the same rule as Scrollcraft's encode.sh.

  blender.exe -b --factory-startup --python encode_video.py -- --frames <dir> --out <file.mp4>
      [--count 600] [--width 1280] [--height 720] [--gop 8] [--crf HIGH|MEDIUM|LOW]
"""
import bpy, os, sys

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
def arg(n, d=None):
    return argv[argv.index(n) + 1] if n in argv else d

frames_dir = arg("--frames")
count = int(arg("--count", "600"))
files = sorted(f for f in os.listdir(frames_dir) if f.startswith("f_") and f.endswith((".jpg", ".png")))[:count]
scene = bpy.context.scene
scene.render.fps = 60
scene.render.resolution_x = int(arg("--width", "1280"))
scene.render.resolution_y = int(arg("--height", "720"))
scene.render.resolution_percentage = 100
scene.frame_start = 1
scene.frame_end = len(files)
se = scene.sequence_editor_create()
strips = se.strips if hasattr(se, "strips") else se.sequences
strip = strips.new_image("frames", os.path.join(frames_dir, files[0]), channel=1, frame_start=1)
for f in files[1:]:
    strip.elements.append(f)
strip.frame_final_duration = len(files)
scene.render.use_sequencer = True
scene.view_settings.view_transform = "Standard"     # frames are already display-referred sRGB
if hasattr(scene.render.image_settings, "media_type"):   # Blender 5: video is a media type
    scene.render.image_settings.media_type = "VIDEO"
scene.render.image_settings.file_format = "FFMPEG"
ff = scene.render.ffmpeg
ff.format = "MPEG4"
ff.codec = "H264"
ff.gopsize = int(arg("--gop", "8"))
ff.use_max_b_frames = True
ff.max_b_frames = 0
ff.constant_rate_factor = arg("--crf", "HIGH")
ff.ffmpeg_preset = "BEST"
ff.audio_codec = "NONE"
scene.render.filepath = arg("--out")
bpy.ops.render.render(animation=True)
print("VIDEO_DONE", arg("--out"), os.path.getsize(bpy.path.abspath(arg("--out"))) if os.path.exists(arg("--out")) else -1)

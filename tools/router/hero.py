"""The cover's signpost in a wider frame, for the top and the end of /router.
Same scene as the listing cover (signpost.blend); only the camera's frame changes.

  blender -b "<brand>/products/router/v3/blender/signpost.blend" --python hero.py -- <out.png> <width> <height> <samples> <units wide> <shift x> <shift y> [flags, e.g. se,it,br] [yaw of the whole post]

Prints where each board lands, in % of the image: router.html uses it for the buttons on the flags."""
import bpy, sys, os
from bpy_extras.object_utils import world_to_camera_view

out, w, h, samples, wide, sx, sy = sys.argv[sys.argv.index("--") + 1:][:7]
extra = sys.argv[sys.argv.index("--") + 8:]
sc = bpy.context.scene
cam = sc.camera.data
sc.render.resolution_x, sc.render.resolution_y = int(w), int(h)
sc.render.resolution_percentage = 100
cam.sensor_fit = "HORIZONTAL"
cam.lens = 36 * 6.2 / float(wide)          # units seen across, at the post
cam.shift_x, cam.shift_y = float(sx), float(sy)

pr = bpy.context.preferences.addons["cycles"].preferences
pr.compute_device_type = "OPTIX"; pr.get_devices()
for d in pr.devices:
    d.use = d.type == "OPTIX"
sc.cycles.device = "GPU"; sc.cycles.samples = int(samples)
sc.render.filepath = os.path.abspath(out)

if extra:                                   # other flags on the same boards
    folder = os.path.join(os.path.dirname(bpy.data.filepath), "flags")
    for name, flag in zip(("fr", "de", "jp"), extra[0].split(",")):
        node = next(n for n in bpy.data.materials[name].node_tree.nodes if n.type == "TEX_IMAGE")
        node.image = bpy.data.images.load(os.path.join(folder, flag + ".png"))
if len(extra) > 1:
    for name in ("fr", "de", "jp"):
        bpy.data.objects[name + "_pivot"].rotation_euler.z *= float(extra[1])

bpy.context.view_layer.update()
dg = bpy.context.evaluated_depsgraph_get()
for name in ("fr", "de", "jp"):
    o = bpy.data.objects[name].evaluated_get(dg)
    spline = o.data.splines[0]
    pts = []
    for p in spline.points:
        v = world_to_camera_view(sc, sc.camera, o.matrix_world @ p.co.to_3d().copy() + (o.matrix_world.to_3x3() @ __import__("mathutils").Vector((0, 0, .12))))
        pts.append(f"{v.x * 100:.2f}% {(1 - v.y) * 100:.2f}%")
    print("BOARD", name, ",".join(pts[::3]))
bpy.ops.render.render(write_still=True)

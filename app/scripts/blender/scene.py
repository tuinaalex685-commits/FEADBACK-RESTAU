import bpy, bmesh, math, os, sys
from mathutils import Vector
D = os.path.dirname(os.path.abspath(__file__))
argv = sys.argv[sys.argv.index("--")+1:] if "--" in sys.argv else []
out = os.path.join(D, argv[0]) if argv else os.path.join(D, "hero.png")
avec_assiette = "noplate" not in argv
accent = next((a.split("=")[1] for a in argv if a.startswith("accent=")), "F5B301")

bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
for eng in ("BLENDER_EEVEE", "BLENDER_EEVEE_NEXT"):
    try: sc.render.engine = eng; break
    except Exception: pass
sc.render.film_transparent = True
sc.render.resolution_x = 1200; sc.render.resolution_y = 1400
sc.render.image_settings.file_format = "PNG"
sc.render.image_settings.color_mode = "RGBA"
sc.view_settings.view_transform = "Standard"
try: sc.eevee.taa_render_samples = 64
except Exception: pass
try: sc.eevee.use_shadows = True; sc.eevee.use_raytracing = True
except Exception: pass

def mat(name, color, rough=0.5, coat=0.0, img=None):
    m = bpy.data.materials.new(name); m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*color, 1)
    b.inputs["Roughness"].default_value = rough
    if coat: b.inputs["Coat Weight"].default_value = coat
    if img:
        t = m.node_tree.nodes.new("ShaderNodeTexImage")
        t.image = bpy.data.images.load(img)
        m.node_tree.links.new(t.outputs["Color"], b.inputs["Base Color"])
    return m

def srgb(h):
    c = [int(h[i:i+2],16)/255 for i in (0,2,4)]
    return tuple((x/12.92) if x<=0.04045 else ((x+0.055)/1.055)**2.4 for x in c)

# Assiette : profil tourné (rayon, hauteur)
if avec_assiette:
    prof = [(0,0.0),(0.55,0.0),(0.62,0.015),(0.9,0.06),(1.25,0.13),(1.32,0.14),(1.36,0.125),(1.3,0.11),(0.95,0.045),(0.62,-0.03),(0.5,-0.04),(0,-0.04)]
    me = bpy.data.meshes.new("assiette"); bm = bmesh.new()
    vs = [bm.verts.new((r,0,z)) for r,z in prof]
    es = [bm.edges.new((vs[i],vs[i+1])) for i in range(len(vs)-1)]
    bmesh.ops.spin(bm, geom=vs+es, cent=(0,0,0), axis=(0,0,1), angle=2*math.pi, steps=96, use_merge=True)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-4)
    bm.to_mesh(me); bm.free()
    a = bpy.data.objects.new("assiette", me); sc.collection.objects.link(a)
    for p in me.polygons: p.use_smooth = True
    a.modifiers.new("sub","SUBSURF").levels = 2
    creme = mat("email", srgb("1C1A18"), 0.22, coat=0.8)
    mangue = mat("bord", srgb(accent), 0.25, coat=0.5)
    me.materials.append(creme); me.materials.append(mangue)
    for p in me.polygons:
        r = Vector(p.center).xy.length
        if r > 1.18: p.material_index = 1
    a.rotation_euler = (0,0,0)
    gal = mat("galette", srgb("8E5420"), 0.6)
    for i,(x,y,r) in enumerate([(-0.35,0.15,0.3),(0.12,0.38,0.27),(0.25,-0.2,0.29)]):
        bpy.ops.mesh.primitive_uv_sphere_add(radius=r, location=(x,y,0.05), segments=48, ring_count=24)
        g = bpy.context.object; g.scale = (1,1,0.28); g.rotation_euler=(0.08*i,0.1,0)
        bpy.ops.object.shade_smooth(); g.data.materials.append(gal)
        tx = bpy.data.textures.new("n%d"%i,"CLOUDS"); tx.noise_scale=0.12
        d = g.modifiers.new("d","DISPLACE"); d.texture=tx; d.strength=0.025

# Ticket : plan texturé, légère courbure
me = bpy.data.meshes.new("ticket")
w, h = 1.0, 1.0*1410/1056
bm = bmesh.new()
bmesh.ops.create_grid(bm, x_segments=24, y_segments=32, size=0.5)
for v in bm.verts: v.co.x *= w; v.co.y *= h
uv = bm.loops.layers.uv.new()
for f in bm.faces:
    for l in f.loops:
        l[uv].uv = (l.vert.co.x/w+0.5, l.vert.co.y/h+0.5)
for v in bm.verts:
    v.co.z = 0.06*math.sin((v.co.y/h+0.5)*math.pi) - 0.03*(v.co.x/w)**2
bm.to_mesh(me); bm.free()
t = bpy.data.objects.new("ticket", me); sc.collection.objects.link(t)
for p in me.polygons: p.use_smooth = True
t.modifiers.new("ep","SOLIDIFY").thickness = 0.006
me.materials.append(mat("papier", (1,1,1), 0.75, img=os.path.join(D,"ticket-tex.png")))
t.location = (0.2, 0.05, 1.75 if avec_assiette else 0)
t.rotation_euler = (math.radians(58), math.radians(-6), math.radians(22))

# Lumières
def light(name, typ, loc, energy, size, color=(1,1,1)):
    L = bpy.data.lights.new(name, typ); L.energy = energy; L.color = color
    if typ == "AREA": L.size = size
    o = bpy.data.objects.new(name, L); sc.collection.objects.link(o); o.location = loc
    o.rotation_euler = (Vector((0,0,0.3)) - Vector(loc)).to_track_quat("-Z","Y").to_euler()
light("cle","AREA",(-2.5,-2.5,4.5),320,2.5,(1,0.96,0.9))
light("douce","AREA",(3.5,-1.5,2.5),90,4,(0.95,0.97,1))
light("contre","AREA",(0.5,3.5,3),220,2,(1,0.9,0.75))
w_ = bpy.data.worlds.new("monde"); sc.world = w_; w_.use_nodes = True
w_.node_tree.nodes["Background"].inputs[0].default_value = (*srgb("EFEBE5"),1)
w_.node_tree.nodes["Background"].inputs[1].default_value = 0.35

cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam")); sc.collection.objects.link(cam)
cam.data.lens = 72
cam.location = (3.0, -6.4, 3.6) if avec_assiette else (1.6,-3.8,1.4)
cam.rotation_euler = (Vector((0.05,0,0.95 if avec_assiette else 0)) - cam.location).to_track_quat("-Z","Y").to_euler()
sc.camera = cam
for o in sc.objects:
    if o.type == "MESH":
        if "calque=assiette" in argv and o.name.startswith("ticket"): o.hide_render = True
        if "calque=ticket" in argv and not o.name.startswith("ticket"): o.hide_render = True
sc.render.filepath = out
bpy.ops.render.render(write_still=True)
print("RENDU", out)

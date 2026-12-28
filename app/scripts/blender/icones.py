"""Illustrations 3D des rubriques du site public (Menu, Story Time, Avis, Infos).

Usage (depuis app/) :
  blender -b -P scripts/blender/icones.py -- <objet> <accent_hex> <sortie.png>
objet : canari | polaroids | medaille | epingle
Même lumière et même caméra pour toute la série : les illustrations forment une famille.
"""
import bpy, bmesh, math, os, sys
from mathutils import Vector

ICI = os.path.dirname(os.path.abspath(__file__))
PUBLIC = os.path.join(ICI, "..", "..", "public")
argv = sys.argv[sys.argv.index("--") + 1:]
objet, accent_hex, sortie = argv[0], argv[1], os.path.abspath(argv[2])

bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
for eng in ("BLENDER_EEVEE", "BLENDER_EEVEE_NEXT"):
    try:
        sc.render.engine = eng
        break
    except Exception:
        pass
sc.render.film_transparent = True
sc.render.resolution_x = sc.render.resolution_y = 900
sc.render.image_settings.file_format = "PNG"
sc.render.image_settings.color_mode = "RGBA"
sc.view_settings.view_transform = "Standard"
try:
    sc.eevee.taa_render_samples = 64
    sc.eevee.use_raytracing = True
except Exception:
    pass


def srgb(h):
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple((x / 12.92) if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c)


def mat(nom, h, rough=0.5, coat=0.0, img=None):
    m = bpy.data.materials.new(nom)
    m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*srgb(h), 1)
    b.inputs["Roughness"].default_value = rough
    if coat:
        b.inputs["Coat Weight"].default_value = coat
    if img:
        t = m.node_tree.nodes.new("ShaderNodeTexImage")
        t.image = bpy.data.images.load(img)
        m.node_tree.links.new(t.outputs["Color"], b.inputs["Base Color"])
    return m


ACCENT = mat("accent", accent_hex, 0.25, coat=0.6)
ENCRE = mat("encre", "1C1A18", 0.22, coat=0.8)
PAPIER = mat("papier", "F8F6F2", 0.7)
TERRE = mat("terre", "A85A34", 0.75)


def lisse(o, niveaux=2):
    for p in o.data.polygons:
        p.use_smooth = True
    o.modifiers.new("sub", "SUBSURF").levels = niveaux


def tour(nom, profil, materiau, pas=72):
    me = bpy.data.meshes.new(nom)
    bm = bmesh.new()
    vs = [bm.verts.new((r, 0, z)) for r, z in profil]
    es = [bm.edges.new((vs[i], vs[i + 1])) for i in range(len(vs) - 1)]
    bmesh.ops.spin(bm, geom=vs + es, cent=(0, 0, 0), axis=(0, 0, 1), angle=2 * math.pi, steps=pas, use_merge=True)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-4)
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new(nom, me)
    sc.collection.objects.link(o)
    me.materials.append(materiau)
    lisse(o)
    return o


cible = Vector((0, 0, 0.6))

if objet == "canari":
    # Canari : jarre de terre cuite, panse ronde, col étroit, lèvre roulée.
    tour("canari", [(0, 0), (0.55, 0), (0.95, 0.25), (1.12, 0.7), (1.05, 1.1), (0.7, 1.42), (0.5, 1.55),
                    (0.56, 1.66), (0.5, 1.72), (0.42, 1.6), (0, 1.6)], TERRE)
    bpy.ops.mesh.primitive_torus_add(major_radius=1.1, minor_radius=0.05, location=(0, 0, 0.78))
    b = bpy.context.object
    b.scale = (1, 1, 1)
    b.data.materials.append(ACCENT)
    bpy.ops.object.shade_smooth()
    # Couvercle en calebasse posé de travers.
    tour("couvercle", [(0, 0.12), (0.5, 0.06), (0.62, 0), (0.58, -0.03), (0, 0.05)], ENCRE)
    c = bpy.data.objects["couvercle"]
    c.location = (0.05, 0, 1.73)
    c.rotation_euler = (math.radians(8), math.radians(-6), 0)
    cible = Vector((0, 0, 0.85))

elif objet == "polaroids":
    photos = ["poulet-braise", "pintade-dolo", "galettes-de-mil"]
    for i, (slug, rz, x, z) in enumerate(zip(photos, (-14, 4, 18), (-0.75, 0.0, 0.75), (0.0, 0.22, 0.05))):
        bpy.ops.mesh.primitive_cube_add(size=1, location=(x, -i * 0.12, z + 0.8))
        cadre = bpy.context.object
        cadre.scale = (1.0, 0.03, 1.2)
        bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
        cadre.data.materials.append(PAPIER)
        bev = cadre.modifiers.new("b", "BEVEL")
        bev.width = 0.01
        bev.segments = 3
        bpy.ops.mesh.primitive_plane_add(size=0.86, location=(0, 0, 0))
        ph = bpy.context.object
        ph.data.materials.append(mat(f"photo{i}", "FFFFFF", 0.4, img=os.path.join(PUBLIC, "demo", "plats", f"{slug}.jpg")))
        ph.parent = cadre
        ph.location = (0, -0.017, 0.1)
        ph.rotation_euler = (math.radians(90), 0, 0)
        cadre.rotation_euler = (math.radians(4), math.radians(rz), math.radians(rz * 0.6))
    cible = Vector((0, 0, 0.85))

elif objet == "medaille":
    # Médaille « visite vérifiée » : disque à l'accent, étoile en relief, deux rubans.
    bpy.ops.mesh.primitive_cylinder_add(vertices=96, radius=1.0, depth=0.18, location=(0, 0, 1.15), rotation=(math.radians(90), 0, 0))
    d = bpy.context.object
    d.data.materials.append(ACCENT)
    bv = d.modifiers.new("b", "BEVEL")
    bv.width = 0.05
    bv.segments = 4
    bpy.ops.object.shade_smooth()
    me = bpy.data.meshes.new("etoile")
    bm = bmesh.new()
    pts = []
    for k in range(10):
        r = 0.55 if k % 2 == 0 else 0.24
        a = math.pi / 2 + k * math.pi / 5
        pts.append(bm.verts.new((r * math.cos(a), 0, r * math.sin(a))))
    f = bm.faces.new(pts)
    ext = bmesh.ops.extrude_face_region(bm, geom=[f])
    for v in [e for e in ext["geom"] if isinstance(e, bmesh.types.BMVert)]:
        v.co.y -= 0.12
    bm.normal_update()
    bm.to_mesh(me)
    bm.free()
    et = bpy.data.objects.new("etoile", me)
    sc.collection.objects.link(et)
    et.location = (0, -0.09, 1.15)
    me.materials.append(ENCRE)
    bv = et.modifiers.new("b", "BEVEL")
    bv.width = 0.025
    bv.segments = 3
    for sx in (-1, 1):
        bpy.ops.mesh.primitive_cube_add(size=1, location=(sx * 0.32, 0.05, 0.25))
        r = bpy.context.object
        r.scale = (0.34, 0.02, 0.95)
        r.rotation_euler = (0, math.radians(sx * -16), 0)
        r.data.materials.append(ENCRE)
    cible = Vector((0, 0, 0.75))

elif objet == "epingle":
    # Épingle de carte posée sur une petite assiette : « venir nous voir ».
    tour("assiette", [(0, 0), (0.9, 0), (1.25, 0.1), (1.3, 0.09), (1.0, 0.03), (0, 0.03)], PAPIER)
    bpy.ops.mesh.primitive_uv_sphere_add(radius=0.62, location=(0, 0, 1.55), segments=64, ring_count=32)
    tete = bpy.context.object
    tete.data.materials.append(ACCENT)
    bpy.ops.object.shade_smooth()
    bpy.ops.mesh.primitive_cone_add(vertices=64, radius1=0.5, radius2=0.0, depth=1.3, location=(0, 0, 0.75), rotation=(math.pi, 0, 0))
    pointe = bpy.context.object
    pointe.data.materials.append(ACCENT)
    bpy.ops.object.shade_smooth()
    bpy.ops.mesh.primitive_uv_sphere_add(radius=0.24, location=(0, -0.6, 1.6), segments=48, ring_count=24)
    oeil = bpy.context.object
    oeil.scale = (1, 0.3, 1)
    oeil.data.materials.append(PAPIER)
    bpy.ops.object.shade_smooth()
    cible = Vector((0, 0, 0.85))


def lumiere(nom, loc, energie, taille, couleur=(1, 1, 1)):
    L = bpy.data.lights.new(nom, "AREA")
    L.energy = energie
    L.size = taille
    L.color = couleur
    o = bpy.data.objects.new(nom, L)
    sc.collection.objects.link(o)
    o.location = loc
    o.rotation_euler = (cible - Vector(loc)).to_track_quat("-Z", "Y").to_euler()


lumiere("cle", (-2.5, -3.0, 4.2), 320, 2.5, (1, 0.96, 0.9))
lumiere("douce", (3.5, -2.0, 2.2), 110, 4, (0.95, 0.97, 1))
lumiere("contre", (0.5, 3.5, 3.0), 220, 2, (1, 0.9, 0.75))
monde = bpy.data.worlds.new("monde")
sc.world = monde
monde.use_nodes = True
monde.node_tree.nodes["Background"].inputs[0].default_value = (*srgb("EFEBE5"), 1)
monde.node_tree.nodes["Background"].inputs[1].default_value = 0.35

cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam"))
sc.collection.objects.link(cam)
cam.data.lens = 88 if objet == "polaroids" else 62
cam.location = cible + Vector((2.6, -6.0, 2.6))
cam.rotation_euler = (cible - cam.location).to_track_quat("-Z", "Y").to_euler()
sc.camera = cam
sc.render.filepath = sortie
bpy.ops.render.render(write_still=True)
print("RENDU", sortie)

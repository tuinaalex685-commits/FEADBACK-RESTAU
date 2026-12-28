"""
Modélise les objets 3D de TablePulse et les exporte en un seul GLB (couleurs par sommet, sans texture).
Usage, depuis app/ : blender -b -P scripts/blender/univers.py -- sortie.glb [apercu.png]
Tout est procédural : aucune ressource extérieure, aucun droit d'auteur à gérer.
"""
import math
import random
import sys

import bmesh
import bpy
import numpy as np
from mathutils import Matrix, Vector, noise
from mathutils.bvhtree import BVHTree

args = sys.argv[sys.argv.index("--") + 1:]
SORTIE = args[0]
random.seed(7)
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene


def lin(h):
    h = h.lstrip("#")
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return np.array([x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c])


def mel(a, b, t):
    return a + (b - a) * t


def lisse(a, b, x):
    t = min(1, max(0, (x - a) / (b - a)))
    return t * t * (3 - 2 * t)


def objet(nom, mesh):
    o = bpy.data.objects.new(nom, mesh)
    scene.collection.objects.link(o)
    return o


def appliquer(o):
    """Applique les modificateurs sans passer par bpy.ops."""
    m = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    nom = o.name
    bpy.data.objects.remove(o)
    n = objet(nom, m)
    n.name = nom
    return n


def finir(o, couleur, ao=0.0, doux=True):
    """Couleur par sommet, avec ombrage des creux calculé par lancer de rayons."""
    me = o.data
    if doux:
        for p in me.polygons:
            p.use_smooth = True
    me.update()
    n = len(me.vertices)
    occ = np.ones(n)
    if ao:
        bvh = BVHTree.FromObject(o, bpy.context.evaluated_depsgraph_get())
        dirs = []
        for i in range(28):
            z = 1 - (i + 0.5) / 28
            a = i * 2.39996
            r = math.sqrt(1 - z * z)
            dirs.append(Vector((r * math.cos(a), r * math.sin(a), z)))
        for v in me.vertices:
            q = v.normal.to_track_quat("Z", "Y")
            touche = sum(1 for d in dirs if bvh.ray_cast(v.co + v.normal * 0.012, q @ d, 0.55)[0] is not None)
            occ[v.index] = 1 - ao * (touche / 28)
    att = me.color_attributes.new("Col", "FLOAT_COLOR", "POINT")
    for v in me.vertices:
        c = couleur(v.co, v.normal, v.index) * occ[v.index]
        att.data[v.index].color = (*np.clip(c, 0, 1), 1)
    me.color_attributes.active_color = att
    print("OBJET", o.name, n)
    return o


def tour(nom, profil, seg=64, ferme=False):
    """Pièce tournée autour de l'axe Z, à partir d'un profil (rayon, hauteur)."""
    bm = bmesh.new()
    rangs = []
    for r, z in profil:
        rangs.append([bm.verts.new((0, 0, z))] if r < 1e-5 else [bm.verts.new((r * math.cos(2 * math.pi * i / seg), r * math.sin(2 * math.pi * i / seg), z)) for i in range(seg)])
    paires = list(zip(rangs, rangs[1:] + ([rangs[0]] if ferme else [])))
    if not ferme:
        paires = paires[: len(rangs) - 1]
    for a, b in paires:
        for i in range(seg):
            j = (i + 1) % seg
            if len(a) == 1 and len(b) == 1:
                continue
            if len(a) == 1:
                bm.faces.new((a[0], b[j], b[i]))
            elif len(b) == 1:
                bm.faces.new((a[i], a[j], b[0]))
            else:
                bm.faces.new((a[i], a[j], b[j], b[i]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(nom)
    bm.to_mesh(me)
    bm.free()
    return objet(nom, me)


def spline(pts, pas=6):
    """Catmull-Rom : adoucit un profil dessiné avec peu de points."""
    p = [pts[0]] + list(pts) + [pts[-1]]
    s = []
    for i in range(1, len(p) - 2):
        for k in range(pas):
            t = k / pas
            s.append(tuple(0.5 * (2 * p[i][d] + (p[i + 1][d] - p[i - 1][d]) * t + (2 * p[i - 1][d] - 5 * p[i][d] + 4 * p[i + 1][d] - p[i + 2][d]) * t * t + (3 * p[i][d] - p[i - 1][d] - 3 * p[i + 1][d] + p[i + 2][d]) * t ** 3) for d in range(len(p[0]))))
    s.append(tuple(pts[-1]))
    return s


def metaballs(nom, boules, res, lissage=4, cible=None):
    """Union organique de boules (x, y, z, rayon) : chair, liquide."""
    mb = bpy.data.metaballs.new(nom + "_mb")
    mb.resolution = mb.render_resolution = res
    mb.threshold = 0.6
    for x, y, z, r in boules:
        e = mb.elements.new()
        e.co = (x, y, z)
        e.radius = r * 1.95
        e.stiffness = 2.0
    o = bpy.data.objects.new(nom + "_mb", mb)
    scene.collection.objects.link(o)
    bpy.context.view_layer.update()
    me = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    bpy.data.objects.remove(o)
    n = objet(nom, me)
    m = n.modifiers.new("s", "SMOOTH")
    m.iterations = lissage
    m.factor = 0.5
    if cible and len(me.vertices) > cible:
        d = n.modifiers.new("d", "DECIMATE")
        d.ratio = cible / len(me.vertices)
    return appliquer(n)


def capsule(a, b, ra, rb, n=9):
    a, b = Vector(a), Vector(b)
    return [(*a.lerp(b, i / (n - 1)), mel(ra, rb, i / (n - 1))) for i in range(n)]


BLANC, JAUNE, ORANGE, BLEU = lin("#ffffff"), lin("#ffc400"), lin("#ff7a00"), lin("#1557ff")

# ── Poulet braisé ────────────────────────────────────────────────
b = []
for i in range(7):
    t = i / 6
    b.append((mel(-0.62, 0.55, t), 0, 0.42 + 0.06 * math.sin(t * 3.1), 0.40 + 0.13 * math.sin(t * math.pi) ** 0.8))
for s in (-1, 1):
    b += [(-0.28, 0.23 * s, 0.62, 0.36), (-0.02, 0.24 * s, 0.63, 0.35), (0.2, 0.2 * s, 0.55, 0.3)]      # poitrine
    b += capsule((0.22, 0.42 * s, 0.38), (0.60, 0.40 * s, 0.50), 0.29, 0.25, 5)                            # cuisse
    b += capsule((0.62, 0.39 * s, 0.52), (1.08, 0.22 * s, 0.74), 0.22, 0.09, 8)                            # pilon
    b += capsule((-0.42, 0.50 * s, 0.46), (-0.08, 0.66 * s, 0.34), 0.15, 0.12, 5)                          # aile
    b += capsule((-0.08, 0.66 * s, 0.34), (-0.36, 0.72 * s, 0.24), 0.12, 0.075, 5)
poulet = metaballs("poulet", b, 0.045, 3, 9500)
for v in poulet.data.vertices:
    v.co += v.normal * (noise.noise(v.co * 7) * 0.014 + noise.noise(v.co * 19) * 0.007)
DORE, CARAMEL, BRULE = lin("#f59a1e"), lin("#b8480c"), lin("#3f1305")


def peau(c, n, i):
    g = noise.noise(c * 2.3) * 0.5 + 0.5
    k = mel(DORE, CARAMEL, lisse(0.25, 0.8, g * 0.8 + (1 - n.z) * 0.22))
    d = (c.x * 0.85 + c.y * 0.55) * 6.2 + noise.noise(c * 3) * 0.7
    marque = lisse(0.80, 0.97, math.cos(d * math.pi / 1.15) * 0.5 + 0.5) * lisse(0.15, 0.7, n.z) * lisse(0.5, 0.7, c.z)
    k = mel(k, BRULE, marque * 0.86)
    return mel(k, BRULE, lisse(0.98, 1.12, c.x) * 0.6)


finir(poulet, peau, 0.75)
b = []
for s in (-1, 1):
    b += capsule((1.02, 0.235 * s, 0.72), (1.24, 0.165 * s, 0.82), 0.062, 0.055, 5)
    b += [(1.27, 0.115 * s, 0.86, 0.075), (1.285, 0.19 * s, 0.81, 0.075)]
finir(metaballs("os", b, 0.028, 2, 900), lambda c, n, i: lin("#fff1d6"), 0.3)

# ── Assiette : émail blanc, filets bleu et orange ────────────────
prof = spline([(0, 0.03), (0.7, 0.03), (1.12, 0.035), (1.30, 0.10), (1.42, 0.19), (1.74, 0.27), (1.80, 0.275), (1.83, 0.25), (1.78, 0.215), (1.44, 0.12), (1.2, 0.0), (1.05, -0.05), (0.98, -0.05), (0.92, -0.01), (0, -0.01)], 5)


def email(c, n, i):
    r = math.hypot(c.x, c.y)
    if n.z > 0 and 1.70 < r:
        return BLEU
    if n.z > 0 and 1.50 < r < 1.60:
        return ORANGE
    return BLANC


finir(tour("assiette", prof, 96), email, 0.35)

# ── Canari : le coffre au trésor de TablePulse ───────────────────
ext = spline([(0, -1.0), (0.42, -1.0), (0.80, -0.82), (1.08, -0.36), (1.10, 0.12), (0.88, 0.50), (0.70, 0.66), (0.68, 0.76), (0.80, 0.88), (0.86, 0.94), (0.80, 0.99)], 7)
inte = spline([(0.72, 0.95), (0.60, 0.78), (0.60, 0.62), (0.80, 0.42), (0.96, 0.05), (0.92, -0.35), (0.62, -0.78), (0, -0.86)], 5)
TERRE, TERRE2 = lin("#ff7a00"), lin("#d94f00")


def terre(c, n, i):
    r = math.hypot(c.x, c.y)
    dedans = (n.x * c.x + n.y * c.y) < 0 and c.z < 0.93 and r < 0.985
    if dedans:
        return lin("#5a1c00") * mel(0.35, 1, lisse(-0.6, 0.9, c.z))
    if c.z > 0.86:
        return JAUNE
    if -0.02 < c.z < 0.05 or 0.36 < c.z < 0.44:
        return BLANC
    if 0.05 <= c.z <= 0.36:
        return BLEU
    return mel(TERRE2, TERRE, lisse(-0.9, 0.1, c.z))


finir(tour("canari", ext + inte, 72), terre, 0.4)


def relief(nom, points, couleurs):
    """Petites perles et losanges posés en relief sur la frise."""
    bm = bmesh.new()
    cols = []
    for (co, rad, ech), col in zip(points, couleurs):
        avant = len(bm.verts)
        bmesh.ops.create_icosphere(bm, subdivisions=2, radius=rad, matrix=Matrix.Translation(co) @ Matrix.Rotation(math.atan2(co[1], co[0]), 4, "Z") @ Matrix.Diagonal((*ech, 1)))
        cols += [col] * (len(bm.verts) - avant)
    me = bpy.data.meshes.new(nom)
    bm.to_mesh(me)
    bm.free()
    return finir(objet(nom, me), lambda c, n, i: cols[i])


pts, cols = [], []
for i in range(20):
    a = 2 * math.pi * i / 20
    r = 1.055 if i % 2 else 1.045
    pts.append(((r * math.cos(a), r * math.sin(a), 0.2), 0.085 if i % 2 else 0.05, (0.45, 1, 1.25) if i % 2 else (0.6, 1, 1)))
    cols.append(JAUNE if i % 2 else BLANC)
relief("frise", pts, cols)

cp = spline([(0, 0.52), (0.13, 0.52), (0.19, 0.44), (0.15, 0.33), (0.13, 0.27), (0.24, 0.22), (0.52, 0.14), (0.80, 0.0), (0.88, -0.05), (0.86, -0.10), (0.78, -0.10), (0.68, -0.08), (0.66, -0.16), (0.6, -0.18), (0.4, -0.06), (0, 0.0)], 5)
finir(tour("couvercle", cp, 64), lambda c, n, i: JAUNE if c.z > 0.29 else (BLANC if 0.62 < math.hypot(c.x, c.y) < 0.74 and n.z > 0 else mel(TERRE2, TERRE, 0.9)), 0.35)

# ── Piment lanterne ──────────────────────────────────────────────
prof = spline([(0, -0.62), (0.06, -0.58), (0.20, -0.38), (0.36, -0.08), (0.40, 0.14), (0.30, 0.30), (0.14, 0.34), (0, 0.30)], 5)
pim = tour("piment", prof, 40)
for v in pim.data.vertices:
    a = math.atan2(v.co.y, v.co.x)
    k = 1 + 0.13 * math.cos(4 * a) * lisse(-0.5, 0.1, v.co.z) + 0.05 * noise.noise(v.co * 4)
    v.co.x = v.co.x * k + 0.10 * lisse(0, 1, -v.co.z) ** 2
    v.co.y *= k
finir(pim, lambda c, n, i: BLANC, 0.3)
VERT, VERT2 = lin("#2f9e2f"), lin("#8fd42a")
b = capsule((0, 0, 0.30), (0.05, 0.02, 0.62), 0.06, 0.045, 6) + [(0.05, 0.02, 0.65, 0.055)]
b += [(0.13 * math.cos(a), 0.13 * math.sin(a), 0.325, 0.05) for a in np.linspace(0, 2 * math.pi, 9)[:-1]] + [(0, 0, 0.33, 0.12)]
finir(metaballs("tige", b, 0.03, 2, 700), lambda c, n, i: mel(VERT, VERT2, lisse(0.3, 0.65, c.z)), 0.3)

# ── Tomate ───────────────────────────────────────────────────────
prof = spline([(0, -0.40), (0.22, -0.40), (0.46, -0.22), (0.52, 0.04), (0.42, 0.28), (0.20, 0.36), (0.07, 0.30), (0, 0.27)], 5)
tom = tour("tomate", prof, 48)
for v in tom.data.vertices:
    a = math.atan2(v.co.y, v.co.x)
    k = 1 + 0.045 * math.cos(6 * a) * lisse(-0.4, 0.3, v.co.z)
    v.co.x *= k
    v.co.y *= k
finir(tom, lambda c, n, i: mel(lin("#ff3b14"), lin("#e01505"), lisse(0.3, -0.3, c.z)), 0.3)
b = [(0, 0, 0.33, 0.06)] + capsule((0, 0, 0.33), (0.03, 0, 0.50), 0.045, 0.035, 4)
for i in range(5):
    a = 2 * math.pi * i / 5
    b += [(r * math.cos(a), r * math.sin(a), 0.36 + 0.03 * math.sin(r * 9) - r * r * 0.35, 0.052 * (1 - r * 1.7) + 0.012) for r in np.linspace(0.05, 0.36, 7)]
finir(metaballs("calice", b, 0.024, 1, 900), lambda c, n, i: VERT, 0.2)

# ── Rondelle de citron vert ──────────────────────────────────────
S, R = 96, [0, 0.05, 0.10, 0.20, 0.30, 0.38, 0.42, 0.445, 0.47, 0.50, 0.515]
bm = bmesh.new()
faces_c = []


def pulpe(a, r):
    q = abs(math.sin(a * 4.5))
    return lisse(0.10, 0.30, q) * lisse(0.05, 0.12, r) * (1 - lisse(0.385, 0.43, r))


for cote in (1, -1):
    rangs = []
    for r in R:
        rangs.append([bm.verts.new((r * math.cos(2 * math.pi * i / S), r * math.sin(2 * math.pi * i / S), cote * (0.055 + 0.018 * pulpe(2 * math.pi * i / S, r) - 0.02 * lisse(0.49, 0.515, r)))) for i in range(S)] if r else [bm.verts.new((0, 0, cote * 0.055))])
    for x, y in zip(rangs, rangs[1:]):
        for i in range(S):
            j = (i + 1) % S
            bm.faces.new((x[0], y[i], y[j]) if len(x) == 1 else (x[i], y[i], y[j], x[j]))
    faces_c.append(rangs[-1])
for i in range(S):
    j = (i + 1) % S
    bm.faces.new((faces_c[0][i], faces_c[1][i], faces_c[1][j], faces_c[0][j]))
bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
me = bpy.data.meshes.new("citron")
bm.to_mesh(me)
bm.free()


def agrume(c, n, i):
    r = math.hypot(c.x, c.y)
    if r > 0.485:
        return lin("#4fae16")
    return mel(lin("#f6ffd6"), lin("#a6e02a"), pulpe(math.atan2(c.y, c.x), r))


finir(objet("citron", me), agrume)

# ── Feuille ──────────────────────────────────────────────────────
bm = bmesh.new()
U, V = 22, 10
g = []
for i in range(U + 1):
    u = i / U
    larg = 0.30 * math.sin(math.pi * u ** 0.8) ** 0.85 + 0.004
    g.append([bm.verts.new((u * 1.1 - 0.55, (j / V * 2 - 1) * larg, 0.16 * math.sin(u * 2.6) + 0.35 * abs(j / V * 2 - 1) * larg + 0.018 * math.sin(u * 34) * abs(j / V * 2 - 1))) for j in range(V + 1)])
for i in range(U):
    for j in range(V):
        bm.faces.new((g[i][j], g[i + 1][j], g[i + 1][j + 1], g[i][j + 1]))
me = bpy.data.meshes.new("feuille")
bm.to_mesh(me)
bm.free()
f = objet("feuille", me)
m = f.modifiers.new("e", "SOLIDIFY")
m.thickness = 0.014
finir(appliquer(f), lambda c, n, i: mel(VERT2, VERT, lisse(0.0, 0.07, abs(c.y))))


# ── Formes gonflées : pièce, étoile, cœur, bulle ─────────────────
def gonfle(nom, contour, ep, couleur, cible, arrondi=0.05, lissage=10):
    """Contour 2D extrudé, remaillé puis lissé : un volume rond, comme moulé."""
    bm = bmesh.new()
    bas = [bm.verts.new((x, y, -ep / 2)) for x, y in contour]
    bm.faces.new(bas)
    r = bmesh.ops.extrude_face_region(bm, geom=list(bm.faces))
    bmesh.ops.translate(bm, vec=(0, 0, ep), verts=[v for v in r["geom"] if isinstance(v, bmesh.types.BMVert)])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(nom)
    bm.to_mesh(me)
    bm.free()
    o = objet(nom, me)
    m = o.modifiers.new("r", "REMESH")
    m.mode = "VOXEL"
    m.voxel_size = arrondi
    m = o.modifiers.new("s", "SMOOTH")
    m.iterations = lissage
    m.factor = 0.6
    o = appliquer(o)
    if len(o.data.vertices) > cible:
        m = o.modifiers.new("d", "DECIMATE")
        m.ratio = cible / len(o.data.vertices)
        o = appliquer(o)
    return finir(o, couleur, 0.2)


ct = []
for i in range(10):
    a = math.pi / 2 + i * math.pi / 5
    r = 0.62 if i % 2 == 0 else 0.33
    ct.append((r * math.cos(a), r * math.sin(a)))
gonfle("etoile", ct, 0.30, lambda c, n, i: JAUNE, 1500, 0.03, 9)
ct = [(0.034 * 16 * math.sin(t) ** 3, 0.034 * (13 * math.cos(t) - 5 * math.cos(2 * t) - 2 * math.cos(3 * t) - math.cos(4 * t)) + 0.06) for t in np.linspace(0, 2 * math.pi, 73)[:-1]]
gonfle("coeur", ct, 0.36, lambda c, n, i: lin("#ff2b45"), 1500, 0.034, 10)


def rect(w, h, r, n=8):
    p = []
    for cx, cy, a0 in ((w - r, h - r, 0), (-w + r, h - r, 90), (-w + r, -h + r, 180), (w - r, -h + r, 270)):
        p += [(cx + r * math.cos(math.radians(a0 + 90 * k / n)), cy + r * math.sin(math.radians(a0 + 90 * k / n))) for k in range(n + 1)]
    return p


ct = rect(0.72, 0.46, 0.26)
k = next(i for i, p in enumerate(ct) if p[1] < -0.45 and p[0] < 0)
ct = ct[: k + 1] + [(-0.44, -0.80), (-0.12, -0.46)] + ct[k + 1:]
gonfle("bulle", ct, 0.28, lambda c, n, i: BLANC, 2200, 0.034, 7)

prof = spline([(0, 0.06), (0.36, 0.06), (0.40, 0.065), (0.425, 0.10), (0.50, 0.10), (0.53, 0.06), (0.53, -0.06), (0.50, -0.10), (0.425, -0.10), (0.40, -0.065), (0.36, -0.06), (0, -0.06)], 3)
OR, OR2 = lin("#ffc61a"), lin("#ff9d00")
finir(tour("piece", prof, 48), lambda c, n, i: OR if math.hypot(c.x, c.y) > 0.41 else OR2, 0.3)
# La ligne de pouls, en relief sur les deux faces : la marque.
trace = [(-0.32, 0), (-0.17, 0), (-0.10, 0.07), (-0.02, -0.17), (0.07, 0.21), (0.14, 0), (0.32, 0)]
bm = bmesh.new()
for z in (0.062, -0.062):
    for (x0, y0), (x1, y1) in zip(trace, trace[1:]):
        L = math.hypot(x1 - x0, y1 - y0)
        mt = Matrix.Translation(((x0 + x1) / 2, (y0 + y1) / 2, z)) @ Matrix.Rotation(math.atan2(y1 - y0, x1 - x0), 4, "Z") @ Matrix.Rotation(math.pi / 2, 4, "Y")
        bmesh.ops.create_cone(bm, cap_ends=True, segments=10, radius1=0.032, radius2=0.032, depth=L, matrix=mt)
    for x, y in trace:
        bmesh.ops.create_icosphere(bm, subdivisions=1, radius=0.032, matrix=Matrix.Translation((x, y, z)))
me = bpy.data.meshes.new("pouls")
bm.to_mesh(me)
bm.free()
finir(objet("pouls", me), lambda c, n, i: OR)

# ── Liquides ─────────────────────────────────────────────────────
# Couronne : l'instant figé où une goutte frappe la surface.
b = []
NA = 84
doigts = {int(i * NA / 15 + random.uniform(-1.6, 1.6)) % NA: random.uniform(0.35, 1.0) for i in range(15)}
for i in range(NA):
    a = 2 * math.pi * i / NA
    h = 0.42 + 0.10 * math.sin(a * 3 + 1) + 0.06 * math.sin(a * 7)
    pres = max((doigts[d] * math.exp(-(min(abs(i - d), NA - abs(i - d)) / 1.5) ** 2) for d in doigts), default=0)
    haut = h * (1 + 0.55 * pres)
    for kk in range(6):
        t = kk / 5
        r = 1.0 + 0.30 * t ** 1.6
        b.append((r * math.cos(a), r * math.sin(a), haut * t, mel(0.125, 0.062, t)))
    b.append((1.13 * math.cos(a), 1.13 * math.sin(a), -0.02, 0.10))
    b.append((0.86 * math.cos(a), 0.86 * math.sin(a), -0.02, 0.10))
for d, lon in doigts.items():
    a = 2 * math.pi * d / NA + random.uniform(-0.03, 0.03)
    z0, r0 = 0.42 * (1 + 0.55 * lon), 1.30
    for kk in range(1, 8):
        t = kk / 7
        r, z = r0 + 0.42 * lon * t, z0 + 0.62 * lon * t - 0.10 * t * t
        b.append((r * math.cos(a), r * math.sin(a), z, mel(0.062, 0.040, t)))
    b.append((r * math.cos(a), r * math.sin(a), z + 0.03, random.uniform(0.075, 0.105)))
    if lon > 0.6:
        r, z = r + 0.16, z + 0.20
        b.append((r * math.cos(a), r * math.sin(a), z, random.uniform(0.045, 0.075)))
finir(metaballs("couronne", b, 0.042, 3, 15000), lambda c, n, i: BLANC)

# Ruban : une coulée qui s'enroule autour du plat. Le rouge du sommet garde l'avancée le long du trajet.
b, chemin = [], []
NT = 190
for i in range(NT):
    t = i / (NT - 1)
    a = -0.6 + t * 2 * math.pi * 1.32
    r = 2.02 + 0.22 * math.sin(t * 9) - 0.35 * t
    z = -0.15 + 1.75 * t ** 1.15 + 0.16 * math.sin(t * 11)
    ep = (0.17 * math.sin(math.pi * min(1, t * 1.02 + 0.05)) ** 0.6 + 0.035) * (1 + 0.22 * math.sin(t * 37))
    p = (r * math.cos(a), r * math.sin(a), z)
    chemin.append((t, p))
    b.append((*p, ep))
    b.append((p[0] * 1.045, p[1] * 1.045, p[2] + ep * 0.9, ep * 0.72))
    if i % 11 == 5 and 0.08 < t < 0.97:
        lon = random.uniform(0.18, 0.46)
        s = random.choice((-1, 1, 1))
        for kk in range(1, 6):
            q = kk / 5
            e = r + lon * q * 0.8
            b.append((e * math.cos(a - 0.10 * q), e * math.sin(a - 0.10 * q), z + s * lon * q * 0.8, mel(0.075, 0.03, q)))
        b.append((e * math.cos(a - 0.10), e * math.sin(a - 0.10), z + s * lon * 0.86, random.uniform(0.05, 0.08)))
rub = metaballs("ruban", b, 0.046, 3, 17000)
ts = np.array([t for t, _ in chemin])
pc = np.array([p for _, p in chemin])
finir(rub, lambda c, n, i: np.array([ts[np.argmin(((pc - np.array(c)) ** 2).sum(1))], 1, 1]))

# ── Export ───────────────────────────────────────────────────────
mat = bpy.data.materials.new("base")
for o in scene.objects:
    o.data.materials.clear()
    o.data.materials.append(mat)
bpy.ops.export_scene.gltf(filepath=SORTIE, export_format="GLB", export_vertex_color="ACTIVE", export_materials="NONE", export_yup=True, export_apply=True, export_texcoords=False, export_animations=False)
print("EXPORT", SORTIE)

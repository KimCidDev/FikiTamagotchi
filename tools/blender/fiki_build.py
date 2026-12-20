# Fiki — montagem procedural no Blender (5.x)
# Uso: no Blender, Scripting → abrir este arquivo → Run Script
# (ou exec(open(caminho).read()) pelo MCP).
# Proporções medidas nas vistas dos vídeos (frente g2 t=3,1s, costas g2 t=2,0s, perfil g5 t=0,2s).
# Os nomes das juntas são os mesmos do Fiki web (src/fiki/fikiRig.js) para o GLB encaixar no contrato.
import bpy, bmesh, math, os
from mathutils import Vector, Matrix

ROOT = os.path.join(os.path.expanduser("~"), "Documents", "Fiki3D")
REFS = os.path.join(ROOT, "refs")

# three (y para cima, +z para a câmera)  →  Blender (z para cima, -y para a câmera)
def V(x, y, z):
    return Vector((x, -z, y))

def hexrgb(h, a=1.0):
    h = h.lstrip('#')
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    c = [((v + 0.055) / 1.055) ** 2.4 if v > 0.04045 else v / 12.92 for v in c]  # sRGB → linear
    return (*c, a)

# ---------------- limpar cena ----------------
def reset():
    for o in list(bpy.data.objects):
        bpy.data.objects.remove(o, do_unlink=True)
    for coll in (bpy.data.meshes, bpy.data.materials, bpy.data.armatures, bpy.data.images, bpy.data.curves, bpy.data.lights, bpy.data.cameras):
        for d in list(coll):
            if d.users == 0:
                coll.remove(d)

# ---------------- materiais ----------------
def mat(name, color, rough=0.5, coat=0.0, emis=None, emis_strength=0.0, sheen=0.0, metal=0.0):
    m = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes.get("Principled BSDF")
    b.inputs["Base Color"].default_value = hexrgb(color)
    b.inputs["Roughness"].default_value = rough
    b.inputs["Metallic"].default_value = metal
    if "Coat Weight" in b.inputs:
        b.inputs["Coat Weight"].default_value = coat
        b.inputs["Coat Roughness"].default_value = 0.08
    if "Sheen Weight" in b.inputs:
        b.inputs["Sheen Weight"].default_value = sheen
    if emis:
        b.inputs["Emission Color"].default_value = hexrgb(emis)
        b.inputs["Emission Strength"].default_value = emis_strength
    return m

def image_mat(name, path):
    m = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    b = nt.nodes.get("Principled BSDF")
    tex = nt.nodes.new("ShaderNodeTexImage")
    tex.image = bpy.data.images.load(path, check_existing=True)
    nt.links.new(tex.outputs["Color"], b.inputs["Base Color"])
    nt.links.new(tex.outputs["Color"], b.inputs["Emission Color"])
    b.inputs["Emission Strength"].default_value = 0.6
    nt.links.new(tex.outputs["Alpha"], b.inputs["Alpha"])
    b.inputs["Roughness"].default_value = 0.4
    try:
        m.surface_render_method = 'BLENDED'
    except Exception:
        m.blend_method = 'BLEND'
    return m

def vcol_mat(name, rough=0.25, coat=1.0):
    m = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    b = nt.nodes.get("Principled BSDF")
    attr = nt.nodes.new("ShaderNodeVertexColor")
    attr.layer_name = "Col"
    nt.links.new(attr.outputs["Color"], b.inputs["Base Color"])
    b.inputs["Roughness"].default_value = rough
    if "Coat Weight" in b.inputs:
        b.inputs["Coat Weight"].default_value = coat
    return m

def make_materials():
    return {
        "shell": mat("shell_lilac", "#f7f4fc", rough=0.3, coat=0.6),
        "visor": mat("visor_black", "#07040f", rough=0.06, coat=1.0, metal=0.1),
        "hoodie": mat("hoodie_purple", "#5b2fb8", rough=0.92, sheen=0.5),
        "hoodieDark": mat("hoodie_purple_dark", "#4a2597", rough=0.95, sheen=0.4),
        "phones": mat("headphones_purple", "#6a43cf", rough=0.38, coat=0.4),
        "ring": mat("headphones_ring", "#b49cff", rough=0.3, emis="#6b4be0", emis_strength=0.6),
        "skin": mat("skin_white", "#f4f1f8", rough=0.42, coat=0.3),
        "upper": mat("sneakers", "#5a33b0", rough=0.6),
        "sole": mat("sneakers_sole", "#f3f0f8", rough=0.6),
        "glow": mat("eyes_cyan_emissive", "#35e6f5", rough=0.3, emis="#35e6f5", emis_strength=4.0),
        "string": mat("hoodie_string", "#efeaf6", rough=0.5),
        "tip": mat("string_tip", "#b9b4c6", rough=0.3, metal=0.7),
        "fin": vcol_mat("fin_gradient"),
        "logo": image_mat("femik_symbol", os.path.join(REFS, "femik_F.png")),
    }

# ---------------- utilitários de malha ----------------
COLL = None

def link(obj):
    COLL.objects.link(obj)
    return obj

def mesh_from_bm(name, bm, material, smooth=True):
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    if smooth:
        for p in me.polygons:
            p.use_smooth = True
    me.materials.append(material)
    return link(bpy.data.objects.new(name, me))

def add_mod(obj, kind, **kw):
    m = obj.modifiers.new(kind.lower(), kind)
    for k, v in kw.items():
        setattr(m, k, v)
    return m

def uv_sphere(name, material, segs=48, rings=24, transform=None):
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=segs, v_segments=rings, radius=1.0)
    if transform:
        for v in bm.verts:
            v.co = transform(v.co)
    return mesh_from_bm(name, bm, material)

def rounded_box(name, material, size, radius, segments=4):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    for v in bm.verts:
        v.co = Vector((v.co.x * size[0], v.co.y * size[1], v.co.z * size[2]))
    o = mesh_from_bm(name, bm, material)
    add_mod(o, "BEVEL", width=radius, segments=segments, limit_method='NONE')
    return o

def cylinder(name, material, r1, r2, depth, segs=32):
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=segs, radius1=r1, radius2=r2, depth=depth)
    o = mesh_from_bm(name, bm, material)
    return o

def torus(name, material, R, r, arc=2 * math.pi, segs=40, rsegs=12):
    bm = bmesh.new()
    verts = []
    n = segs + (0 if arc >= 2 * math.pi - 1e-6 else 1)
    for i in range(n):
        a = arc * i / segs
        row = []
        for j in range(rsegs):
            b = 2 * math.pi * j / rsegs
            row.append(bm.verts.new(((R + r * math.cos(b)) * math.cos(a), (R + r * math.cos(b)) * math.sin(a), r * math.sin(b))))
        verts.append(row)
    closed = arc >= 2 * math.pi - 1e-6
    for i in range(segs if closed else n - 1):
        a, c = verts[i], verts[(i + 1) % n]
        for j in range(rsegs):
            bm.faces.new((a[j], a[(j + 1) % rsegs], c[(j + 1) % rsegs], c[j]))
    return mesh_from_bm(name, bm, material)

def lathe(name, material, profile, segs=48, zscale=1.0):
    # profile: lista (raio, altura) em coordenadas three; gira em torno do eixo vertical
    bm = bmesh.new()
    rows = []
    for (r, y) in profile:
        row = []
        for i in range(segs):
            a = 2 * math.pi * i / segs
            row.append(bm.verts.new((r * math.cos(a), r * math.sin(a) * zscale, y)))
        rows.append(row)
    for k in range(len(rows) - 1):
        for i in range(segs):
            f = (rows[k][i], rows[k][(i + 1) % segs], rows[k + 1][(i + 1) % segs], rows[k + 1][i])
            try:
                bm.faces.new(f)
            except ValueError:
                pass
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return mesh_from_bm(name, bm, material)

def plane(name, material, w, h):
    bm = bmesh.new()
    bmesh.ops.create_grid(bm, x_segments=1, y_segments=1, size=0.5)
    uv = bm.loops.layers.uv.new("UVMap")
    for f in bm.faces:
        for l in f.loops:
            l[uv].uv = (l.vert.co.x + 0.5, l.vert.co.y + 0.5)
    for v in bm.verts:
        v.co = Vector((v.co.x * w, v.co.y * h, 0))
    return mesh_from_bm(name, bm, material, smooth=False)

def place(o, pos3, rot=(0, 0, 0)):
    # pos3 em coordenadas three; rot em radianos (eixos Blender)
    o.location = V(*pos3)
    o.rotation_euler = rot
    return o

# ---------------- peças ----------------
def build_head(M):
    f = lambda v, e: math.copysign(abs(v) ** e, v)
    # casco superelipsoide: largura 0.82, altura 0.62, profundidade 0.74 (three)
    shell = uv_sphere("head_shell", M["shell"], 64, 40,
                      lambda c: Vector((f(c.x, 0.78) * 0.41, f(c.y, 0.8) * 0.37, f(c.z, 0.85) * 0.31)))
    add_mod(shell, "SUBSURF", levels=1, render_levels=2)
    place(shell, (0, 1.17, 0))
    # visor: meia-esfera achatada, saliente na frente
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=64, v_segments=32, radius=1.0)
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.co.y > 0.02], context='VERTS')
    for v in bm.verts:
        v.co = Vector((v.co.x * 0.31, v.co.y * 0.1, v.co.z * 0.205))
    visor = mesh_from_bm("visor", bm, M["visor"])
    place(visor, (0, 1.17, 0.295))
    parts = [shell, visor]
    # fones
    for sx in (-1, 1):
        cup = cylinder(f"phone_cup.{'L' if sx > 0 else 'R'}", M["phones"], 0.15, 0.14, 0.1)
        add_mod(cup, "BEVEL", width=0.02, segments=3, limit_method='ANGLE')
        cup.rotation_euler = (0, math.pi / 2, 0)
        cup.location = V(sx * 0.395, 1.16, -0.01)
        ring = torus(f"phone_ring.{'L' if sx > 0 else 'R'}", M["ring"], 0.11, 0.018)
        ring.rotation_euler = (0, math.pi / 2, 0)
        ring.location = V(sx * 0.447, 1.16, -0.01)
        lg = plane(f"phone_logo.{'L' if sx > 0 else 'R'}", M["logo"], 0.13, 0.13)
        lg.rotation_euler = (math.pi / 2, 0, sx * math.pi / 2)
        lg.location = V(sx * 0.449, 1.16, -0.01)
        parts += [cup, ring, lg]
    return parts

def build_fin(M):
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=48, v_segments=24, radius=1.0)
    col = bm.loops.layers.color.new("Col")
    tip, mid, base = Vector(hexrgb("#c25cf0")[:3]), Vector(hexrgb("#8e7cff")[:3]), Vector(hexrgb("#45dcf2")[:3])
    for v in bm.verts:
        x, y, z = v.co.x, v.co.z, -v.co.y   # trabalha em eixos three (y para cima)
        u = (x + 1) / 2
        taper = 0.35 + 0.65 * max(0.0, math.sin(math.pi * min(1, u * 1.05))) ** 0.7
        nx = x * 0.32
        ny = y * 0.075 * taper + math.sin(u * math.pi) * 0.1 - (1 - u) * 0.05
        nz = z * 0.16 * taper
        v.co = V(nx, ny, nz)
    for face in bm.faces:
        for l in face.loops:
            u = (l.vert.co.x / 0.32 + 1) / 2
            c = tip.lerp(mid, u * 2) if u < 0.5 else mid.lerp(base, (u - 0.5) * 2)
            l[col] = (*c, 1.0)
    fin = mesh_from_bm("fin", bm, M["fin"])
    add_mod(fin, "SUBSURF", levels=1, render_levels=2)
    place(fin, (0.08 - 0.17, 1.17 + 0.29 + 0.03, -0.02 + 0.02))
    fin.rotation_euler = (0, -0.12, 0)
    return [fin]

def build_body(M):
    prof = [(0.0, 0.0), (0.25, 0.0), (0.31, 0.03), (0.32, 0.1), (0.315, 0.25), (0.3, 0.38), (0.26, 0.47), (0.17, 0.53), (0.09, 0.555), (0.0, 0.56)]
    hoodie = lathe("hoodie", M["hoodie"], prof, 48, zscale=0.78)
    add_mod(hoodie, "SUBSURF", levels=1, render_levels=2)
    place(hoodie, (0, 0.30, 0))
    hem = torus("hoodie_hem", M["hoodieDark"], 0.29, 0.03)
    hem.scale = (1, 0.78, 1)
    place(hem, (0, 0.33, 0))
    pocket = rounded_box("hoodie_pocket", M["hoodieDark"], (0.3, 0.04, 0.14), 0.02)
    place(pocket, (0, 0.46, 0.235), (0.12, 0, 0))
    logo = plane("chest_logo", M["logo"], 0.15, 0.15)
    place(logo, (0, 0.6, 0.262), (math.pi / 2 - 0.12, 0, 0))
    hood = torus("hood", M["hoodie"], 0.15, 0.06, arc=math.pi * 1.3, segs=24, rsegs=10)
    place(hood, (0, 0.85, -0.04), (0.2, 0, math.pi * 1.15 - math.pi / 2))
    parts = [hoodie, hem, pocket, logo, hood]
    for sx in (-1, 1):
        s = cylinder(f"string.{'L' if sx > 0 else 'R'}", M["string"], 0.008, 0.008, 0.11, 8)
        place(s, (sx * 0.07, 0.77, 0.215), (0.4, 0, 0))
        t = cylinder(f"string_tip.{'L' if sx > 0 else 'R'}", M["tip"], 0.012, 0.012, 0.03, 10)
        place(t, (sx * 0.07, 0.715, 0.24))
        parts += [s, t]
    # mochila
    pack = rounded_box("backpack", M["hoodieDark"], (0.44, 0.17, 0.4), 0.07, 5)
    place(pack, (0, 0.6, -0.27))
    strip = rounded_box("backpack_strip", M["glow"], (0.025, 0.03, 0.2), 0.01, 2)
    place(strip, (-0.23, 0.58, -0.24))
    plogo = plane("backpack_logo", M["logo"], 0.1, 0.1)
    place(plogo, (0, 0.63, -0.358), (math.pi / 2, 0, math.pi))
    parts += [pack, strip, plogo]
    for sx in (-1, 1):
        st = rounded_box(f"strap.{'L' if sx > 0 else 'R'}", M["phones"], (0.05, 0.03, 0.36), 0.012, 2)
        place(st, (sx * 0.19, 0.63, 0.17), (0.25, 0, 0))
        parts.append(st)
    return parts

def build_arm(M, side):
    sx = 1 if side == "L" else -1
    sleeve = uv_sphere(f"sleeve.{side}", M["hoodie"], 32, 16, lambda c: Vector((c.x * 0.075, c.y * 0.075, c.z * 0.175)))
    cuff = cylinder(f"cuff.{side}", M["hoodieDark"], 0.07, 0.07, 0.05, 24)
    hand = uv_sphere(f"hand.{side}", M["skin"], 32, 16, lambda c: Vector((c.x * 0.075, c.y * 0.064, c.z * 0.083)))
    thumb = uv_sphere(f"thumb.{side}", M["skin"], 16, 8, lambda c: c * 0.03)
    # braço levemente aberto (rotação 0.32 rad), como no Fiki web
    sh = V(sx * 0.27, 0.76, 0.0)
    ang = sx * 0.32
    def along(d, off=(0, 0, 0)):
        # ponto a d metros "abaixo" do ombro, inclinado para fora
        return sh + Vector((math.sin(ang) * d + off[0], off[1], -math.cos(ang) * d + off[2]))
    sleeve.location = along(0.14); sleeve.rotation_euler = (0, -ang, 0)
    cuff.location = along(0.27); cuff.rotation_euler = (0, -ang, 0)
    hand.location = along(0.33)
    thumb.location = along(0.31, (-sx * 0.05, -0.04, 0))
    return [sleeve, cuff, hand, thumb]

def build_leg(M, side):
    sx = 1 if side == "L" else -1
    leg = cylinder(f"leg.{side}", M["skin"], 0.072, 0.068, 0.2, 24)
    place(leg, (sx * 0.12, 0.23, 0))
    sole = rounded_box(f"sole.{side}", M["sole"], (0.19, 0.3, 0.07), 0.03, 3)
    place(sole, (sx * 0.12, 0.035, 0.03))
    upper = rounded_box(f"shoe_upper.{side}", M["upper"], (0.17, 0.25, 0.1), 0.045, 3)
    place(upper, (sx * 0.12, 0.11, 0.02))
    band = rounded_box(f"shoe_band.{side}", M["sole"], (0.175, 0.12, 0.03), 0.012, 2)
    place(band, (sx * 0.12, 0.125, 0.08))
    strip = rounded_box(f"shoe_glow.{side}", M["glow"], (0.02, 0.11, 0.025), 0.008, 2)
    place(strip, (sx * 0.208, 0.075, 0.06))
    return [leg, sole, upper, band, strip]

# ---------------- esqueleto ----------------
BONES = [
    # nome, cabeça (three), cauda (three), pai
    ("root", (0, 0, 0), (0, 0.15, 0), None),
    ("hips", (0, 0.33, 0), (0, 0.42, 0), "root"),
    ("chest", (0, 0.33, 0), (0, 0.85, 0), "hips"),
    ("neck", (0, 0.85, 0), (0, 0.9, 0), "chest"),
    ("head", (0, 0.9, 0), (0, 1.45, 0), "neck"),
    ("fin", (0.08, 1.46, -0.02), (-0.2, 1.52, 0.0), "head"),
    ("upperArm.L", (0.27, 0.76, 0), (0.37, 0.45, 0), "chest"),
    ("upperArm.R", (-0.27, 0.76, 0), (-0.37, 0.45, 0), "chest"),
    ("thigh.L", (0.12, 0.33, 0), (0.12, 0.0, 0), "hips"),
    ("thigh.R", (-0.12, 0.33, 0), (-0.12, 0.0, 0), "hips"),
]

def build_armature():
    arm_data = bpy.data.armatures.new("fiki_rig")
    arm = link(bpy.data.objects.new("fiki_rig", arm_data))
    bpy.context.view_layer.objects.active = arm
    bpy.ops.object.mode_set(mode='EDIT')
    eb = arm_data.edit_bones
    for name, h, t, parent in BONES:
        b = eb.new(name)
        b.head = V(*h)
        b.tail = V(*t)
        if parent:
            b.parent = eb[parent]
    bpy.ops.object.mode_set(mode='OBJECT')
    return arm

def parent_to_bone(obj, arm, bone):
    mw = obj.matrix_world.copy()
    obj.parent = arm
    obj.parent_type = 'BONE'
    obj.parent_bone = bone
    obj.matrix_world = mw

# ---------------- montagem ----------------
def build():
    global COLL
    reset()
    COLL = bpy.data.collections.get("Fiki") or bpy.data.collections.new("Fiki")
    if COLL.name not in bpy.context.scene.collection.children:
        bpy.context.scene.collection.children.link(COLL)
    M = make_materials()
    head = build_head(M)
    fin = build_fin(M)
    body = build_body(M)
    armL, armR = build_arm(M, "L"), build_arm(M, "R")
    legL, legR = build_leg(M, "L"), build_leg(M, "R")
    bpy.context.view_layer.update()
    rig = build_armature()
    bpy.context.view_layer.update()
    for o in head: parent_to_bone(o, rig, "head")
    for o in fin: parent_to_bone(o, rig, "fin")
    for o in body: parent_to_bone(o, rig, "chest")
    for o in armL: parent_to_bone(o, rig, "upperArm.L")
    for o in armR: parent_to_bone(o, rig, "upperArm.R")
    for o in legL: parent_to_bone(o, rig, "thigh.L")
    for o in legR: parent_to_bone(o, rig, "thigh.R")
    return rig

# ---------------- estúdio de conferência ----------------
def studio():
    scn = bpy.context.scene
    scn.render.engine = 'BLENDER_EEVEE'
    scn.render.resolution_x, scn.render.resolution_y = 900, 1100
    scn.view_settings.view_transform = 'AgX'
    w = scn.world or bpy.data.worlds.new("World")
    scn.world = w
    w.use_nodes = True
    bg = w.node_tree.nodes.get("Background")
    bg.inputs["Color"].default_value = hexrgb("#e9e4f4")
    bg.inputs["Strength"].default_value = 0.9
    def light(name, kind, loc, energy, color="#ffffff", size=2.0):
        ld = bpy.data.lights.new(name, kind)
        ld.energy = energy
        ld.color = hexrgb(color)[:3]
        if hasattr(ld, "size"): ld.size = size
        o = bpy.data.objects.new(name, ld)
        scn.collection.objects.link(o)
        o.location = loc
        o.rotation_euler = (Vector((0, 0, 0.8)) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
        return o
    light("key", 'AREA', (-2.0, -3.0, 3.0), 450, "#fff3df", 3)
    light("rim", 'AREA', (2.5, 2.5, 2.2), 260, "#b9a6ff", 2)
    light("fill", 'AREA', (2.5, -2.5, 1.0), 120, "#d8fbff", 3)
    cam_d = bpy.data.cameras.new("cam")
    cam_d.lens = 70
    cam = bpy.data.objects.new("cam", cam_d)
    scn.collection.objects.link(cam)
    scn.camera = cam
    return cam

def aim_camera(cam, yaw_deg, dist=5.2, height=1.0, target_z=0.82):
    a = math.radians(yaw_deg)
    cam.location = (math.sin(a) * dist, -math.cos(a) * dist, height)
    cam.rotation_euler = (Vector((0, 0, target_z)) - cam.location).to_track_quat('-Z', 'Y').to_euler()

def export_glb(path):
    bpy.ops.object.select_all(action='DESELECT')
    for o in COLL.all_objects:
        o.select_set(True)
    bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', use_selection=True, export_apply=True,
                              export_yup=True, export_animations=True, export_skins=False)

if __name__ == "__main__" or True:
    rig = build()

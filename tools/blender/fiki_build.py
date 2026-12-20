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
        "shell": mat("shell_lilac", "#ede6f7", rough=0.28, coat=0.7),
        "visor": mat("visor_black", "#06030e", rough=0.05, coat=1.0, metal=0.15),
        "hoodie": mat("hoodie_purple", "#5a3196", rough=0.9, sheen=0.6),
        "hoodieDark": mat("hoodie_purple_dark", "#452479", rough=0.95, sheen=0.5),
        "phones": mat("headphones_purple", "#4f2fb0", rough=0.38, coat=0.5),
        "phonesDark": mat("headphones_purple_dark", "#2a175f", rough=0.5, coat=0.3),
        "phonesCore": mat("headphones_core", "#140a33", rough=0.2, coat=0.8),
        "rim": mat("visor_rim", "#2b1866", rough=0.35, coat=0.6),
        "ring": mat("headphones_ring", "#8f78e8", rough=0.3, emis="#6b4be0", emis_strength=0.3),
        "skin": mat("skin_white", "#f4f1f8", rough=0.42, coat=0.3),
        "upper": mat("sneakers", "#5a33b0", rough=0.6),
        "sole": mat("sneakers_sole", "#f3f0f8", rough=0.6),
        "glow": mat("eyes_cyan_emissive", "#35e6f5", rough=0.3, emis="#35e6f5", emis_strength=4.0),
        "string": mat("hoodie_string", "#efeaf6", rough=0.5),
        "tip": mat("string_tip", "#b9b4c6", rough=0.3, metal=0.7),
        "fin": vcol_mat("fin_gradient", rough=0.45, coat=0.15),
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
# ---------------- cabeça (v2: medida nas vistas dos vídeos e nas imagens 2D) ----------------
HEAD_C = (0.0, 1.40, 0.0)   # v3: medido no frame de frente (pescoço visível entre capuz e cabeça)          # centro da cabeça (three)
HEAD_A, HEAD_B, HEAD_D = 0.42, 0.335, 0.39   # semi-eixos: largura, altura, profundidade
HEAD_E1, HEAD_E2 = 0.82, 0.96      # expoentes do superelipsoide (vertical, horizontal)

def _sgnpow(v, e):
    return math.copysign(abs(v) ** e, v)

def head_point(phi, theta, inflate=1.0):
    """Ponto no casco (coordenadas three, relativas ao centro). phi = latitude, theta = longitude (pi/2 = frente)."""
    cp, sp = math.cos(phi), math.sin(phi)
    x = HEAD_A * _sgnpow(cp, HEAD_E1) * _sgnpow(math.cos(theta), HEAD_E2)
    y = HEAD_B * _sgnpow(sp, HEAD_E1)
    z = HEAD_D * _sgnpow(cp, HEAD_E1) * _sgnpow(math.sin(theta), HEAD_E2)
    return Vector((x * inflate, y * inflate, z * inflate))

def head_radius_dir(d):
    """Distância do centro até o casco na direção d (three)."""
    ax, ay, az = abs(d.x) / HEAD_A + 1e-9, abs(d.y) / HEAD_B + 1e-9, abs(d.z) / HEAD_D + 1e-9
    f = (ax ** (2 / HEAD_E2) + az ** (2 / HEAD_E2)) ** (HEAD_E2 / HEAD_E1) + ay ** (2 / HEAD_E1)
    return f ** (-HEAD_E1 / 2)

def grid_mesh(name, material, fn, nu, nv, closed_u=False, uv=True, smooth=True):
    """Malha a partir de fn(i/nu, j/nv) -> Vector (three); u em volta, v de baixo p/ cima."""
    bm = bmesh.new()
    rows = []
    cu = nu if closed_u else nu + 1
    for j in range(nv + 1):
        row = []
        for i in range(cu):
            p = fn(i / nu, j / nv)
            row.append(bm.verts.new(V(*p)))
        rows.append(row)
    uvl = bm.loops.layers.uv.new("UVMap") if uv else None
    for j in range(nv):
        for i in range(nu if closed_u else nu):
            i2 = (i + 1) % cu if closed_u else i + 1
            f = bm.faces.new((rows[j][i], rows[j][i2], rows[j + 1][i2], rows[j + 1][i]))
            if uvl:
                for l, (a, b) in zip(f.loops, ((i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1))):
                    l[uvl].uv = (a / nu, b / nv)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6)
    return mesh_from_bm(name, bm, material, smooth)

def build_head(M):
    cx, cy, cz = HEAD_C
    # casco: superelipsoide (mais "tela de TV" que esfera)
    shell = grid_mesh("head_shell", M["shell"],
                      lambda u, v: head_point(-math.pi / 2 + v * math.pi, u * 2 * math.pi) + Vector(HEAD_C),
                      80, 48, closed_u=True)

    # visor: janela em superelipse ACOMPANHANDO a curva do casco (rente, não saliente).
    # v5 (correção do Kim): visor MENOR, com mais casco claro em volta, formato de "feijão":
    # contorno orgânico e arredondado, topo levemente achatado com um leve afundado no meio,
    # base mais estreita e cheia. ~70% da largura e ~55% da altura do casco.
    VIS_W, VIS_H, VIS_UP = 0.80, 0.66, 0.04   # v7: contorna mais a cabeça (aparece de perfil)
    N_TOP, N_BOT = 2.0, 2.6
    def win(r, t):
        c, s_ = math.cos(t), math.sin(t)
        n = N_TOP if s_ >= 0 else N_BOT
        u = r * _sgnpow(c, 2 / n); v = r * _sgnpow(s_, 2 / n)
        if v < 0:
            v *= 1.0 - 0.22 * max(0.0, math.cos(u * math.pi / 2)) ** 2   # feijão: base curva levemente para o centro
            v *= 0.95
        else:
            u *= 1.0 - 0.08 * v                                            # topo convexo, um pouco mais estreito
        return u, v
    def visor_pt(r, t, lift):
        u, v = win(r, t)
        return head_point(VIS_UP + v * VIS_H, math.pi / 2 - u * VIS_W, 1.0 + lift) + Vector(HEAD_C)
    bm = bmesh.new()
    NR, NT = 14, 96
    uvl = bm.loops.layers.uv.new("UVMap")
    center = bm.verts.new(V(*visor_pt(0, 0, 0.05)))
    rings = []
    for k in range(1, NR + 1):
        r = k / NR
        lift = 0.008 + 0.042 * (1 - r ** 2.2)   # v7: visor abaulado para fora, encosta no casco na borda
        rings.append([bm.verts.new(V(*visor_pt(r, 2 * math.pi * i / NT, lift))) for i in range(NT)])
    def uvof(vert_r, t):
        u, v = win(vert_r, t)
        return (0.5 + u * 0.5, 0.5 + v * 0.5)
    for i in range(NT):
        t0, t1 = 2 * math.pi * i / NT, 2 * math.pi * (i + 1) / NT
        f = bm.faces.new((center, rings[0][i], rings[0][(i + 1) % NT]))
        for l, uvv in zip(f.loops, ((0.5, 0.5), uvof(1 / NR, t0), uvof(1 / NR, t1))): l[uvl].uv = uvv
        for k in range(NR - 1):
            f = bm.faces.new((rings[k][i], rings[k + 1][i], rings[k + 1][(i + 1) % NT], rings[k][(i + 1) % NT]))
            r0, r1 = (k + 1) / NR, (k + 2) / NR
            for l, uvv in zip(f.loops, (uvof(r0, t0), uvof(r1, t0), uvof(r1, t1), uvof(r0, t1))): l[uvl].uv = uvv
    visor = mesh_from_bm("visor", bm, M["visor"])
    # aro escuro em volta do visor
    rim_pts = [visor_pt(1.0, 2 * math.pi * i / 128, 0.006) for i in range(128)]
    rim = tube_through("visor_rim", M["rim"], rim_pts, 0.011, closed=True)
    parts = [shell, visor, rim]

    # fones: almofada + placa + disco com o F + aro claro, um pouco para trás
    for sx in (-1, 1):
        side = 'L' if sx > 0 else 'R'
        d = Vector((sx, -0.06, -0.19)).normalized()   # v8: centro da lateral
        rr = head_radius_dir(d)
        base = Vector(HEAD_C) + d * (rr - 0.01)
        # v8: fone como CASCA que acompanha a curva da cabeça (convexa), com prato preto e logo por cima
        up0 = Vector((0, 1, 0)); e_up = (up0 - d * up0.dot(d)).normalized()
        e_u = d.cross(e_up).normalized() * (1 if sx > 0 else -1)
        if e_u.dot(Vector((0, 0, -sx))) < 0: e_u = -e_u
        R_CUP, R_BLK = 0.48, 0.42          # raio angular (rad) da casca e do prato preto
        def cup_lift(r):
            return 0.062 * max(0.0, 1 - (r / R_CUP) ** 6) ** 0.5
        def on_head(a_, b_, extra):
            dd = (d + e_u * a_ + e_up * b_).normalized()
            r = math.atan(math.hypot(a_, b_))
            return Vector(HEAD_C) + dd * (head_radius_dir(dd) - 0.004 + cup_lift(r) + extra)
        def cap(name, mat, Rang, extra, NRr=12, NTt=64):
            bmc = bmesh.new()
            c0 = bmc.verts.new(V(*on_head(0, 0, extra)))
            rings_ = []
            for i in range(1, NRr + 1):
                tr = math.tan(Rang * i / NRr)
                rings_.append([bmc.verts.new(V(*on_head(tr * math.cos(2 * math.pi * k / NTt), tr * math.sin(2 * math.pi * k / NTt), extra))) for k in range(NTt)])
            for k in range(NTt):
                bmc.faces.new((c0, rings_[0][k], rings_[0][(k + 1) % NTt]))
            for i in range(NRr - 1):
                for k in range(NTt):
                    bmc.faces.new((rings_[i][k], rings_[i + 1][k], rings_[i + 1][(k + 1) % NTt], rings_[i][(k + 1) % NTt]))
            bmesh.ops.recalc_face_normals(bmc, faces=bmc.faces)
            return mesh_from_bm(name, bmc, mat)
        plate = cap(f"phone_cup.{side}", M["phones"], R_CUP, 0.0, NRr=16)
        inner = cap(f"phone_inner.{side}", M["phonesCore"], R_BLK, 0.004)
        rim = [on_head(math.tan(R_BLK) * math.cos(2 * math.pi * k / 96), math.tan(R_BLK) * math.sin(2 * math.pi * k / 96), 0.004) for k in range(96)]
        ring = tube_through(f"phone_ring.{side}", M["ring"], rim, 0.006, closed=True, segs=8)
        # logo maior, projetado na casca
        LS, NG = 0.47, 8          # tamanho em unidades tangentes (~0.175 de lado)
        bml = bmesh.new(); uvl = bml.loops.layers.uv.new("UVMap"); grid = {}
        for i in range(NG + 1):
            for j in range(NG + 1):
                grid[i, j] = bml.verts.new(V(*on_head((i / NG - 0.5) * LS, (j / NG - 0.5) * LS, 0.008)))
        for i in range(NG):
            for j in range(NG):
                f = bml.faces.new((grid[i, j], grid[i + 1, j], grid[i + 1, j + 1], grid[i, j + 1]))
                for l, (ii, jj) in zip(f.loops, ((i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1))):
                    l[uvl].uv = (ii / NG, jj / NG)
        bmesh.ops.recalc_face_normals(bml, faces=bml.faces)
        lg = mesh_from_bm(f"phone_logo.{side}", bml, M["logo"], smooth=False)
        parts += [plate, inner, ring, lg]

    # tiara: arco roxo por cima da cabeça, ligando os fones (atrás da aleta)
    band_pts = []
    for i in range(41):
        a = -1.32 + 2.64 * i / 40
        d = Vector((math.sin(a), math.cos(a), -0.32)).normalized()
        band_pts.append(Vector(HEAD_C) + d * (head_radius_dir(d) + 0.018))
    band = tube_through("headband", M["phones"], band_pts, 0.017, closed=False, flat=3.4, up_hint=Vector((0, 0, 1)), segs=12)
    parts.append(band)
    return parts

def tube_through(name, material, pts, radius, closed=False, flat=1.0, up_hint=None, segs=10):
    """Tubo por uma lista de pontos (three). flat > 1 achata a seção (vira fita)."""
    bm = bmesh.new()
    n = len(pts)
    rings = []
    for i, p in enumerate(pts):
        a = pts[(i - 1) % n] if (closed or i > 0) else pts[i]
        b = pts[(i + 1) % n] if (closed or i < n - 1) else pts[i]
        T = (b - a).normalized()
        up = up_hint or Vector((0, 1, 0))
        if abs(T.dot(up)) > 0.9: up = Vector((1, 0, 0))
        N = T.cross(up).normalized(); B = N.cross(T).normalized()
        ring = []
        for k in range(segs):
            w = 2 * math.pi * k / segs
            q = p + N * math.cos(w) * radius + B * math.sin(w) * radius * flat
            ring.append(bm.verts.new(V(*q)))
        rings.append(ring)
    m = n if closed else n - 1
    for i in range(m):
        r0, r1 = rings[i], rings[(i + 1) % n]
        for k in range(segs):
            bm.faces.new((r0[k], r0[(k + 1) % segs], r1[(k + 1) % segs], r1[k]))
    if not closed:
        for r in (rings[0], rings[-1]):
            bm.faces.new(r)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return mesh_from_bm(name, bm, material)

def build_fin(M):
    """Aleta v6 (Kim): raiz FINA saindo do topo, um pouco à direita do centro; engrossa ~2.5x,
    dobra por cima e cai para o lado (esquerda da tela) em forma de feijão: convexa em cima,
    curva para o centro embaixo. Ponta arredondada, nem fina nem tão larga quanto a barriga.
    Degradê: azul claro na raiz → violeta na ponta."""
    top = HEAD_C[1] + HEAD_B
    # v9: arco em meia-lua. Raiz bem à direita subindo quase na vertical, topo do arco à direita do centro,
    # ponta desce até perto do casco do lado esquerdo (cai para o lado).
    P0 = Vector((0.19, top - 0.06, -0.06))
    P1 = Vector((0.21, top + 0.17, -0.03))
    P2 = Vector((-0.17, top + 0.22, 0.03))
    P3 = Vector((-0.37, top + 0.0, 0.09))
    def bez(s):
        a = (1 - s) ** 3; b = 3 * (1 - s) ** 2 * s; c = 3 * (1 - s) * s ** 2; d = s ** 3
        return P0 * a + P1 * b + P2 * c + P3 * d
    NS, NC = 56, 28
    STOPS = [(0.0, "#74e2f6"), (0.3, "#a9b6f3"), (0.62, "#a08ae8"), (1.0, "#d978d8")]   # medido no frame: azul-claro → lavanda → violeta-rosado
    # a camada de cor por vértice do bmesh guarda sRGB: NÃO converter para linear (senão escurece duas vezes)
    STOPS = [(t, Vector([int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)])) for t, h in STOPS]
    TH_ROOT, TH_MAX, S_MAX, S_CAP = 0.034, 0.086, 0.55, 0.9
    bm = bmesh.new()
    col = bm.loops.layers.color.new("Col")
    rows = []
    for i in range(NS + 1):
        s_ = i / NS
        p = bez(s_)
        T = (bez(min(1, s_ + 0.01)) - bez(max(0, s_ - 0.01))).normalized()
        side = T.cross(Vector((0, 1, 0)))
        if side.length < 1e-4: side = Vector((1, 0, 0))
        side.normalize()
        up = side.cross(T).normalized()
        # espessura vista de frente: fina na raiz, cresce ~2.5x até a barriga, mantém e fecha em ponta redonda
        g = min(1.0, s_ / S_MAX)
        th = TH_ROOT + (TH_MAX - TH_ROOT) * (math.sin(g * math.pi / 2) ** 1.4)
        if s_ > S_MAX:
            th = TH_MAX - (TH_MAX - 0.07) * ((s_ - S_MAX) / (1 - S_MAX))   # ponta: ~0.05, menos que a barriga
        if s_ > S_CAP:                                                     # tampa arredondada
            th *= math.sqrt(max(0.0, 1 - ((s_ - S_CAP) / (1 - S_CAP)) ** 2))
        w = th * 1.35                                                      # profundidade (frente-trás)
        row = []
        for k in range(NC):
            a = 2 * math.pi * k / NC
            sa = math.sin(a)
            bulge = 1.12 if sa > 0 else 0.9                                # feijão: convexo em cima, contido embaixo
            q = p + side * math.cos(a) * w + up * sa * th * bulge
            row.append(bm.verts.new(V(*q)))
        rows.append(row)
    for i in range(NS):
        for k in range(NC):
            bm.faces.new((rows[i][k], rows[i][(k + 1) % NC], rows[i + 1][(k + 1) % NC], rows[i + 1][k]))
    bm.faces.new(rows[0])
    tipc = bm.verts.new(V(*bez(1.0)))
    for k in range(NC):
        bm.faces.new((rows[-1][k], rows[-1][(k + 1) % NC], tipc))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    vidx = {tipc: 1.0}
    for i, row in enumerate(rows):
        for v in row: vidx[v] = i / NS
    for face in bm.faces:
        for l in face.loops:
            s_ = vidx.get(l.vert, 0.5)
            for (t0, c0), (t1, c1) in zip(STOPS, STOPS[1:]):
                if s_ <= t1:
                    c = c0.lerp(c1, (s_ - t0) / (t1 - t0)); break
            l[col] = (*c, 1.0)
    fin = mesh_from_bm("fin", bm, M["fin"])
    return [fin]

# ---------------- tronco (v2): moletom em forma de pera, frente achatada, capuz no pescoço ----------------
BODY_Y0, BODY_Y1 = 0.40, 0.97   # barra → pescoço (three)
def _lerp_tab(tab, v):
    for (a, x0), (b, x1) in zip(tab, tab[1:]):
        if a <= v <= b:
            t = (v - a) / (b - a); t = t * t * (3 - 2 * t)
            return x0 + (x1 - x0) * t
    return tab[-1][1]
HALF_W = [(0.0, 0.31), (0.12, 0.325), (0.4, 0.315), (0.66, 0.29), (0.8, 0.26), (0.9, 0.21), (0.96, 0.15), (1.0, 0.1)]
HALF_D = [(0.0, 0.2), (0.15, 0.215), (0.45, 0.21), (0.7, 0.198), (0.85, 0.18), (0.95, 0.13), (1.0, 0.095)]
BODY_N = 2.5   # seção em superelipse (retângulo arredondado)

def body_point(u, v, out=0.0):
    """u: 0..1 em volta (0.25 = frente), v: 0..1 de baixo para cima."""
    a = u * 2 * math.pi
    w = _lerp_tab(HALF_W, v) + out; d = _lerp_tab(HALF_D, v) + out
    c, s_ = math.cos(a), math.sin(a)
    x = w * _sgnpow(c, 2 / BODY_N); z = d * _sgnpow(s_, 2 / BODY_N)
    # dobras suaves do tecido perto da barra e na cintura
    fold = 0.004 * math.sin(a * 9 + v * 3) * max(0, 0.35 - v) / 0.35
    y = BODY_Y0 + v * (BODY_Y1 - BODY_Y0)
    return Vector((x * (1 + fold), y, z * (1 + fold)))

def front_z(v, x=0.0):
    w = _lerp_tab(HALF_W, v); d = _lerp_tab(HALF_D, v)
    k = min(0.999, abs(x) / w)
    return d * (1 - k ** BODY_N) ** (1 / BODY_N)

def build_body(M):
    hoodie = grid_mesh("hoodie", M["hoodie"], lambda u, v: body_point(u, v), 80, 44, closed_u=True)
    # barra canelada (um pouco mais estreita, com nervuras)
    def hem_pt(u, v):
        p = body_point(u, 0.0, out=0.004)
        a = u * 2 * math.pi
        rib = 0.004 * (0.5 + 0.5 * math.cos(a * 60))
        k = 1 - 0.06 * math.sin(math.pi * v)
        return Vector((p.x * k * (1 + rib), BODY_Y0 - 0.012 + v * 0.055, p.z * k * (1 + rib)))
    hem = grid_mesh("hoodie_hem", M["hoodieDark"], hem_pt, 120, 4, closed_u=True)
    # bolso canguru: retalho rente à frente, trapézio com aberturas inclinadas
    def pocket_pt(u, v):
        top_w, bot_w = 0.15, 0.2
        hw = bot_w + (top_w - bot_w) * v
        x = (u * 2 - 1) * hw
        vv = 0.1 + v * 0.27
        z = front_z(vv, x) + 0.012 - 0.006 * (abs(u * 2 - 1) ** 6)
        return Vector((x, BODY_Y0 + vv * (BODY_Y1 - BODY_Y0), z))
    pocket = grid_mesh("hoodie_pocket", M["hoodie"], pocket_pt, 24, 8)
    seam_pts = [pocket_pt(u, 0) for u in (0, 0.25, 0.5, 0.75, 1)] + [pocket_pt(1, v) for v in (0.33, 0.66, 1)] + \
               [pocket_pt(u, 1) for u in (0.75, 0.5, 0.25, 0)] + [pocket_pt(0, v) for v in (0.66, 0.33)]
    seam = tube_through("pocket_seam", M["hoodieDark"], seam_pts, 0.006, closed=True, segs=6)
    # capuz: gola grossa em volta do pescoço, mais alta e volumosa atrás
    def hood_pt(u, v):
        a = u * 2 * math.pi
        back = max(0.0, -math.sin(a))          # 1 nas costas
        rx, rz = 0.155 + 0.02 * back, 0.135 + 0.03 * back
        tube = 0.045 + 0.04 * back
        cx, cz = math.cos(a) * rx, math.sin(a) * rz - 0.02 * back
        b = v * 2 * math.pi
        rr = tube * math.cos(b); hh = tube * math.sin(b) * (1.0 + 0.6 * back)
        return Vector((cx + math.cos(a) * rr, BODY_Y1 - 0.02 + 0.03 * back + hh, cz + math.sin(a) * rr))
    hood = grid_mesh("hood", M["hoodie"], hood_pt, 64, 16, closed_u=True)
    # logo no peito, rente ao tecido
    logo_v = 0.6
    logo = plane("chest_logo", M["logo"], 0.15, 0.15)
    place(logo, (0, BODY_Y0 + logo_v * (BODY_Y1 - BODY_Y0), front_z(logo_v) + 0.004), (math.pi / 2 - 0.12, 0, 0))
    parts = [hoodie, hem, pocket, seam, hood, logo]
    # cordões do capuz
    for sx in (-1, 1):
        side = 'L' if sx > 0 else 'R'
        top = Vector((sx * 0.055, BODY_Y1 - 0.04, front_z(0.9, 0.055) + 0.025))
        bot = Vector((sx * 0.06, BODY_Y1 - 0.17, front_z(0.72, 0.06) + 0.012))
        st = tube_through(f"string.{side}", M["string"], [top.lerp(bot, k / 6) for k in range(7)], 0.0075, segs=8)
        tip = cylinder(f"string_tip.{side}", M["tip"], 0.011, 0.011, 0.03, 10)
        place(tip, (bot.x, bot.y - 0.015, bot.z))
        parts += [st, tip]
    # mochila: colada às costas
    back_z = -front_z(0.55) - 0.1
    pack = rounded_box("backpack", M["hoodieDark"], (0.44, 0.2, 0.42), 0.085, 5)
    ppocket = rounded_box("backpack_pocket", M["hoodie"], (0.3, 0.06, 0.18), 0.04, 4)
    place(ppocket, (0, BODY_Y0 + 0.42 * (BODY_Y1 - BODY_Y0), -front_z(0.55) - 0.19))
    parts.append(ppocket)
    place(pack, (0, BODY_Y0 + 0.55 * (BODY_Y1 - BODY_Y0), back_z))
    strip = rounded_box("backpack_strip", M["glow"], (0.025, 0.03, 0.2), 0.01, 2)
    place(strip, (-0.215, BODY_Y0 + 0.5 * (BODY_Y1 - BODY_Y0), back_z + 0.02))
    plogo = plane("backpack_logo", M["logo"], 0.1, 0.1)
    place(plogo, (0, BODY_Y0 + 0.6 * (BODY_Y1 - BODY_Y0), back_z - 0.082), (math.pi / 2, 0, math.pi))
    parts += [pack, strip, plogo]
    # alças: passam pelo ombro e descem pela frente
    for sx in (-1, 1):
        side = 'L' if sx > 0 else 'R'
        pts = []
        for k in range(13):
            t = k / 12
            a = math.pi * 1.5 - t * math.pi          # das costas, por cima do ombro, até a frente
            v = 0.82 - 0.36 * max(0, t - 0.5) * 2 if t > 0.5 else 0.82 + 0.1 * math.sin(math.pi * t)
            w = _lerp_tab(HALF_W, min(1, v))
            x = sx * min(w - 0.03, 0.17)
            zf = front_z(min(1, v), x) + 0.014
            z = zf * math.sin(a) if t > 0.5 else -(front_z(min(1, v), x) + 0.014) * abs(math.sin(a))
            pts.append(Vector((x, BODY_Y0 + min(1.02, v) * (BODY_Y1 - BODY_Y0), z)))
        parts.append(tube_through(f"strap.{side}", M["phones"], pts, 0.008, flat=3.0, up_hint=Vector((1, 0, 0)), segs=8))
    return parts

# ---------------- braços (v3): ombro → cotovelo → punho, manga fofa, mão em luva ----------------
SHOULDER_Y = 0.86
UPPER_LEN, FORE_LEN = 0.17, 0.17
ARM_OUT = 0.26            # abertura do braço em repouso (rad)
ELBOW_REST = 0.14         # leve flexão do cotovelo em repouso (rad, para a frente)

def arm_geometry(sx):
    sh = Vector((sx * 0.27, SHOULDER_Y, 0.0))
    down = Vector((sx * math.sin(ARM_OUT), -math.cos(ARM_OUT), 0.0))
    elbow = sh + down * UPPER_LEN
    fore = Vector((down.x, down.y * math.cos(ELBOW_REST), math.sin(ELBOW_REST) * 1.0)).normalized()
    wrist = elbow + fore * FORE_LEN
    return sh, elbow, wrist, fore

def build_arm(M, side):
    sx = 1 if side == "L" else -1
    sh, elbow, wrist, fore = arm_geometry(sx)
    # manga de cima: fofa, mais larga no ombro
    def up_pt(u, v):
        a = u * 2 * math.pi
        p = sh.lerp(elbow, v)
        r = 0.082 - 0.008 * v + 0.006 * math.sin(math.pi * v)
        n1 = Vector((0, 0, 1)); d = (elbow - sh).normalized(); n2 = d.cross(n1).normalized()
        return p + n2 * math.cos(a) * r + n1 * math.sin(a) * r * 0.95
    upper = grid_mesh(f"sleeve_upper.{side}", M["hoodie"], up_pt, 24, 8, closed_u=True)
    # dobra do cotovelo (esfera de tecido)
    knot = uv_sphere(f"sleeve_elbow.{side}", M["hoodie"], 24, 12, lambda c: c * 0.074)
    knot.location = V(*elbow)
    def fo_pt(u, v):
        a = u * 2 * math.pi
        p = elbow.lerp(wrist, v)
        r = 0.074 - 0.008 * v + 0.004 * math.sin(math.pi * v * 2)
        d = (wrist - elbow).normalized(); n1 = Vector((0, 0, 1)) if abs(d.z) < 0.9 else Vector((1, 0, 0))
        n2 = d.cross(n1).normalized(); n1 = n2.cross(d).normalized()
        return p + n2 * math.cos(a) * r + n1 * math.sin(a) * r
    forearm = grid_mesh(f"sleeve_fore.{side}", M["hoodie"], fo_pt, 24, 8, closed_u=True)
    for o in (upper, forearm): add_mod(o, "SUBSURF", levels=1, render_levels=1)
    # punho canelado
    d = (wrist - elbow).normalized()
    def cuff_pt(u, v):
        a = u * 2 * math.pi
        n1 = Vector((0, 0, 1)) if abs(d.z) < 0.9 else Vector((1, 0, 0))
        n2 = d.cross(n1).normalized(); n1 = n2.cross(d).normalized()
        rib = 0.003 * (0.5 + 0.5 * math.cos(a * 18))
        r = 0.068 + rib - 0.004 * v
        return wrist - d * 0.02 + d * v * 0.045 + n2 * math.cos(a) * r + n1 * math.sin(a) * r
    cuff = grid_mesh(f"cuff.{side}", M["hoodieDark"], cuff_pt, 48, 3, closed_u=True)
    # mão em luva: palma, polegar e três dedinhos
    hc = wrist + d * 0.085
    palm = uv_sphere(f"hand.{side}", M["skin"], 32, 16, lambda c: Vector((c.x * 0.072, c.y * 0.06, c.z * 0.08)))
    palm.location = V(*hc)
    thumb = uv_sphere(f"thumb.{side}", M["skin"], 16, 8, lambda c: Vector((c.x * 0.026, c.y * 0.026, c.z * 0.04)))
    thumb.location = V(*(hc + Vector((-sx * 0.055, 0.02, 0.035))))
    thumb.rotation_euler = (0.3, sx * 0.5, 0)
    fingers = []
    for k, off in enumerate((-0.035, 0.0, 0.035)):
        f = uv_sphere(f"finger{k}.{side}", M["skin"], 12, 8, lambda c: Vector((c.x * 0.022, c.y * 0.022, c.z * 0.034)))
        f.location = V(*(hc + d * 0.06 + Vector((off * 0.6, 0, off))))
        fingers.append(f)
    return {"upper": [upper, knot], "fore": [forearm, cuff, palm, thumb] + fingers}

# ---------------- pernas e tênis (v3) ----------------
HIP_Y = 0.43
def build_leg(M, side):
    sx = 1 if side == "L" else -1
    x = sx * 0.15
    def leg_pt(u, v):
        a = u * 2 * math.pi
        y = HIP_Y + 0.02 - v * 0.3
        r = 0.086 - 0.01 * v
        return Vector((x + math.cos(a) * r, y, math.sin(a) * r * 0.95))
    leg = grid_mesh(f"leg.{side}", M["skin"], leg_pt, 24, 6, closed_u=True)
    add_mod(leg, "SUBSURF", levels=1, render_levels=1)
    zf = 0.035   # tênis avançado para a frente
    sole = rounded_box(f"sole.{side}", M["sole"], (0.205, 0.33, 0.065), 0.032, 4)
    place(sole, (x, 0.034, zf))
    glow = rounded_box(f"shoe_glow.{side}", M["glow"], (0.012, 0.15, 0.018), 0.006, 2)
    place(glow, (x + sx * 0.1, 0.04, zf - 0.03))
    upper = rounded_box(f"shoe_upper.{side}", M["upper"], (0.185, 0.28, 0.12), 0.05, 4)
    place(upper, (x, 0.115, zf - 0.005))
    toe = rounded_box(f"shoe_toe.{side}", M["sole"], (0.178, 0.11, 0.085), 0.04, 4)
    place(toe, (x, 0.1, zf + 0.105))
    strap = rounded_box(f"shoe_strap.{side}", M["sole"], (0.19, 0.075, 0.03), 0.013, 3)
    place(strap, (x, 0.165, zf + 0.035), (0.35, 0, 0))
    collar = cylinder(f"shoe_collar.{side}", M["upper"], 0.095, 0.1, 0.07, 28)
    add_mod(collar, "BEVEL", width=0.02, segments=3, limit_method='ANGLE')
    place(collar, (x, 0.2, zf - 0.06))
    rim = torus(f"shoe_rim.{side}", M["sole"], 0.092, 0.014, segs=32, rsegs=8)
    place(rim, (x, 0.235, zf - 0.06))
    return [leg, sole, glow, upper, toe, strap, collar, rim]

# ---------------- esqueleto ----------------
BONES = [
    # nome, cabeça (three), cauda (three), pai
    ("root", (0, 0, 0), (0, 0.15, 0), None),
    ("hips", (0, 0.43, 0), (0, 0.52, 0), "root"),
    ("chest", (0, 0.43, 0), (0, 1.05, 0), "hips"),
    ("neck", (0, 1.05, 0), (0, 1.1, 0), "chest"),
    ("head", (0, 1.1, 0), (0, 1.7, 0), "neck"),
    ("fin", (0.07, 1.705, -0.09), (-0.1, 1.9, 0.06), "head"),
    ("upperArm.L", (0.27, 0.86, 0), (0.314, 0.696, 0), "chest"),
    ("forearm.L", (0.314, 0.696, 0), (0.358, 0.534, 0.024), "upperArm.L"),
    ("upperArm.R", (-0.27, 0.86, 0), (-0.314, 0.696, 0), "chest"),
    ("forearm.R", (-0.314, 0.696, 0), (-0.358, 0.534, 0.024), "upperArm.R"),
    ("thigh.L", (0.15, 0.43, 0), (0.15, 0.0, 0), "hips"),
    ("thigh.R", (-0.15, 0.43, 0), (-0.15, 0.0, 0), "hips"),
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
    for side, arm in (("L", armL), ("R", armR)):
        for o in arm["upper"]: parent_to_bone(o, rig, f"upperArm.{side}")
        for o in arm["fore"]: parent_to_bone(o, rig, f"forearm.{side}")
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

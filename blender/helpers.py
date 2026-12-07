"""Gemeinsame Bausteine für die Geschlechtsorgan-Modelle (weiblich, später männlich).

Einheiten: 1 Blender-Einheit = 1 cm.  Achsen: +X = rechts (Patientin), +Y = vorn, +Z = oben.
three.js: (x, y, z)_three = (x, z, -y)_blender.

Kernstück ist `sweep`: eine Röhre entlang einer Catmull-Rom-Kurve mit elliptischem
Querschnitt, wahlweise mit Hohlraum (Wand + Innenraum) und wahlweise aufgeschnitten
(nur ein Winkelbereich). Beim Aufschneiden entstehen eigene Schnittflächen, die als
getrenntes Objekt mit hellerem Material exportiert werden – so sehen die Schnitte aus
wie in Schulbuch-Zeichnungen.
"""
import bpy, math
import numpy as np

TAU = 2 * math.pi


# --------------------------------------------------------------------------------------
# Farben, Materialien, Sammlungen, Objekte
# --------------------------------------------------------------------------------------
def srgb(h):
    h = h.lstrip("#")
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple((x / 12.92) if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c)


def lighten(h, k=0.25):
    h = h.lstrip("#")
    c = [int(h[i:i + 2], 16) for i in (0, 2, 4)]
    c = [round(x + (255 - x) * k) for x in c]
    return "#" + "".join(f"{x:02x}" for x in c)


MATS = {}


def make_mat(name, hexcol, rough=0.5, alpha=1.0, sss=0.0, coat=0.0):
    if name in MATS:
        return MATS[name]
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes.get("Principled BSDF")
    col = srgb(hexcol)
    b.inputs["Base Color"].default_value = (*col, 1)
    b.inputs["Roughness"].default_value = rough
    if sss:
        b.inputs["Subsurface Weight"].default_value = sss
        b.inputs["Subsurface Radius"].default_value = (1.0, 0.35, 0.25)
        b.inputs["Subsurface Scale"].default_value = 0.2
    if coat:
        b.inputs["Coat Weight"].default_value = coat
    if alpha < 1:
        b.inputs["Alpha"].default_value = alpha
        m.blend_method = "BLEND"
        m.shadow_method = "NONE"
    m.diffuse_color = (*col, alpha)
    MATS[name] = m
    return m


COLL = {}


def coll(name):
    if name not in COLL:
        c = bpy.data.collections.new(name)
        bpy.context.scene.collection.children.link(c)
        COLL[name] = c
    return COLL[name]


def make_object(name, V, F, mat, collection, origin=None, shape=None, shapes=None):
    """Mesh-Objekt aus Vertex-/Dreiecks-Arrays. origin: Objektursprung (Vertices relativ dazu).
    shape: zweite Vertexliste gleicher Länge → Shape Key „Dick“ (wird zum glTF-Morph-Target);
    shapes: Liste [(Name, Vertexliste), …] für mehrere Shape Keys."""
    V = np.asarray(V, dtype=np.float64)
    o_loc = np.zeros(3) if origin is None else np.asarray(origin, dtype=np.float64)
    me = bpy.data.meshes.new(name)
    me.from_pydata((V - o_loc).tolist(), [], np.asarray(F, dtype=np.int64).tolist())
    me.update(calc_edges=True)
    me.polygons.foreach_set("use_smooth", [True] * len(me.polygons))
    me.materials.append(mat)
    o = bpy.data.objects.new(name, me)
    o.location = tuple(o_loc)
    coll(collection).objects.link(o)
    keys = list(shapes or []) + ([("Dick", shape)] if shape is not None else [])
    if keys:
        o.shape_key_add(name="Basis", from_mix=False)
        for kname, coords in keys:
            k = o.shape_key_add(name=kname, from_mix=False)
            S = np.asarray(coords, dtype=np.float64) - o_loc
            k.data.foreach_set("co", S.ravel().tolist())
    return o


# --------------------------------------------------------------------------------------
# Kurven
# --------------------------------------------------------------------------------------
def catmull(points, samples):
    P = np.asarray(points, dtype=np.float64)
    P = np.vstack([2 * P[0] - P[1], P, 2 * P[-1] - P[-2]])
    out = []
    segs = len(points) - 1
    for i in range(samples):
        u = i / (samples - 1) * segs
        k = min(int(u), segs - 1)
        t = u - k
        p0, p1, p2, p3 = P[k], P[k + 1], P[k + 2], P[k + 3]
        out.append(0.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (-p0 + 3 * p1 - 3 * p2 + p3) * t ** 3))
    return np.array(out)


class Curve:
    """Catmull-Rom-Kurve, nach Bogenlänge parametrisiert (t = 0 … 1)."""

    def __init__(self, points, dense=800):
        self.D = catmull(points, dense)
        seg = np.linalg.norm(np.diff(self.D, axis=0), axis=1)
        s = np.concatenate([[0.0], np.cumsum(seg)])
        self.length = float(s[-1])
        self.s = s / s[-1]

    def at(self, t):
        t = np.atleast_1d(np.asarray(t, dtype=np.float64))
        return np.stack([np.interp(t, self.s, self.D[:, k]) for k in range(3)], axis=1)

    def tangent(self, t, h=1e-3):
        a, b = self.at(np.clip(t - h, 0, 1)), self.at(np.clip(t + h, 0, 1))
        d = b - a
        return d / np.linalg.norm(d, axis=1, keepdims=True)


def prof(r, t):
    """Radiusprofil: Zahl, Liste (gleichmäßig über t verteilt) oder Funktion f(t)."""
    if r is None:
        return None
    if callable(r):
        return np.array([float(r(x)) for x in t])
    if np.ndim(r) == 0:
        return np.full(len(t), float(r))
    r = np.asarray(r, dtype=np.float64)
    return np.interp(t, np.linspace(0, 1, len(r)), r)


def smooth01(x):
    x = min(1.0, max(0.0, x))
    return x * x * (3 - 2 * x)


def rounded(t, w0=0.0, w1=0.0):
    """Faktor 0…1 für runde Enden: Kreisbogen über die Länge w0 (Anfang) bzw. w1 (Ende)."""
    f = 1.0
    if w0 > 0 and t < w0:
        f *= math.sqrt(max(0.0, 1 - ((w0 - t) / w0) ** 2))
    if w1 > 0 and t > 1 - w1:
        f *= math.sqrt(max(0.0, 1 - ((t - (1 - w1)) / w1) ** 2))
    return f


def tspace(n, mode="cos", eps=0.0006):
    s = np.linspace(0, 1, n)
    if mode == "cos":
        t = (1 - np.cos(np.pi * s)) / 2
    elif mode == "cos0":  # dicht nur am Anfang
        t = 1 - np.cos(np.pi * s / 2)
    elif mode == "cos1":  # dicht nur am Ende
        t = np.sin(np.pi * s / 2)
    else:
        t = s
    return eps + (1 - 2 * eps) * t


# --------------------------------------------------------------------------------------
# Geometrie-Hilfen
# --------------------------------------------------------------------------------------
def merge(*parts):
    Vs, Fs, off = [], [], 0
    for p in parts:
        if p is None:
            continue
        V, F = p
        if len(F) == 0:
            continue
        Vs.append(np.asarray(V))
        Fs.append(np.asarray(F) + off)
        off += len(V)
    if not Vs:
        return np.zeros((0, 3)), np.zeros((0, 3), dtype=np.int64)
    return np.vstack(Vs), np.vstack(Fs)


def orient(V, F, ref_dirs):
    """Dreiecke so drehen, dass ihre Normale in Richtung ref_dirs (je Dreieck) zeigt."""
    F = np.asarray(F, dtype=np.int64).copy()
    if len(F) == 0:
        return F
    n = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]])
    flip = np.einsum("ij,ij->i", n, ref_dirs) < 0
    F[flip] = F[flip][:, [0, 2, 1]]
    return F


def grid_faces(n, m, wrap):
    F = []
    mj = m if wrap else m - 1
    for i in range(n - 1):
        for j in range(mj):
            a, b = i * m + j, i * m + (j + 1) % m
            c, d = a + m, b + m
            F += [(a, c, d), (a, d, b)]
    return np.array(F, dtype=np.int64)


def frames(C, T, ref):
    ref = np.asarray(ref, dtype=np.float64)
    refs = np.broadcast_to(ref, C.shape) if ref.ndim == 1 else ref
    L = np.zeros_like(C)
    prev = None
    for i in range(len(C)):
        r = refs[i] - np.dot(refs[i], T[i]) * T[i]
        nr = np.linalg.norm(r)
        if nr < 1e-4:
            r = prev if prev is not None else np.cross(T[i], [0, 0, 1])
            nr = np.linalg.norm(r)
        L[i] = r / nr
        prev = L[i]
    P = np.cross(T, L)
    return L, P


def keep_range(kd, L, P, full=None):
    """Winkelbereich der Hälfte, die in Richtung kd liegt (geschnitten wird längs der Mittellinie)."""
    k = math.atan2(float(np.dot(kd, P)), float(np.dot(kd, L)))
    a, b = k - math.pi / 2, k + math.pi / 2
    if full is None:
        return (a, b)
    fa, fb = full
    best = None
    for s in (-2, -1, 0, 1, 2):
        lo, hi = max(fa, a + s * TAU), min(fb, b + s * TAU)
        if hi - lo > 1e-3 and (best is None or hi - lo > best[1] - best[0]):
            best = (lo, hi)
    return best


def sweep(points, rl, rp=None, il=None, ip=None, ref=(1, 0, 0), n=64, ring=32, phi=None, keep=None,
          spacing="cos", t0=0.0, t1=1.0, wall_min=0.03, bend=None):
    """Röhre entlang `points`.
    rl / rp: Halbachsen des Außenquerschnitts (rl entlang der Bezugsrichtung ref, rp senkrecht dazu).
    il / ip: Halbachsen des Hohlraums (None = massiv).
    phi: Winkelbereich (a, b) für offene Formen (z. B. Vorhaut); keep: Richtungsvektor →
    nur die Hälfte in dieser Richtung behalten (Schnittmodell).
    t0/t1: Teilstück der Kurve (Bogenlänge), Radien-Funktionen bekommen das lokale t (0…1).
    Rückgabe: dict(surf=(V,F), cap=(V,F)|None, C, T, L, P, t)."""
    cv = points if isinstance(points, Curve) else Curve(points)
    tl = tspace(n, spacing) if isinstance(spacing, str) else np.asarray(spacing)
    tg = t0 + (t1 - t0) * tl
    C = cv.at(tg)
    T = cv.tangent(tg)
    L, P = frames(C, T, ref)
    RL = prof(rl, tl)
    RP = prof(rp if rp is not None else rl, tl)
    solid = il is None
    if not solid:
        IL = np.minimum(prof(il, tl), RL - wall_min)
        IP = np.minimum(prof(ip if ip is not None else il, tl), RP - wall_min)
        IL, IP = np.maximum(IL, 0.004), np.maximum(IP, 0.004)
    RL, RP = np.maximum(RL, 0.004), np.maximum(RP, 0.004)

    rng = phi
    if keep is not None:
        mid = len(C) // 2
        rng = keep_range(np.asarray(keep, dtype=np.float64), L[mid], P[mid], phi)
    full = rng is None
    if full:
        ang = np.linspace(0, TAU, ring, endpoint=False)
    else:
        a, b = rng
        ang = np.linspace(a, b, max(3, int(round(ring * (b - a) / TAU)) + 1))
    m = len(ang)
    ca, sa = np.cos(ang), np.sin(ang)

    BEND = prof(bend, tl) if bend is not None else None

    def ring_pts(A, B):
        R = (C[:, None, :] + A[:, None, None] * ca[None, :, None] * L[:, None, :]
             + B[:, None, None] * sa[None, :, None] * P[:, None, :])
        if BEND is not None:  # Querschnitt gewölbt (Ränder entlang P verschoben), z. B. Darmbeinschaufel
            R = R + (BEND[:, None, None] * (ca ** 2)[None, :, None]) * P[:, None, :]
        return R

    O = ring_pts(RL, RP)
    parts = []
    # Außenfläche
    Vo = O.reshape(-1, 3)
    Fo = grid_faces(len(C), m, full)
    cen = Vo[Fo].mean(axis=1)
    axis_pt = np.repeat(C, m, axis=0)[Fo[:, 0]]
    parts.append((Vo, orient(Vo, Fo, cen - axis_pt)))
    if not solid:
        I = ring_pts(IL, IP)
        Vi = I.reshape(-1, 3)
        Fi = grid_faces(len(C), m, full)
        cen = Vi[Fi].mean(axis=1)
        axis_pt = np.repeat(C, m, axis=0)[Fi[:, 0]]
        parts.append((Vi, orient(Vi, Fi, axis_pt - cen)))

    # Enden: Ring (hohl) bzw. Fächer (massiv)
    for idx, sgn in ((0, -1.0), (len(C) - 1, 1.0)):
        ro = O[idx]
        inner = C[idx][None, :].repeat(m, 0) if solid else I[idx]
        V = np.vstack([ro, inner])
        F = []
        mj = m if full else m - 1
        for j in range(mj):
            j2 = (j + 1) % m
            F += [(j, j2, m + j2), (j, m + j2, m + j)]
        F = np.array(F)
        parts.append((V, orient(V, F, np.tile(T[idx] * sgn, (len(F), 1)))))
    surf = merge(*parts)

    cap = None
    if not full:
        cparts = []
        for j, out_dir in ((0, None), (m - 1, None)):
            th = ang[j]
            tang = -math.sin(th) * L + math.cos(th) * P  # Richtung wachsender Winkel
            d = -tang if j == 0 else tang
            vo = O[:, j]
            vi = C if solid else I[:, j]
            V = np.vstack([vo, vi])
            nn = len(C)
            F = []
            for i in range(nn - 1):
                F += [(i, i + 1, nn + i + 1), (i, nn + i + 1, nn + i)]
            F = np.array(F)
            cparts.append((V, orient(V, F, d[np.array(F)[:, 0] % nn])))
        cap = merge(*cparts)
    return dict(surf=surf, cap=cap, C=C, T=T, L=L, P=P, t=tg, curve=cv)


def ellipsoid(center, axis, half, rl, rp, ref=(1, 0, 0), n=26, ring=30, keep=None):
    """Massives Ellipsoid als Sweep (damit es genauso aufgeschnitten werden kann)."""
    c = np.asarray(center, dtype=np.float64)
    a = np.asarray(axis, dtype=np.float64)
    a = a / np.linalg.norm(a)
    pts = [c - a * half, c - a * half / 3, c + a * half / 3, c + a * half]
    f = lambda t: math.sqrt(max(0.0, 1 - (2 * t - 1) ** 2))
    return sweep(pts, lambda t: rl * f(t), lambda t: rp * f(t), ref=ref, n=n, ring=ring, keep=keep, spacing="cos")


def to_three(p):
    return [round(float(p[0]), 4), round(float(p[2]), 4), round(float(-p[1]), 4)]

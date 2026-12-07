"""Gemeinsame Bausteine für die Build-Skripte (weiblich, männlich).

Aufruf in einem Build-Skript:
    import gemeinsam as G
    G.start("weiblich")            # Szene leeren, Pfade setzen
    from gemeinsam import *        # Hilfsfunktionen, Farben, Ablagen (ANCHORS, PATHS …)

Enthält: Farben/Materialien, Objekte aus Sweeps (emit) und aus Distanzfeldern (emit_field),
Schnittfelder, Enddarm, Becken und Körperumriss (je nach Geschlecht), Export und Render-Hilfen.
Einheiten: 1 Blender-Einheit = 1 cm.  Achsen: +X = rechts (Person), +Y = vorn, +Z = oben.
"""
import bpy, bmesh, math, json, os, sys, time
import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import helpers as H
from helpers import sweep, ellipsoid, Curve, rounded, merge, to_three, lighten
import sdf
from sdf import Tube, smin, smax, sminn, sd_ellipsoid, fbm, frame_from

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ARGS = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
DO_RENDER = "--no-render" not in ARGS
DO_CHECK = "--check" in ARGS
NUR_PRUEFEN = bool(os.environ.get("NUR_PRUEFEN"))     # nur Abstände prüfen, nichts vernetzen
CHECK_DIR = os.environ.get("CHECK_DIR", os.path.join(ROOT, "blender/check"))
ICON_DIR = os.path.join(ROOT, "web/icons")
NAME = "modell"
T0 = time.time()
scene = None
GLB_PATH = MORPH_PATH = META_PATH = BLEND_PATH = RENDER_PATH = None


def start(name, meta_name=None):
    """Szene leeren und Ausgabepfade für das Modell `name` setzen."""
    global NAME, T0, scene, GLB_PATH, MORPH_PATH, META_PATH, BLEND_PATH, RENDER_PATH
    NAME, T0 = name, time.time()
    GLB_PATH = os.path.join(ROOT, f"web/models/{name}.glb")
    MORPH_PATH = os.path.join(ROOT, f"web/models/{name}_morph.glb")
    META_PATH = os.path.join(ROOT, f"web/models/{meta_name or ('meta_' + name)}.json")
    BLEND_PATH = os.path.join(ROOT, f"blender/{name}.blend")
    RENDER_PATH = os.path.join(ROOT, "web/img/render.jpg" if name == "weiblich" else f"web/img/render_{name}.jpg")
    for p in (GLB_PATH, BLEND_PATH, RENDER_PATH, ICON_DIR + "/x"):
        os.makedirs(os.path.dirname(p), exist_ok=True)
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.unit_settings.system = "METRIC"
    scene.unit_settings.scale_length = 0.01


def log(*a):
    print(f"[{NAME} {time.time() - T0:6.1f}s]", *a, flush=True)


# --------------------------------------------------------------------------------------
# Lehrfarben (Natur-Farben setzt der Viewer). Entsprechende Organe haben ähnliche Farben.
# --------------------------------------------------------------------------------------
COLORS = {
    # weiblich
    "Eierstock": "#f3c46e", "Follikel": "#fff1c4", "Leitfollikel": "#ffe7a0", "Gelbkoerper": "#f2b42c",
    "Eileiter": "#f08a5d", "Band": "#e3cdb6",
    "Gebaermutter": "#e05a78", "Schleimhaut": "#b3203f", "Gebaermutterhals": "#f28ca3",
    "Scheide": "#f6b3c6", "Scheidenkranz": "#fff0f5",
    "Vorhof": "#f7c9d3", "KleineLippen": "#e889ad", "GrosseLippen": "#d6a58e",
    "Kitzlereichel": "#d46ad8", "Kitzlerschaft": "#b05fd1", "Kitzlervorhaut": "#eaa6cf",
    "Kitzlerschenkel": "#8e63da", "Schwellkoerper": "#7273e0",
    # männlich
    "Hoden": "#f3c46e", "Hodenkanaelchen": "#eeb457", "Nebenhoden": "#e8954f", "Samenleiter": "#f08a5d",
    "Blaeschendruese": "#8cc66a", "Prostata": "#4fb3a6", "CowperDruese": "#7fd3c3", "HarnSamenRoehre": "#e5b443",
    "Penis": "#dba596", "Eichel": "#d46ad8", "Vorhaut": "#eaa6cf",
    "Penisschwellkoerper": "#8e63da", "Harnroehrenschwellkoerper": "#7273e0", "Hodensack": "#d6a58e",
    # Umgebung
    "Blase": "#f2cf5b", "Harnroehre": "#e5b443", "Enddarm": "#a9744f", "Knochen": "#e8dfc8", "Koerper": "#f3e2d4",
}
ROUGH = {"Schleimhaut": 0.38, "Scheidenkranz": 0.4, "Knochen": 0.7}


def mat(name, cut=False):
    base = COLORS[name]
    if cut:
        return H.make_mat(name + "_Schnitt", lighten(base, 0.28), rough=0.6)
    return H.make_mat(name, base, rough=ROUGH.get(name, 0.5))


ANCHORS, PATHS, MARKS, STATS = {}, {}, {}, {}
MORPH = []          # Objekte für <name>_morph.glb
KF = np.array([0.0, -1.0, 0.0])   # Frontalschnitt: hintere Hälfte bleibt
KS = np.array([-1.0, 0.0, 0.0])   # Seitenschnitt: linke Hälfte bleibt
KEEP = {"G": None, "F": KF, "S": KS}
SIDES = ((-1, "L"), (1, "R"))
VAR_MID = {"G": None, "F": "F", "S": "S"}         # Mittellinie, in beiden Schnitten aufgeschnitten
VAR_MID_S = {"G": None, "S": "S"}                  # Mittellinie, nur seitlich geschnitten (im Frontalschnitt aus)


def var_side(tag, frontal=True):
    """Paarige Organe: links bleibt im Seitenschnitt ganz sichtbar, rechts verschwindet."""
    if tag == "L":
        return {"GS": None, "F": "F"} if frontal else {"GS": None}
    return {"G": None, "F": "F"} if frontal else {"G": None}


def emit(base, matname, collection, variants, build, origin=None, shape=None, anchor=None, shapes=None):
    """Objekte aus Sweeps. variants: {Ansichten-Kürzel: Schnittart} z. B. {"G": None, "F": "F", "S": "S"}.
    build(keep) → sweep-dict;  shape(keep) → sweep-dict eines zweiten Zustands (gleiche Topologie) →
    Shape Key „Dick“;  shapes: Liste mehrerer Zustände [(Name, build), …] → mehrere Shape Keys."""
    first = None
    for tag, cut in variants.items():
        keep = KEEP[cut] if cut else None
        r = build(keep)
        extra = [(n, b(keep)) for n, b in (shapes or ([("Dick", shape)] if shape else []))]
        o = H.make_object(f"{base}__{tag}", *r["surf"], mat(matname), collection, origin=origin,
                          shapes=[(n, rs["surf"][0]) for n, rs in extra])
        if extra:
            MORPH.append(o)
        if first is None:
            first = r
        if r["cap"] is not None and len(r["cap"][1]):
            c = H.make_object(f"{base}_Schnitt__{tag}", *r["cap"], mat(matname, cut=True), collection, origin=origin,
                              shapes=[(n, rs["cap"][0]) for n, rs in extra])
            if extra:
                MORPH.append(c)
    ANCHORS[base] = list(anchor) if anchor is not None else first["surf"][0].mean(axis=0).tolist()
    return first


# ======================================================================================
# Felder → Blender-Objekte
# ======================================================================================
LABEL_PART = {"Trichter": "Eileiter", "KleineLippe": "KleineLippen", "GrosseLippe": "GrosseLippen", "Darmbein": "Knochen",
              "Schambein": "Knochen", "Sitzbein": "Knochen", "Kreuzbein": "Knochen", "Steissbein": "Knochen"}


def label_mat(label):
    part = label.split("_")[1]
    return LABEL_PART.get(part, part)


def fill_mesh(me, V, F):
    me.vertices.add(len(V))
    me.vertices.foreach_set("co", np.asarray(V, dtype=np.float32).ravel())
    me.loops.add(len(F) * 3)
    me.loops.foreach_set("vertex_index", np.asarray(F, dtype=np.int32).ravel())
    me.polygons.add(len(F))
    me.polygons.foreach_set("loop_start", np.arange(0, 3 * len(F), 3, dtype=np.int32))
    try:
        me.polygons.foreach_set("loop_total", np.full(len(F), 3, dtype=np.int32))
    except Exception:
        pass
    me.update(calc_edges=True)


def read_mesh(me):
    V = np.zeros(len(me.vertices) * 3, dtype=np.float32)
    me.vertices.foreach_get("co", V)
    me.calc_loop_triangles()
    F = np.zeros(len(me.loop_triangles) * 3, dtype=np.int32)
    me.loop_triangles.foreach_get("vertices", F)
    return V.reshape(-1, 3).astype(np.float64), F.reshape(-1, 3).astype(np.int64)


def decimate(V, F, target, planes=()):
    me = bpy.data.meshes.new("tmp")
    fill_mesh(me, V, F)
    o = bpy.data.objects.new("tmp", me)
    scene.collection.objects.link(o)
    if target < len(F):
        m = o.modifiers.new("dec", "DECIMATE")
        m.ratio = target / len(F)
        m.use_collapse_triangulate = True
    dg = bpy.context.evaluated_depsgraph_get()
    ev = o.evaluated_get(dg)
    bm = bmesh.new()
    bm.from_mesh(ev.to_mesh())
    ev.to_mesh_clear()
    for co, no in planes:
        bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], dist=1e-5,
                               plane_co=tuple(co), plane_no=tuple(no))
    bmesh.ops.triangulate(bm, faces=bm.faces[:])
    me2 = bpy.data.meshes.new("tmp2")
    bm.to_mesh(me2)
    bm.free()
    V2, F2 = read_mesh(me2)
    bpy.data.objects.remove(o)
    bpy.data.meshes.remove(me)
    bpy.data.meshes.remove(me2)
    return V2, F2


def mesh_object(name, V, F, matname, collection, normals=None, cap=False):
    me = bpy.data.meshes.new(name)
    fill_mesh(me, V, F)
    me.polygons.foreach_set("use_smooth", np.full(len(F), not cap))
    if normals is not None and not cap:
        if hasattr(me, "use_auto_smooth"):
            me.use_auto_smooth = True
        loopn = np.asarray(normals)[np.asarray(F).ravel()]
        me.normals_split_custom_set(loopn.tolist())
    me.materials.append(mat(matname, cut=cap))
    o = bpy.data.objects.new(name, me)
    H.coll(collection).objects.link(o)
    return o


ANCHOR_SET = {}


def grad_normals(fn, V, eps=0.012):
    g = np.zeros_like(V)
    for k in range(3):
        d = np.zeros(3)
        d[k] = eps
        g[:, k] = fn(V + d) - fn(V - d)
    return g / (np.linalg.norm(g, axis=1, keepdims=True) + 1e-12)


def emit_field(collection, field, labeler, lo, hi, h, variants, target, planes=(), smooth=4):
    """Ein (verschmolzenes) Feld in allen Ansichten vernetzen und nach Organen aufteilen.
    variants: {Kürzel: Schnittfeld oder None};  labeler(Punkte) → Objektname je Punkt."""
    if NUR_PRUEFEN:
        return
    for tag, cut in variants.items():
        t0 = time.time()
        fn = field if cut is None else (lambda P, cut=cut: np.maximum(field(P), cut(P)))
        V, F = sdf.mesh_field(fn, lo, hi, h, smooth=smooth)
        n_fine = len(F)
        tgt = target if cut is None else int(target * 0.7)
        V, F = decimate(V, F, tgt, planes)
        cen = V[F].mean(axis=1)
        # Dreiecke, die die Netzreduktion umgeklappt hat, wieder nach außen drehen; entartete entfernen
        fnrm = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]])
        area = np.linalg.norm(fnrm, axis=1)
        keepf = area > 1e-7
        F, cen, fnrm = F[keepf], cen[keepf], fnrm[keepf]
        flip = np.einsum("ij,ij->i", fnrm, grad_normals(fn, cen)) < 0
        F[flip] = F[flip][:, [0, 2, 1]]
        labels = labeler(cen)
        capm = np.zeros(len(F), bool)
        if cut is not None:
            capm = (np.abs(cut(cen)) < 0.4 * h + 0.02) & (field(cen) < -0.02)
        # Normalen aus dem Feld (glatt, nahtlos zwischen Organen); wo sie stark von der Geometrie abweichen, Geometrie-Normale
        N = grad_normals(field, V)
        Ng = sdf.vertex_normals(V, F[~capm])
        bad = np.einsum("ij,ij->i", N, Ng) < 0.85
        N[bad] = Ng[bad]
        for lab in np.unique(labels):
            for is_cap in (False, True):
                sel = (labels == lab) & (capm == is_cap)
                if sel.sum() < 4:
                    continue
                Fs = F[sel]
                used = np.unique(Fs)
                remap = np.full(len(V), -1, np.int64)
                remap[used] = np.arange(len(used))
                name = f"{lab}{'_Schnitt' if is_cap else ''}__{tag}"
                mesh_object(name, V[used], remap[Fs], label_mat(lab), collection, normals=N[used], cap=is_cap)
                if not is_cap and lab not in ANCHORS:
                    ANCHORS[lab] = list(ANCHOR_SET.get(lab, V[used].mean(axis=0)))
        log(f"  {collection} {tag}: {n_fine} → {len(F)} Dreiecke ({flip.sum()} gedreht), {time.time() - t0:.1f}s")


def lin(xs, ys):
    xs, ys = np.asarray(xs, float), np.asarray(ys, float)
    return lambda t: np.interp(t, xs, ys)


def sstep(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def noise(P, amp=0.03, freq=0.9, amp2=0.01, freq2=3.5, seed=0.0):
    return amp * fbm(P, freq, 2, seed) + amp2 * fbm(P, freq2, 2, seed + 5)


def blend_cuts(P, items):
    """Gekrümmte Schnittfläche: Schnittfelder mehrerer Röhren, gewichtet nach Nähe zur jeweiligen Mittellinie."""
    num = np.zeros(len(P))
    den = np.zeros(len(P))
    for tube, kd in items:
        w = 1.0 / (tube.dist_axis(P) + 0.25) ** 4
        num += w * tube.side(P, kd)
        den += w
    return num / den


def cut_side(P):
    return P[:, 0]


def bounds(*tubes, pad=0.3):
    lo = np.min([t.lo + t.margin for t in tubes], axis=0) - pad
    hi = np.max([t.hi - t.margin for t in tubes], axis=0) + pad
    return lo, hi


def labels_argmin(parts_fn):
    def lab(P):
        p = parts_fn(P)
        keys = list(p.keys())
        return np.array(keys)[np.argmin(np.stack([p[k] for k in keys], 1), axis=1)]
    return lab


def surface_points(tube, k=24):
    ang = np.linspace(0, H.TAU, k, endpoint=False)
    return (tube.C[:, None, :] + tube.rl[:, None, None] * np.cos(ang)[None, :, None] * tube.L[:, None, :]
            + tube.rp[:, None, None] * np.sin(ang)[None, :, None] * tube.P[:, None, :]).reshape(-1, 3)


# ======================================================================================
# Enddarm (bei beiden gleich)
# ======================================================================================
RE = Curve([(0, -2.6, -11.45), (0, -2.9, -10.2), (0, -3.5, -8.9), (0, -4.6, -7.0), (0, -4.9, -4.3), (0, -4.7, -1.6),
            (0, -4.0, 1.0), (-1.3, -2.9, 2.6), (-2.7, -1.7, 3.4)])
_re_out = lambda t: float(np.interp(t, [0, 0.12, 0.3, 0.6, 1], [0.55, 0.75, 1.55, 1.5, 1.25]))
_re_in = lambda t: float(np.interp(t, [0, 0.1, 0.16, 0.3, 0.6, 1], [0.1, 0.12, 0.4, 1.2, 1.15, 0.95]))


def _re_shape(l, p, t):
    k = 1 + 0.07 * np.sin(t * RE.length / 2.2 * 2 * np.pi) * sstep(0.2, 0.3, t)
    return l / k, p / k


RE_out = Tube(RE, _re_out, ends=("flat", "flat"), shape=_re_shape)
RE_lum = Tube(RE, _re_in, ends=("open", "open"))


def rectum(P):
    return np.maximum(RE_out.d(P) + noise(P, 0.03, 0.8, 0.0, 1.0, seed=17), -RE_lum.d(P))


def build_rectum():
    ANCHOR_SET["U_Enddarm"] = RE.at(0.5)[0]
    log("Enddarm …")
    lo, hi = bounds(RE_out)
    emit_field("Umgebung", rectum, lambda P: np.full(len(P), "U_Enddarm"), lo, hi, 0.05, {"G": None, "S": cut_side},
               target=12000)


# ======================================================================================
# Becken (schematisch, aber aus verschmolzenen Formen). Männlich: schmaler, engerer Schambogen.
# ======================================================================================
class Becken:
    def __init__(self, maennlich=False):
        m = maennlich
        kx = 0.9 if m else 1.0          # Breite insgesamt
        ka = 0.82 if m else 1.0         # Schambogen / Sitzbeine
        ks = 0.9 if m else 1.0          # Kreuzbein
        self.SAC = Curve([(0, -5.0, 4.4), (0, -6.9, 1.8), (0, -7.8, -1.2), (0, -7.4, -4.0)])
        _, Ps = H.frames(self.SAC.at(0.4), self.SAC.tangent(0.4), (1, 0, 0))
        bs = 1.0 if Ps[0][1] > 0 else -1.0
        sac = Tube(self.SAC, lambda t: ks * float(np.interp(t, [0, 0.3, 0.7, 1], [5.0, 4.5, 3.0, 1.5])) * rounded(t, 0.06, 0.12) + 0.1,
                   lambda t: float(np.interp(t, [0, 1], [1.3, 0.7])) * rounded(t, 0.06, 0.12) + 0.1, ref=(1, 0, 0),
                   shape=lambda l, p, t: (l, p - bs * 1.1 * (1 - t) * (l / 4.5) ** 2))
        coc = Tube([(0, -7.4, -4.0), (0, -6.9, -5.6), (0, -6.0, -6.9)], lambda t: (1.2 - 0.8 * t) * rounded(t, 0.1, 0.25) + 0.08,
                   lambda t: 0.45 * rounded(t, 0.1, 0.25) + 0.08, ref=(1, 0, 0))
        self.PELV = {"U_Kreuzbein": [sac], "U_Steissbein": [coc]}
        for s, tag in SIDES:
            X = lambda x, k=kx: s * x * k
            A = lambda x, k=ka: s * x * k
            il_pts = [(X(7.7), 0.8, -2.6), (X(8.5), 0.0, 0.3), (X(9.5), -0.6, 3.2), (X(10.1), -0.8, 5.2 + (0.6 if m else 0))]
            ilc = Curve(il_pts)
            il_ref = (s * 0.52, 0.84, 0.12)
            _, Pi = H.frames(ilc.at(0.6), ilc.tangent(0.6), il_ref)
            b = 1.0 if np.dot(Pi[0], [-s, 0, 0]) > 0 else -1.0
            ilium = Tube(ilc, lambda t: float(np.interp(t, [0, 0.35, 0.66, 1], [1.5, 3.2, 5.4, 5.9])) * kx * rounded(t, 0, 0.14) + 0.12,
                         lambda t: (0.45 + 0.3 * t ** 3) * rounded(t, 0, 0.14) + 0.14, ref=il_ref,
                         shape=lambda l, p, t, b=b: (l, p - b * 1.5 * np.asarray(t) ** 1.2 * (l / 5.5) ** 2))
            acet = Tube([(X(8.4), 1.0, -4.5), (X(8.4), 1.0, -1.6)], lambda t: 1.55 * rounded(t, 0.5, 0.5) + 0.05)
            pub = Tube([(s * 1.25, 5.55, -3.3), (s * 1.2, 5.45, -5.0), (s * 1.05, 5.1, -6.9)],
                       lambda t: 0.9 * rounded(t, 0.25, 0.25) + 0.08, lambda t: 0.65 * rounded(t, 0.25, 0.25) + 0.08, ref=(1, 0, 0))
            sup = Tube([(s * 1.8, 5.2, -3.9), (X(3.8), 4.3, -3.0), (X(6.3), 2.6, -2.6), (X(7.9), 1.4, -2.8)], 0.7)
            inf = Tube([(s * 1.5, 5.0, -6.6), (A(3.2), 3.7, -7.5), (A(4.9), 1.6, -8.5), (A(5.7), -0.3, -9.1)], 0.55)
            isch = Tube([(A(5.7), -0.3, -9.1), (A(6.4), -0.5, -7.0), (X(7.5), 0.2, -4.6), (X(8.0), 0.8, -3.0)],
                        lambda t: float(np.interp(t, [0, 0.5, 1], [1.0, 0.85, 1.1])))
            tub = Tube([(A(5.8), -0.8, -9.9), (A(6.0), -0.4, -8.6)], lambda t: 0.95 * rounded(t, 0.5, 0.5) + 0.05)
            self.PELV[f"U_Darmbein_{tag}"] = [ilium, acet]
            self.PELV[f"U_Schambein_{tag}"] = [pub, sup, inf]
            self.PELV[f"U_Sitzbein_{tag}"] = [isch, tub]
        self.labels = labels_argmin(self.parts)

    def parts(self, P):
        return {k: sminn([t.d(P) for t in v], 0.5) for k, v in self.PELV.items()}

    def __call__(self, P):
        p = self.parts(P)
        hipL = sminn([p["U_Darmbein_L"], p["U_Schambein_L"], p["U_Sitzbein_L"]], 0.5)
        hipR = sminn([p["U_Darmbein_R"], p["U_Schambein_R"], p["U_Sitzbein_R"]], 0.5)
        d = smin(smin(hipL, hipR, 0.3), smin(p["U_Kreuzbein"], p["U_Steissbein"], 0.3), 0.4)
        return d + noise(P, 0.05, 0.6, 0.015, 2.5, seed=19)

    def emit(self):
        ANCHOR_SET["U_Kreuzbein"] = self.SAC.at(0.4)[0]
        log("Becken …")
        lo, hi = bounds(*[t for v in self.PELV.values() for t in v])
        emit_field("Becken", self, self.labels, lo, hi, 0.09, {"G": None, "S": cut_side}, target=30000)


# ======================================================================================
# Körperumriss (nur Unterleib, Bauchnabel bis Mitte Oberschenkel) – sehr leicht, zur Orientierung
# ======================================================================================
Z_TOP, Z_BOT = 11.0, -30.0                        # oben/unten offen (Viewer blendet die Ränder aus)


def _S(a, b, z):
    return H.smooth01((z - a) / (b - a))


class Koerper:
    """Rumpf als Stapel flacher, sich überlappender Ellipsoide (glattes Profil), dazu Gesäß, Unterbauch, Oberschenkel."""

    def __init__(self, maennlich=False):
        m = maennlich
        if m:   # weniger Taille, schmalere Hüfte, kleineres Gesäß, Oberschenkel etwas weiter auseinander (Hodensack)
            self.w = lambda z: 13.8 + 1.4 * _S(8.0, -3.5, z) - 3.6 * _S(-4.5, -9.5, z)
            self.d = lambda z: 9.9 + 0.5 * _S(8.0, -3.5, z) - 2.4 * _S(-4.5, -9.5, z)
            self.ell = [((-5.6, -6.0, -6.4), (6.6, 5.8, 6.6)), ((5.6, -6.0, -6.4), (6.6, 5.8, 6.6))]
            tx, tr = 9.8, 8.0
        else:
            self.w = lambda z: 13.3 + 3.0 * _S(8.0, -3.5, z) - 4.6 * _S(-4.5, -9.5, z)
            self.d = lambda z: 9.7 + 1.1 * _S(8.0, -3.5, z) - 2.6 * _S(-4.5, -9.5, z)
            self.ell = [((-6.2, -6.4, -6.6), (7.6, 6.4, 7.2)), ((6.2, -6.4, -6.6), (7.6, 6.4, 7.2)),
                        ((0, 4.6, -5.6), (8.5, 4.6, 4.6))]          # Gesäß links/rechts, Unterbauch / Venushügel
            tx, tr = 9.0, 8.4
        c = lambda z: 0.4 - 1.9 * _S(10.0, -5.0, z)
        self.slices = [((0.0, c(z), z), (self.w(z), self.d(z), 2.6)) for z in np.linspace(15.0, -8.8, 34)]
        self.thighs = [Tube([(s * (tx - 1.0), -1.0, -2.0), (s * tx, -0.2, -16.0), (s * (tx + 0.6), 0.8, -36.0)],
                            lambda t, tr=tr: tr - 2.4 * t, lambda t: 8.0 - 1.9 * t, ref=(1, 0, 0), ends=("round", "flat"),
                            step=0.1, margin=6.0) for s in (-1, 1)]

    def __call__(self, P):
        d = sminn([sd_ellipsoid(P, c, r) for c, r in self.slices], 2.5)
        d = sminn([d] + [sd_ellipsoid(P, c, r) for c, r in self.ell], 4.0)
        d = smin(d, smin(self.thighs[0].d(P), self.thighs[1].d(P), 0.6), 4.0)
        return d + noise(P, 0.06, 0.15, 0.0, 1.0, seed=23)

    def emit(self, checks=()):
        if NUR_PRUEFEN:
            return
        log("Körperumriss …")
        t0 = time.time()
        Vb, Fb = sdf.mesh_field(self, (-19, -15, -31.5), (19, 13, 12.5), 0.2, smooth=6)
        Vb, Fb = decimate(Vb, Fb, 60000, planes=[((0, 0, 0), (1, 0, 0)), ((0, 0, Z_TOP), (0, 0, 1)), ((0, 0, Z_BOT), (0, 0, 1))])
        cen = Vb[Fb].mean(axis=1)
        keep_z = (cen[:, 2] < Z_TOP) & (cen[:, 2] > Z_BOT)
        fn_ = np.cross(Vb[Fb[:, 1]] - Vb[Fb[:, 0]], Vb[Fb[:, 2]] - Vb[Fb[:, 0]])
        flip = np.einsum("ij,ij->i", fn_, grad_normals(self, cen)) < 0
        Fb[flip] = Fb[flip][:, [0, 2, 1]]
        Nb = grad_normals(self, Vb)
        for tag, sel in (("G", keep_z), ("S", keep_z & (cen[:, 0] < 0))):
            Fs = Fb[sel]
            used = np.unique(Fs)
            remap = np.full(len(Vb), -1, np.int64)
            remap[used] = np.arange(len(used))
            mesh_object(f"U_Koerper__{tag}", Vb[used], remap[Fs], "Koerper", "Koerper", normals=Nb[used])
        log(f"  Körper: {len(Fb)} Dreiecke, {time.time() - t0:.1f}s")
        for name, f in checks:       # Abstand Körperhülle ↔ Organe (Hülle muss außen liegen)
            g = f(Vb[(Vb[:, 2] < Z_TOP) & (Vb[:, 2] > -13)])
            log(f"  Körperhülle ↔ {name}: min {g.min():.2f} cm")


# ======================================================================================
# Export
# ======================================================================================
def polyline_len(P):
    return np.concatenate([[0.0], np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))])


def select_only(objs):
    bpy.ops.object.select_all(action="DESELECT")
    for o in objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]


def export(axes_note="three.js: +x rechts (Person), +y oben, -z vorn"):
    tris = sum(len(o.data.polygons) for o in bpy.data.objects if o.type == "MESH")
    STATS.update(triangles=tris, objects=sum(1 for o in bpy.data.objects if o.type == "MESH"), blender=bpy.app.version_string)
    log(f"{STATS['objects']} Objekte, {tris} Dreiecke")
    for o in sorted([o for o in bpy.data.objects if o.type == "MESH"], key=lambda o: -len(o.data.polygons))[:12]:
        log(f"   {len(o.data.polygons):7d}  {o.name}")
    meta = {
        "units": "1 Einheit = 1 cm", "axes": axes_note,
        "paths": {k: [to_three(p) for p in v] for k, v in PATHS.items()},
        "marks": MARKS,
        "anchors": {k: to_three(v) for k, v in ANCHORS.items()},
        "stats": STATS,
    }
    with open(META_PATH, "w") as fh:
        json.dump(meta, fh, ensure_ascii=False, indent=1)
    morph_names = {o.name for o in MORPH}
    main_objs = [o for o in bpy.data.objects if o.type == "MESH" and o.name not in morph_names]
    common = dict(export_format="GLB", use_selection=True, export_yup=True, export_cameras=False, export_lights=False,
                  export_animations=False, export_extras=False, export_texcoords=False)
    select_only(main_objs)
    bpy.ops.export_scene.gltf(filepath=GLB_PATH, export_apply=True, **common)   # Blender aus Ubuntu: ohne Draco
    log(f"GLB geschrieben: {os.path.getsize(GLB_PATH) / 1e6:.2f} MB")
    if MORPH:
        select_only(MORPH)
        bpy.ops.export_scene.gltf(filepath=MORPH_PATH, export_apply=False, export_morph=True, export_morph_normal=True,
                                  export_draco_mesh_compression_enable=False, **common)
        log(f"Morph-GLB geschrieben: {os.path.getsize(MORPH_PATH) / 1e6:.2f} MB")


# ======================================================================================
# Rendering (Cycles, CPU)
# ======================================================================================
def setup_render(samples=64):
    from mathutils import Vector
    world = bpy.data.worlds.new("World")
    scene.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes["Background"]
    bg.inputs["Color"].default_value = (*H.srgb("#060c18"), 1)
    bg.inputs["Strength"].default_value = 1.0

    def light(name, loc, energy, color, size=12.0):
        ld = bpy.data.lights.new(name, "AREA")
        ld.energy = energy
        ld.color = H.srgb(color)
        ld.size = size
        lo = bpy.data.objects.new(name, ld)
        scene.collection.objects.link(lo)
        lo.location = loc
        d = np.array((0, 1, -4)) - np.array(loc)
        lo.rotation_euler = Vector(d).to_track_quat("-Z", "Y").to_euler()

    light("Key", (-26, 34, 18), 52000, "#fff0da", 16)
    light("Rim", (22, -24, 16), 30000, "#6fb6ff", 14)
    light("Fill", (12, 30, -20), 12000, "#f39a2e", 14)
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = samples
    scene.cycles.use_denoising = False   # Blender aus Ubuntu: ohne OpenImageDenoise
    scene.view_settings.view_transform = "AgX"
    scene.render.image_settings.file_format = "JPEG"
    scene.render.image_settings.quality = 88


def camera(loc, target, lens):
    from mathutils import Vector
    cd = bpy.data.cameras.new("Cam")
    cd.lens = lens
    cd.clip_end = 500
    co = bpy.data.objects.new("Cam", cd)
    scene.collection.objects.link(co)
    co.location = loc
    co.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
    scene.camera = co
    return co


def aim(cam, loc, target):
    from mathutils import Vector
    cam.location = loc
    cam.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()


def show_mode(mode, umgebung=True, becken=True, extra_hide=()):
    for o in bpy.data.objects:
        if o.type != "MESH":
            continue
        tags = o.name.split("__")[-1]
        vis = mode in tags
        if o.name.startswith("U_") and not umgebung:
            vis = False
        if o.users_collection[0].name == "Koerper":      # Umriss ist nur im Viewer (durchscheinend) sinnvoll
            vis = False
        if o.users_collection[0].name == "Becken" and not becken:
            vis = False
        if any(o.name.startswith(p) for p in extra_hide):
            vis = False
        o.hide_render = not vis


def save_blend():
    bpy.ops.wm.save_as_mainfile(filepath=BLEND_PATH, compress=True)
    log("fertig:", BLEND_PATH)

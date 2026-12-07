"""
Weibliche Geschlechtsorgane – prozeduraler Blender-Aufbau + Export für den Three.js-Viewer.

Die Organe entstehen wie beim Gehirnmodell aus Signed-Distance-Feldern (blender/sdf.py), die weich
ineinander übergehen; daraus wird ein Netz erzeugt (Surface Nets), geglättet, in Blender reduziert
(Decimate) und nach Organen aufgeteilt. Schnittmodelle = Feld ∩ Halbraum, die Schnittflächen
werden als eigene Objekte mit hellerem Material abgelegt.

Einheiten: 1 Blender-Einheit = 1 cm.  Achsen: +X = rechts (Patientin), +Y = vorn, +Z = oben.
glTF/Three.js: (x, y, z)_three = (x, z, -y)_blender.

Ausführen (Blender 4.0 oder neuer, headless):
    blender -b --factory-startup --python blender/build_weiblich.py -- [--no-render] [--check]

Schreibt:
    blender/weiblich.blend          – die Szene
    web/models/weiblich.glb         – Modell (ohne Draco: Ubuntu-Blender hat keine Draco-Bibliothek)
    web/models/weiblich_morph.glb   – Gebärmutterschleimhaut mit Morph-Target „Dick“ (ohne Draco)
    web/models/meta.json            – Wege (Eizelle, Spermien, Blut), Marken, Anker, Statistik
    web/img/render.jpg, web/icons/  – Vorschaubild und App-Icons (ohne --no-render)

Objektnamen:  <Präfix>_<Teil>[_L|_R][_Schnitt]__<Ansichten>
    Präfix W_ = weibliches Organ, U_ = Umgebung (Becken, Blase, Darm).
    Ansichten: G = ganz, F = Frontalschnitt (hintere Hälfte), S = Seitenschnitt (linke Hälfte).
    Der Viewer blendet je nach Schnitt-Modus nur die passenden Objekte ein.
"""
import bpy, math, os, sys
import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import gemeinsam as G

G.start("weiblich")
from gemeinsam import *          # noqa: F401,F403 – Bausteine, Farben, Ablagen (ANCHORS, PATHS …)


def zv(y):
    """Höhe des Scheidenvorhofs (Ebene der Vulva) in Abhängigkeit von y."""
    return -10.9 + 0.29 * y


# ======================================================================================
# Inneres Genital: Gebärmutter, Gebärmutterhals, Scheide, Eileiter mit Trichter und Fransen
# (ein gemeinsames, weich verschmolzenes Feld)
# ======================================================================================
E_OS = np.array([0.0, -1.6, -3.4])        # äußerer Muttermund
U_PTS = [E_OS, (0, -0.4, -2.75), (0, 0.9, -2.0), (0, 2.4, -0.9), (0, 3.7, 0.3), (0, 4.6, 1.2)]
U = Curve(U_PTS)
TI = float(U.s[np.argmin(np.linalg.norm(U.D - np.array([0, 0.9, -2.0]), axis=1))])  # Isthmus (innerer Muttermund)
log(f"Gebärmutter: Länge {U.length:.1f} cm, Isthmus bei t = {TI:.2f}")


def ipol(pairs):
    xs, ys = zip(*pairs)
    return lambda t: float(np.interp(t, xs, ys))


CANAL = 0.2
u_lat_b = ipol([(0, 1.25), (TI, 1.4), (0.6, 2.0), (0.8, 2.5), (1, 2.5)])
u_ap_b = ipol([(0, 1.15), (TI, 1.25), (0.6, 1.6), (0.8, 1.75), (1, 1.75)])
u_lat = lambda t: max(CANAL + 0.08 if t < 0.5 else 0.0, u_lat_b(t) * rounded(t, 0.07, 0.14))
u_ap = lambda t: max(CANAL + 0.06 if t < 0.5 else 0.0, u_ap_b(t) * rounded(t, 0.07, 0.14))
cav_lat = ipol([(0, 0.2), (TI * 0.5, 0.3), (TI, 0.17), (0.55, 0.7), (0.75, 1.35), (0.86, 1.7), (0.905, 1.25), (0.935, 0.0), (1, 0)])
cav_ap = ipol([(0, 0.16), (TI * 0.5, 0.2), (TI, 0.14), (0.5, 0.45), (0.8, 0.55), (0.9, 0.45), (0.935, 0.0), (1, 0)])


def local(f, a, b):
    return lambda t: f(a + (b - a) * t)


def u_shape(l, p, t):
    # Vorderseite (zur Blase hin) flacher als die Rückseite, Seitenkanten etwas abgerundet
    return l, np.where(p > 0, p * 1.2, p * 0.95)


U_out = Tube(U, u_lat, u_ap, ref=(1, 0, 0), shape=u_shape)
T0U = U.tangent(0.0)[0]
EXT = 0.7
CAV = Curve([E_OS - EXT * T0U] + U_PTS)
_cav_t = lambda tc: (tc * CAV.length - EXT) / U.length
U_cav = Tube(CAV, lambda tc: cav_lat(max(0.0, _cav_t(tc))), lambda tc: cav_ap(max(0.0, _cav_t(tc))), ref=(1, 0, 0))

INTRO = np.array([0.0, 1.1, -10.35])
VG = Curve([INTRO, (0, 0.3, -8.4), (0, -0.8, -6.0), (0, -1.7, -4.0), (0, -2.3, -2.7)])
v_lat = lambda t: float(np.interp(t, [0, 0.15, 0.6, 0.85, 1], [1.25, 1.3, 1.5, 1.95, 2.0])) * rounded(t, 0, 0.13)
v_ap = lambda t: float(np.interp(t, [0, 0.2, 0.6, 0.85, 1], [0.95, 0.82, 0.88, 1.8, 1.85])) * rounded(t, 0, 0.13)
VL_X, VL_Y = [0, 0.12, 0.6, 0.82, 0.95, 1], [0.85, 0.95, 1.15, 1.55, 1.45, 0.0]
vl_lat = lambda t: float(np.interp(t, VL_X, VL_Y))
vl_ap = lambda t: float(np.interp(t, [0, 0.12, 0.6, 0.8, 0.93, 1], [0.55, 0.22, 0.22, 1.35, 1.35, 0.0]))


def v_lumen_shape(l, p, t):
    """Scheide in Ruhe: H-förmiger Spalt mit Querfalten."""
    w = np.maximum(np.interp(t, VL_X, VL_Y), 0.05)
    flat = sstep(0.1, 0.25, t) * (1 - sstep(0.68, 0.8, t))
    k = sstep(0.45, 1.0, np.abs(l) / w)
    p = p / (1 + 1.1 * k * flat)
    rug = 1 + 0.05 * np.sin(t * VG.length / 0.32 * 2 * np.pi) * flat
    return l / rug, p / rug


V_out = Tube(VG, v_lat, v_ap, ref=(1, 0, 0), ends=("flat", "round"))
V_lum = Tube(VG, vl_lat, vl_ap, ref=(1, 0, 0), ends=("open", "round"), shape=v_lumen_shape)

CU86 = U.at(0.86)[0]
DF_RADIUS = 1.0
OVARY = {}
REF_T = U.tangent(0.8)[0]
_, _PU = H.frames(U.at(0.85), U.tangent(0.85), (1, 0, 0))
K_TUBE = -_PU[0]                     # Schnittrichtung der Eileiter = Schnittebene der Gebärmutter


def ovary_frame(s):
    c = np.array([s * 3.7, 0.5, -1.2])
    up = np.array([s * 4.35, 0.1, 0.45])
    lo = np.array([s * 3.05, 0.9, -2.85])
    T = (up - lo) / np.linalg.norm(up - lo)
    L, P = H.frames(c[None], T[None], (1, 0, 0))
    return c, T, L[0], P[0]


TUBES = {}
for s, tag in SIDES:
    c, T, L, P = ovary_frame(s)
    lat = L if np.dot(L, [s, 0, 0]) > 0 else -L
    o = dict(c=c, T=T, L=L, P=P, lat=lat)
    OVARY[tag] = o
    out = 0.5 * lat + T                      # Trichter liegt über dem Eierstock, nicht seitlich davon
    out /= np.linalg.norm(out)
    DF = c + 0.85 * T + 0.5 * lat
    mouth = DF + out * (DF_RADIUS + 0.85)
    fdir = -out
    fbase = mouth - 0.9 * fdir
    pre = fbase - 0.6 * fdir + np.array([0, 0, 0.2])
    sx = np.array([s, 1, 1])
    TC = Curve([CU86 + sx * (1.5, 0, 0), CU86 + sx * (2.7, -0.05, 0.1), CU86 + sx * (3.9, -0.3, 0.5),
                CU86 + sx * (5.0, -1.0, 1.0), CU86 + sx * (5.6, -2.0, 1.5), CU86 + sx * (5.9, -3.0, 1.5), pre, fbase])
    t_out = Tube(TC, lambda t: float(np.interp(t, [0, 0.1, 0.35, 0.5, 0.9, 1], [0.3, 0.3, 0.32, 0.45, 0.55, 0.57])),
                 ref=REF_T, ends=("round", "flat"))
    t_lum = Tube(TC, lambda t: float(np.interp(t, [0, 0.1, 0.35, 0.5, 1], [0.07, 0.075, 0.085, 0.26, 0.34])),
                 ref=REF_T, ends=("round", "open"))
    f_out = Tube([fbase, fbase + fdir * 0.45, mouth], lambda t: 0.57 + 0.48 * t ** 1.5, ref=REF_T, ends=("flat", "flat"))
    f_lum = Tube([fbase - fdir * 0.2, fbase + fdir * 0.45, mouth + fdir * 0.15],
                 lambda t: 0.34 + 0.6 * max(0.0, (t * 1.25 - 0.18)) ** 1.5, ref=REF_T, ends=("open", "open"))
    # Fransen: fingerförmig am Trichterrand, eine lange Franse reicht bis zum Eierstock
    e1 = np.cross(fdir, [0, 0, 1.0])
    e1 /= np.linalg.norm(e1)
    e2 = np.cross(fdir, e1)
    rng = np.random.default_rng(3 if tag == "L" else 5)
    frs = []
    for k in range(16):
        a = k / 16 * H.TAU + rng.uniform(-0.12, 0.12)
        rad = math.cos(a) * e1 + math.sin(a) * e2
        st = mouth + rad * 0.98 - fdir * 0.15
        ln = rng.uniform(0.4, 0.7)
        p1 = st + fdir * ln * 0.5 + rad * ln * 0.25
        p2 = st + fdir * ln * 0.95 + rad * ln * 0.12 + rng.normal(0, 0.05, 3)
        r0 = rng.uniform(0.12, 0.15)
        frs.append(Tube([st, p1, p2], lambda t, r0=r0: r0 * (1 - 0.4 * t) * rounded(t, 0, 0.35) + 0.015, step=0.02))
    tip = c + 1.55 * T + 0.35 * lat
    rr = (np.dot(tip - mouth, e1) * e1 + np.dot(tip - mouth, e2) * e2)
    st = mouth + rr / np.linalg.norm(rr) * 0.95
    frs.append(Tube([st, (st + tip) / 2 + fdir * 0.15, tip], lambda t: 0.16 * (1 - 0.3 * t) * rounded(t, 0, 0.2) + 0.02))
    TUBES[tag] = dict(out=t_out, lum=t_lum, fout=f_out, flum=f_lum, fr=frs, fbase=fbase, fdir=fdir, TC=TC)
    # Austrittspunkt aus der Gebärmutterwand (Farbgrenze Gebärmutter | Eileiter)
    tt = np.linspace(0, 0.3, 300)
    pts = TC.at(tt)
    ex = tt[np.argmax(np.abs(pts[:, 0]) > 2.5)]
    o.update(DF=DF, mouth=mouth, fbase=fbase, fdir=fdir, TC=TC, tube=dict(C=TC.at(np.linspace(0, 1, 90))),
             exit=(TC.at(ex)[0], TC.tangent(ex)[0]))


def fimbriae(P, tag):
    return sminn([f.d(P) for f in TUBES[tag]["fr"]], 0.04)


def tract_parts(P):
    du = U_out.d(P)
    dv = V_out.d(P)
    parts = {"U": du, "V": dv}
    for tag in ("L", "R"):
        tb = TUBES[tag]
        parts["T" + tag] = tb["out"].d(P)
        parts["F" + tag] = smin(tb["fout"].d(P), fimbriae(P, tag), 0.08)
    return parts


def tract(P):
    p = tract_parts(P)
    out = smin(p["U"], p["V"], 0.45)
    for tag in ("L", "R"):
        out = smin(out, p["T" + tag], 0.3)
        out = smin(out, p["F" + tag], 0.12)
    out = out + noise(P, 0.03, 0.9, 0.01, 3.5)
    lum_v = np.maximum(V_lum.d(P), -p["U"])          # Scheidenlumen ohne den Gebärmutterhals (Portio ragt frei hinein)
    lum = smin(U_cav.d(P), lum_v, 0.05)
    for tag in ("L", "R"):
        tb = TUBES[tag]
        lum = smin(lum, smin(tb["lum"].d(P), tb["flum"].d(P), 0.1), 0.06)
    return np.maximum(out, -lum)


ISTH = (U.at(TI)[0], U.tangent(TI)[0])


def tract_labels(P):
    p = tract_parts(P)
    keys = list(p.keys())
    idx = np.argmin(np.stack([p[k] for k in keys], 1), axis=1)
    lab = np.array(keys, dtype=object)[idx]
    for tag in ("L", "R"):
        co, no = OVARY[tag]["exit"]
        lateral = np.einsum("ij,j->i", P - co, no) > 0
        near = TUBES[tag]["out"].dist_axis(P) < 1.0
        lab[(lab == "U") & lateral & near] = "T" + tag
        lab[(lab == "T" + tag) & ~lateral] = "U"
        fb, fd = TUBES[tag]["fbase"], TUBES[tag]["fdir"]
        beyond = np.einsum("ij,j->i", P - fb, fd) > 0
        lab[(lab == "T" + tag) & beyond] = "F" + tag
        lab[(lab == "F" + tag) & ~beyond] = "T" + tag
    cerv = np.einsum("ij,j->i", P - ISTH[0], ISTH[1]) < 0
    names = np.empty(len(P), dtype=object)
    names[(lab == "U") & cerv] = "W_Gebaermutterhals"
    names[(lab == "U") & ~cerv] = "W_Gebaermutter"
    names[lab == "V"] = "W_Scheide"
    for tag in ("L", "R"):
        names[lab == "T" + tag] = f"W_Eileiter_{tag}"
        names[lab == "F" + tag] = f"W_Trichter_{tag}"
    return names.astype(str)


def tract_cut_F(P):
    return blend_cuts(P, [(U_out, KF), (V_out, KF), (TUBES["L"]["out"], K_TUBE), (TUBES["R"]["out"], K_TUBE)])


tract_planes = [ISTH] + [OVARY[t]["exit"] for t in ("L", "R")] + [(TUBES[t]["fbase"], TUBES[t]["fdir"]) for t in ("L", "R")]
lo, hi = bounds(U_out, V_out, *[TUBES[t]["out"] for t in ("L", "R")], *[f for t in ("L", "R") for f in TUBES[t]["fr"]])
ANCHOR_SET.update({
    "W_Gebaermutterhals": U.at(TI * 0.45)[0], "W_Gebaermutter": U.at(0.75)[0] + np.array([0, 0.6, 1.0]),
    "W_Scheide": VG.at(0.45)[0],
    **{f"W_Eileiter_{t}": TUBES[t]["TC"].at(0.55)[0] for t in ("L", "R")},
    **{f"W_Trichter_{t}": OVARY[t]["mouth"] for t in ("L", "R")},
})
log("Inneres Genital …")
emit_field("Genital", tract, tract_labels, lo, hi, 0.045, {"G": None, "F": tract_cut_F, "S": cut_side},
           target=60000, planes=tract_planes)

# Schleimhaut: kleidet die Gebärmutterhöhle aus; dünn (nach der Menstruation) ↔ dick (vor der Menstruation)
S0, S1 = TI - 0.01, 0.94


def endo(thick):
    dl, dp = (0.75, 0.5) if thick else (0.09, 0.08)   # dick ≈ 5–7 mm (real bis ≈ 10 mm), dünn ≈ 1 mm
    return lambda keep: sweep(U, local(lambda t: cav_lat(t) + 0.01, S0, S1), local(lambda t: cav_ap(t) + 0.01, S0, S1),
                              local(lambda t: max(0.02, cav_lat(t) - dl), S0, S1),
                              local(lambda t: max(0.025, cav_ap(t) - dp), S0, S1),
                              n=56, ring=40, keep=keep, t0=S0, t1=S1, spacing="lin", wall_min=0.01)


emit("W_Schleimhaut", "Schleimhaut", "Schleimhaut", VAR_MID, endo(False), shape=endo(True), anchor=U.at(0.7)[0])


def hymen(keep):
    """Scheidenkranz: dünner, elastischer Saum am Scheideneingang, halbmondförmig mit gewelltem Rand.
    Er verschließt die Scheide nicht (Öffnung in der Mitte)."""
    t = 0.035
    c = VG.at(t)[0]
    T = VG.tangent(t)[0]
    L, P = H.frames(c[None], T[None], (1, 0, 0))
    L, P = L[0], P[0]
    OL, OP = vl_lat(t) + 0.08, vl_ap(t) + 0.08
    if keep is None:
        ang = np.linspace(0, H.TAU, 120, endpoint=False)
        full = True
    else:
        a, b = H.keep_range(keep, L, P)
        ang = np.linspace(a, b, 61)
        full = False
    f = 0.6 + 0.12 * np.sin(ang) + 0.05 * np.sin(8 * ang) + 0.03 * np.sin(13 * ang + 1)
    nr = 6
    rad = np.linspace(1.0, 0.0, nr)              # außen → innen
    thick = 0.05 * (0.4 + 0.6 * rad)             # zum Rand hin dünner
    rings_top, rings_bot = [], []
    for k, r in enumerate(rad):
        fr = 1 - (1 - f) * (1 - r)
        pts = c + (OL * fr * np.cos(ang))[:, None] * L + (OP * fr * np.sin(ang))[:, None] * P
        rings_top.append(pts + T * thick[k])
        rings_bot.append(pts - T * thick[k])
    m = len(ang)
    V = np.vstack(rings_top + rings_bot[::-1])   # oben außen→innen, dann unten innen→außen
    nrr = 2 * nr
    Fl = []
    for k in range(nrr - 1):
        for j in range(m if full else m - 1):
            j2 = (j + 1) % m
            a0, a1, b0, b1 = k * m + j, k * m + j2, (k + 1) * m + j, (k + 1) * m + j2
            Fl += [(a0, b0, b1), (a0, b1, a1)]
    F = np.array(Fl)
    cen = V[F].mean(1)
    side_up = np.einsum("ij,j->i", cen - c, T) > 0
    ref = np.where(side_up[:, None], T[None, :], -T[None, :])
    F = H.orient(V, F, ref)
    cap = None
    if not full:
        cps = []
        for j, sgn in ((0, -1), (m - 1, 1)):
            th = ang[j]
            d = sgn * (-math.sin(th) * L + math.cos(th) * P)
            ring = np.array([V[k * m + j] for k in range(nrr)])
            Fc = np.array([(0, k, k + 1) for k in range(1, nrr - 1)])
            cps.append((ring, H.orient(ring, Fc, np.tile(d, (len(Fc), 1)))))
        cap = merge(*cps)
    return dict(surf=(V, F), cap=cap)


emit("W_Scheidenkranz", "Scheidenkranz", "Scheide", VAR_MID, hymen, anchor=VG.at(0.035)[0])

# ======================================================================================
# Eierstöcke (höckerige Oberfläche, Eierstockband), Follikel, Leitfollikel, Gelbkörper
# ======================================================================================
for s, tag in SIDES:
    o = OVARY[tag]
    c, T, L, P, lat = o["c"], o["T"], o["L"], o["P"], o["lat"]
    R = np.array([T, L, P])
    rng = np.random.default_rng(21 if tag == "L" else 22)
    bumps = []
    for _ in range(14):
        u, v = rng.uniform(-0.8, 0.8), rng.uniform(0, H.TAU)
        q = np.array([1.75 * u, 1.0 * math.sqrt(1 - u * u) * math.cos(v), 0.66 * math.sqrt(1 - u * u) * math.sin(v)])
        r = rng.uniform(0.15, 0.3)
        bumps.append((c + R.T @ q * 0.97 - (R.T @ q) / np.linalg.norm(q) * r * 0.55, r))
    lo_pole = c - 1.75 * T
    att = U.at(0.66)[0] + np.array([s * (u_lat(0.66) - 0.25), -0.5, 0])
    band = Tube([lo_pole + T * 0.25, (lo_pole + att) / 2 + np.array([0, 0, -0.25]), att],
                lambda t: 0.2 - 0.05 * math.sin(math.pi * t), ends=("round", "round"))

    def ov_parts(P_, c=c, R=R, bumps=bumps, band=band):
        d = sd_ellipsoid(P_, c, (1.75, 1.0, 0.66), R)
        for bc, r in bumps:
            d = smin(d, np.linalg.norm(P_ - bc, axis=1) - r, 0.12)
        d = d + noise(P_, 0.025, 1.6, 0.012, 5.0, seed=3)
        return d, band.d(P_)

    def ov_field(P_, f=ov_parts):
        a, b = f(P_)
        return smin(a, b, 0.18)

    def ov_labels(P_, f=ov_parts, tag=tag):
        a, b = f(P_)
        return np.where(a <= b, f"W_Eierstock_{tag}", f"W_Band_{tag}")

    w = KF - np.dot(KF, T) * T
    w /= np.linalg.norm(w)
    cutF = lambda P_, c=c, w=w: -np.einsum("ij,j->i", P_ - c, w)
    ext = np.vstack([c - 2.2, c + 2.2, band.lo + 0.5, band.hi - 0.5])
    ANCHOR_SET[f"W_Eierstock_{tag}"] = c + 0.3 * lat + np.array([0, -0.3, 0])
    emit_field("Eierstoecke", ov_field, ov_labels, ext.min(0) - 0.2, ext.max(0) + 0.2, 0.035,
               {"GS": None, "F": cutF} if tag == "L" else {"G": None, "F": cutF}, target=7000)

    # kleine Follikel (Eibläschen) liegen in der Schnittebene des Eierstocks
    spots = [(-1.15, 0.15, 0.16), (-0.7, -0.45, 0.13), (-0.25, 0.35, 0.28), (0.25, -0.4, 0.2), (0.6, 0.3, 0.14),
             (-0.35, -0.1, 0.12), (0.95, -0.15, 0.24), (1.25, 0.25, 0.12), (0.0, 0.0, 0.1)]
    if tag == "R":
        spots += [(0.8, 0.2, 0.34)]
    fol_parts = [(c + sa * T + la * L, r) for sa, la, r in spots if not (tag == "L" and sa > 0.55 and la > 0)]

    def follikel(keep, fp=fol_parts, T=T, L=L):
        parts, caps = [], []
        for fc, r in fp:
            e = ellipsoid(fc, T, r, r, r, ref=L, keep=keep, n=12, ring=16)
            parts.append(e["surf"])
            if e["cap"] is not None:
                caps.append(e["cap"])
        return dict(surf=merge(*parts), cap=merge(*caps) if caps else None)

    emit(f"W_Follikel_{tag}", "Follikel", "Eierstoecke", var_side(tag), follikel)

oL = OVARY["L"]
DF = oL["DF"]
emit("W_Leitfollikel", "Leitfollikel", "Eierstoecke", {"GS": None, "F": "F"},
     lambda keep: ellipsoid(DF, oL["T"], DF_RADIUS, DF_RADIUS, DF_RADIUS, ref=oL["L"], keep=keep, n=22, ring=28),
     origin=DF, anchor=DF)
emit("W_Gelbkoerper", "Gelbkoerper", "Eierstoecke", {"GS": None, "F": "F"},
     lambda keep: ellipsoid(DF, oL["T"], 0.85, 0.85, 0.8, ref=oL["L"], keep=keep, n=22, ring=28),
     origin=DF, anchor=DF)

# ======================================================================================
# Vulva: Scheidenvorhof, kleine und große Schamlippen, Kitzlervorhaut (ein Feld, Haut geht ineinander über)
# ======================================================================================
NF = np.array([0.0, -0.29, 1.0])
NF /= np.linalg.norm(NF)
YF = np.cross(NF, [1.0, 0, 0])
YF = -YF if YF[1] < 0 else YF
P0F = np.array([0.0, 0.0, zv(0.0)])
GL = np.array([0.0, 5.35, -9.05])
SH = Curve([GL, (0, 5.7, -8.4), (0, 6.05, -7.8), (0, 6.2, -7.35)])
GAX = SH.tangent(0.0)[0]


def plane_xy(P):
    q = P - P0F
    return q[:, 0], np.einsum("ij,j->i", q, YF), np.einsum("ij,j->i", q, NF)


def ell2(x, y, a, b):
    k0 = np.sqrt((x / a) ** 2 + (y / b) ** 2)
    k1 = np.sqrt((x / a ** 2) ** 2 + (y / b ** 2) ** 2) + 1e-9
    return k0 * (k0 - 1) / k1


def floor_field(P):
    x, y, z = plane_xy(P)
    slab = np.abs(z - 0.03) - 0.06
    d = np.maximum(slab, ell2(x, y - 2.5, 1.25, 2.65))
    d = np.maximum(d, -ell2(x, y - 1.15, 0.88, 0.62))      # Scheidenöffnung
    d = np.maximum(d, -(np.sqrt(x ** 2 + (y - 2.35) ** 2) - 0.19))   # Harnröhrenöffnung
    return d


def maj_shape(l, p, t):
    k = np.clip(p / 0.85, -1, 1)
    return l / (0.78 + 0.3 * k), p


def min_shape(l, p, t):
    wave = 1 + 0.12 * np.sin(t * 23.0) * (p < 0)
    return l, p / wave


LABIA = {}
for s, tag in SIDES:
    pts = [(s * 0.35, 5.25, -9.5), (s * 0.9, 4.6, zv(4.6) - 0.2), (s * 1.15, 3.4, zv(3.4) - 0.35),
           (s * 1.2, 2.0, zv(2.0) - 0.4), (s * 0.95, 0.7, zv(0.7) - 0.35), (s * 0.35, -0.1, zv(-0.1) - 0.2)]
    LABIA["k" + tag] = Tube(pts, lambda t: 0.14 * rounded(t, 0.1, 0.1) + 0.03, lambda t: 0.6 * rounded(t, 0.1, 0.1) + 0.05,
                            ref=(1, 0, 0), shape=min_shape)
    pts = [(s * 0.45, 6.5, -8.75), (s * 1.45, 5.4, zv(5.4) - 0.15), (s * 2.0, 3.5, zv(3.5) - 0.3),
           (s * 2.05, 1.5, zv(1.5) - 0.38), (s * 1.6, -0.1, zv(-0.1) - 0.35), (s * 0.8, -0.8, zv(-0.8) - 0.2)]
    LABIA["g" + tag] = Tube(pts, lambda t: 0.5 * rounded(t, 0.12, 0.12) * (0.75 + 0.25 * math.sin(math.pi * t)) + 0.05,
                            lambda t: 0.88 * rounded(t, 0.12, 0.12) * (0.7 + 0.3 * math.sin(math.pi * t)) + 0.05,
                            ref=(1, 0, 0), shape=maj_shape)
HOOD_R = frame_from(GAX, (1, 0, 0))
N_OPEN = np.array([0.0, -0.75, -0.66])


def hood_field(P):
    q = P - GL
    ho = sd_ellipsoid(P, GL + GAX * 0.3, (0.95, 0.64, 0.68), HOOD_R)
    d = np.maximum(ho, -(ho + 0.13))
    d = np.maximum(d, np.einsum("ij,j->i", q, N_OPEN) - 0.08)    # zum Vorhof hin offen
    d = np.maximum(d, -np.einsum("ij,j->i", q, GAX) - 0.2)       # Eichelspitze frei
    return d


def vulva_parts(P):
    return {"W_Vorhof": floor_field(P), "W_Kitzlervorhaut": hood_field(P),
            **{f"W_KleineLippe_{t}": LABIA["k" + t].d(P) for t in ("L", "R")},
            **{f"W_GrosseLippe_{t}": LABIA["g" + t].d(P) for t in ("L", "R")}}


def vulva(P):
    p = vulva_parts(P)
    inner = sminn([p["W_Vorhof"], p["W_KleineLippe_L"], p["W_KleineLippe_R"], p["W_Kitzlervorhaut"]], 0.12)
    outer = smin(p["W_GrosseLippe_L"], p["W_GrosseLippe_R"], 0.5)
    return smin(inner, outer, 0.08) + noise(P, 0.012, 2.0, 0.006, 6.0, seed=7)


def vulva_labels(P):
    p = vulva_parts(P)
    keys = list(p.keys())
    return np.array(keys)[np.argmin(np.stack([p[k] for k in keys], 1), axis=1)]


ANCHOR_SET.update({"W_Vorhof": (0.0, 3.4, zv(3.4) - 0.05), "W_Kitzlervorhaut": GL + GAX * 0.5 + np.array([0, 0.45, 0.1])})
log("Vulva …")
emit_field("Vulva", vulva, vulva_labels, (-3.0, -1.6, -12.4), (3.0, 7.2, -7.6), 0.035, {"G": None, "S": cut_side},
           target=30000)

# ======================================================================================
# Kitzler: Eichel, Schaft, Schenkel, Vorhofschwellkörper (ein verschmolzenes Organ)
# ======================================================================================
CLIT = {"W_Kitzlerschaft": Tube(SH, lambda t: (0.36 + 0.12 * t) * rounded(t, 0, 0.2) + 0.03)}
for s, tag in SIDES:
    pts = [(s * 0.15, 6.15, -7.4), (s * 1.2, 5.45, -7.7), (s * 2.3, 4.1, -8.2), (s * 3.3, 2.6, -8.75), (s * 4.0, 1.3, -9.15)]
    CLIT[f"W_Kitzlerschenkel_{tag}"] = Tube(pts, lambda t: (0.44 - 0.22 * t) * rounded(t, 0.04, 0.12) + 0.03)
    ANCHOR_SET[f"W_Kitzlerschenkel_{tag}"] = Curve(pts).at(0.55)[0]
    pts = [(s * 0.45, 4.75, zv(4.75) + 0.55), (s * 1.05, 3.6, zv(3.6) + 0.55), (s * 1.45, 2.1, zv(2.1) + 0.55),
           (s * 1.35, 0.55, zv(0.55) + 0.5)]
    CLIT[f"W_Schwellkoerper_{tag}"] = Tube(pts, lambda t: (0.3 + 0.2 * math.sin(math.pi * t ** 0.8)) * rounded(t, 0.15, 0.15) + 0.03,
                                          lambda t: (0.42 + 0.22 * math.sin(math.pi * t ** 0.8)) * rounded(t, 0.15, 0.15) + 0.03)
    ANCHOR_SET[f"W_Schwellkoerper_{tag}"] = Curve(pts).at(0.6)[0]
GL_R = frame_from(GAX, (1, 0, 0))


def clit_parts(P):
    p = {"W_Kitzlereichel": sd_ellipsoid(P, GL - GAX * 0.1, (0.42, 0.34, 0.38), GL_R)}
    p.update({k: t.d(P) for k, t in CLIT.items()})
    return p


def clitoris(P):
    p = clit_parts(P)
    d = smin(p["W_Kitzlereichel"], p["W_Kitzlerschaft"], 0.12)
    for tag in ("L", "R"):
        d = smin(d, p[f"W_Kitzlerschenkel_{tag}"], 0.3)
        d = smin(d, p[f"W_Schwellkoerper_{tag}"], 0.18)
    return d + noise(P, 0.015, 1.5, 0.006, 5.0, seed=11)


def clit_labels(P):
    p = clit_parts(P)
    keys = list(p.keys())
    return np.array(keys)[np.argmin(np.stack([p[k] for k in keys], 1), axis=1)]


ANCHOR_SET.update({"W_Kitzlereichel": GL - GAX * 0.45, "W_Kitzlerschaft": SH.at(0.55)[0]})
log("Kitzler …")
emit_field("Kitzler", clitoris, clit_labels, (-4.8, -0.6, -11.2), (4.8, 6.9, -6.6), 0.035, {"G": None, "S": cut_side},
           target=18000)

# ======================================================================================
# Umgebung: Harnblase mit Harnröhre, Enddarm, Becken
# ======================================================================================
NECK = np.array([0.0, 2.65, -6.85])
UR = Curve([NECK + np.array([0, 0.02, 0.6]), NECK, (0, 2.5, -8.3), (0, 2.35, -9.4), (0, 2.3, -10.13)])
UR_out = Tube(UR, lambda t: 0.36 - 0.06 * t, ends=("round", "flat"))
UR_lum = Tube(UR, 0.1, ends=("open", "open"))
BL_C = np.array([0.0, 2.8, -5.0])


def bladder_body(P):
    d = sd_ellipsoid(P, BL_C + np.array([0, 0.1, 0.15]), (2.6, 1.7, 1.45))
    d = smin(d, sd_ellipsoid(P, np.array([0, 2.35, -6.0]), (2.1, 1.35, 1.0)), 0.9)        # breiter Blasengrund
    d = smax(d, P[:, 2] - (-3.4), 0.8)                                                     # oben abgeflacht (Gebärmutter liegt auf)
    d = smin(d, sd_ellipsoid(P, NECK + np.array([0, 0.05, 0.35]), (0.75, 0.65, 0.8)), 0.7)  # Blasenhals
    return d + noise(P, 0.03, 0.9, 0.0, 1.0, seed=13)


def bladder(P):
    b = bladder_body(P)
    out = smin(b, UR_out.d(P), 0.6)
    lum = smin(b + 0.25, UR_lum.d(P), 0.1)
    return np.maximum(out, -lum)


URPLANE = (NECK + np.array([0, 0, -0.15]), np.array([0.0, 0.0, 1.0]))


def bladder_labels(P):
    below = np.einsum("ij,j->i", P - URPLANE[0], URPLANE[1]) < 0
    return np.where(below, "U_Harnroehre", "U_Blase")


ANCHOR_SET.update({"U_Blase": np.array([0, 2.8, -4.6]), "U_Harnroehre": UR.at(0.65)[0]})
log("Harnblase …")
emit_field("Umgebung", bladder, bladder_labels, (-3.2, 0.4, -10.4), (3.2, 5.2, -2.6), 0.05, {"G": None, "S": cut_side},
           target=12000, planes=[URPLANE])

build_rectum()

# Becken (schematisch, aber aus verschmolzenen Formen)
BECKEN = Becken(maennlich=False)
pelvis = BECKEN

# Abstand Eileiter/Trichter/Fransen ↔ Becken (Punkte auf den Oberflächen; darf nicht negativ werden)
for tag in ("L", "R"):
    tb = TUBES[tag]
    P_ = np.vstack([surface_points(t) for t in [tb["out"], tb["fout"], *tb["fr"]]])
    gap = pelvis(P_)
    i = np.argmin(gap)
    log(f"Abstand Eileiter {tag} ↔ Becken: min {gap[i]:.2f} cm bei {np.round(P_[i], 2)}")
if NUR_PRUEFEN:
    sys.exit(0)
BECKEN.emit()

# Körperumriss
Koerper(maennlich=False).emit(checks=[("Becken", pelvis), ("Vulva", vulva), ("Blase", bladder)])

# ======================================================================================
# Wege für den Viewer: Eizelle, Spermien, Menstruationsblut
# ======================================================================================
def polyline_len(P):
    return np.concatenate([[0.0], np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))])


oL = OVARY["L"]
tubeC = oL["tube"]["C"]                       # Eileiter-Mittellinie von der Gebärmutter zum Trichter
cav_center = U.at(0.72)[0]
TU = U.tangent(0.8)[0]
_, PU = H.frames(U.at(0.8), U.tangent(0.8), (1, 0, 0))
nidation = U.at(0.8)[0] + np.array([-1.2, 0, 0]) + PU[0] * 0.12   # in der Schleimhaut, knapp vor der Frontal-Schnittfläche
egg = [oL["DF"], oL["DF"] + (oL["mouth"] - oL["DF"]) * 0.45, oL["mouth"], oL["fbase"]]
egg += list(tubeC[::-1][1:])
egg += [U.at(0.8)[0] + np.array([-1.0, 0, 0]), cav_center, nidation]
egg = np.array(egg)
cum = polyline_len(egg)
n_tube = len(tubeC)
i_base = 3
i_corner = i_base + n_tube - 1
i_amp_end = i_base + int((n_tube - 1) * (1 - 0.4))   # Ende der Ampulle (Übergang zum engen Teil)
i_meet = i_base + int((n_tube - 1) * (1 - 0.68))      # Ort der Befruchtung (Ampulle)
MARKS["ei"] = {
    "follikelRand": float(np.interp(DF_RADIUS, cum, cum) / cum[-1]),
    "trichter": float(cum[2] / cum[-1]), "eileiter": float(cum[i_base] / cum[-1]),
    "befruchtung": float(cum[i_meet] / cum[-1]), "ampulleEnde": float(cum[i_amp_end] / cum[-1]),
    "gebaermutter": float(cum[i_corner] / cum[-1]), "hoehle": float(cum[-2] / cum[-1]), "einnistung": 1.0,
}
PATHS["ei"] = egg.tolist()

vag = VG.at(np.linspace(0, 0.8, 18))
canal = U.at(np.linspace(0.0, 0.72, 16))
sperm = list(vag) + [E_OS + np.array([0, -0.1, -0.15])] + list(canal) + [U.at(0.8)[0] + np.array([-1.0, 0, 0])]
sperm += list(tubeC[1:int(len(tubeC) * 0.68)])
PATHS["spermien"] = np.array(sperm).tolist()
blood = list(U.at(np.linspace(0.78, 0.0, 18))) + list(VG.at(np.linspace(0.78, 0.0, 16))) + [INTRO + np.array([0, 0.05, -0.9])]
PATHS["blut"] = np.array(blood).tolist()
ANCHORS["nidation"] = nidation.tolist()
ANCHORS["befruchtung"] = egg[i_meet].tolist()

# ======================================================================================
# Export
# ======================================================================================
export("three.js: +x rechts (Patientin), +y oben, -z vorn")

if DO_CHECK:
    setup_render(24)
    os.makedirs(CHECK_DIR, exist_ok=True)
    scene.render.resolution_x, scene.render.resolution_y = 1000, 800
    views = {
        "front": ((0, 48, -3), (0, 1, -3.5)), "left": ((-48, 2, -3), (0, 1, -3.5)), "right": ((48, 2, -3), (0, 1, -3.5)),
        "below": ((0, 14, -45), (0, 2, -8)), "top": ((0, 6, 46), (0, 1, -3)), "q34": ((-34, 32, 12), (0, 1, -3.5)),
    }
    cam = camera((0, 40, 0), (0, 0, 0), 50)
    from mathutils import Vector
    views["ovar"] = ((-30, 4, 4), (-5, 1, -0.5))
    views["frontb"] = ((0, 50, 4), (0, 0, -2))
    jobs = [("G", "q34", True, True), ("G", "front", False, False), ("G", "left", True, False), ("G", "below", True, False),
            ("F", "front", False, False), ("S", "right", True, True), ("G", "frontb", True, True), ("G", "ovar", False, False)]
    for mode, v, umg, bek in jobs:
        show_mode(mode, umg, bek)
        loc, tgt = views[v]
        cam.location = loc
        cam.rotation_euler = (Vector(tgt) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
        scene.render.filepath = os.path.join(CHECK_DIR, f"{mode}_{v}.jpg")
        bpy.ops.render.render(write_still=True)
        log("check", mode, v)

if DO_RENDER:
    setup_render(64)
    show_mode("G", umgebung=True, becken=False)
    from mathutils import Vector
    cam = camera((-36, 40, 8), (0, 1.2, -3.6), 50)
    scene.render.resolution_x, scene.render.resolution_y = 1600, 1000
    scene.render.filepath = RENDER_PATH
    bpy.ops.render.render(write_still=True)
    log("Vorschaubild gerendert")
    show_mode("F", umgebung=False, becken=False)
    cam.location = (0, 40, 0)
    cam.rotation_euler = (Vector((0, 1, -0.6)) - cam.location).to_track_quat("-Z", "Y").to_euler()
    cam.data.lens = 95
    scene.render.resolution_x = scene.render.resolution_y = 1024
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGB"
    scene.cycles.samples = 48
    icon_master = os.path.join(ICON_DIR, "icon-1024.png")
    scene.render.filepath = icon_master
    bpy.ops.render.render(write_still=True)
    for sz in (512, 192, 180):
        img = bpy.data.images.load(icon_master)
        img.scale(sz, sz)
        img.filepath_raw = os.path.join(ICON_DIR, f"icon-{sz}.png")
        img.file_format = "PNG"
        img.save()
        bpy.data.images.remove(img)
    log("Icons gerendert")

bpy.ops.wm.save_as_mainfile(filepath=BLEND_PATH, compress=True)
log("fertig:", BLEND_PATH)

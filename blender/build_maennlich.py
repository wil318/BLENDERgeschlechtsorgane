"""
Männliche Geschlechtsorgane – prozeduraler Blender-Aufbau + Export für den Three.js-Viewer.

Gleicher Maßstab, gleiche Achsen und gleiche Bausteine wie das weibliche Modell (blender/gemeinsam.py, sdf.py).
Organe als weich verschmolzene Distanzfelder; der Penis als Röhren in drei Stellungen (entspannt, halb, versteift),
die als Shape Keys „Halb“ und „Steif“ exportiert werden – der Viewer überblendet sie mit dem Erektions-Regler.

Ausführen:  blender -b --factory-startup --python blender/build_maennlich.py -- [--no-render] [--check]

Schreibt:  web/models/maennlich.glb, maennlich_morph.glb, meta_maennlich.json, blender/maennlich.blend
Objektnamen: M_ = männliches Organ, U_ = Umgebung;  __G / __F / __S = ganz / Frontalschnitt / Seitenschnitt.
"""
import bpy, math, os, sys
import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import gemeinsam as G

G.start("maennlich")
from gemeinsam import *          # noqa: F401,F403

XV = np.array([1.0, 0, 0])
YV = np.array([0, 1.0, 0])
ZV = np.array([0, 0, 1.0])


def norm(v):
    v = np.asarray(v, dtype=np.float64)
    return v / np.linalg.norm(v)


# ======================================================================================
# Harnblase, Prostata, Harn-Samen-Röhre (Becken-Teil), Cowper-Drüsen, Bläschendrüsen
# ======================================================================================
NECK = np.array([0.0, 2.95, -6.5])
APEX = np.array([0.0, 2.95, -9.3])            # Prostataspitze
PR_C = np.array([0.0, 2.85, -7.85])           # Prostata-Mitte
JUNC = np.array([0.0, 2.88, -8.0])            # Mündung der Spritzkanälchen in die Harn-Samen-Röhre
UR = Curve([NECK + np.array([0, 0, 0.6]), NECK, PR_C, APEX, (0, 3.05, -10.2), (0, 3.4, -10.75)])
UR_out = Tube(UR, lambda t: 0.36 - 0.06 * t, ends=("round", "flat"))
UR_lum = Tube(UR, 0.09, ends=("open", "open"))
BL_C = np.array([0.0, 3.0, -4.8])


def bladder_body(P):
    d = sd_ellipsoid(P, BL_C + np.array([0, 0.1, 0.15]), (2.6, 1.7, 1.45))
    d = smin(d, sd_ellipsoid(P, np.array([0, 2.55, -5.8]), (2.1, 1.35, 1.0)), 0.9)        # breiter Blasengrund
    d = smax(d, P[:, 2] - (-3.2), 0.8)
    d = smin(d, sd_ellipsoid(P, NECK + np.array([0, 0.0, 0.35]), (0.75, 0.65, 0.8)), 0.7)
    return d + noise(P, 0.03, 0.9, 0.0, 1.0, seed=13)


PR_R = frame_from(norm([0, 0.25, 1.0]), (1, 0, 0))


def prostata(P):
    d = sd_ellipsoid(P, PR_C, (1.55, 2.0, 1.35), PR_R)     # Achsen: hoch, quer, tief
    d = smax(d, -(P[:, 1] - 1.55), 0.4)                     # Rückseite abgeflacht (zum Enddarm)
    return d + noise(P, 0.03, 1.4, 0.01, 4.0, seed=31)


COWPER = [np.array([s * 0.75, 2.45, -10.0]) for s in (-1, 1)]
BLV = {}
for s, tag in SIDES:
    BLV[tag] = Tube([(s * 0.55, 1.65, -7.5), (s * 1.5, 0.75, -6.4), (s * 2.6, 0.45, -5.3), (s * 3.2, 0.6, -4.6)],
                    lambda t: 0.5 * rounded(t, 0.15, 0.2) + 0.12, lambda t: 0.36 * rounded(t, 0.15, 0.2) + 0.1, ref=(1, 0, 0))


def blaeschen(P, tag):
    return BLV[tag].d(P) + 0.09 * fbm(P, 2.6, 2, seed=37 + (tag == "R"))     # gelappt


def pelvic_parts(P):
    return {"U_Blase": bladder_body(P), "M_Prostata": prostata(P), "M_HarnSamenRoehre": UR_out.d(P),
            **{f"M_CowperDruese_{t}": np.linalg.norm(P - COWPER[i], axis=1) - 0.33 for i, t in enumerate(("L", "R"))},
            **{f"M_Blaeschendruese_{t}": blaeschen(P, t) for t in ("L", "R")}}


def pelvic(P):
    p = pelvic_parts(P)
    out = smin(p["U_Blase"], p["M_Prostata"], 0.35)
    out = smin(out, p["M_HarnSamenRoehre"], 0.25)
    for t in ("L", "R"):
        out = smin(out, p[f"M_CowperDruese_{t}"], 0.1)
        out = smin(out, p[f"M_Blaeschendruese_{t}"], 0.15)
    lum = smin(bladder_body(P) + 0.25, UR_lum.d(P), 0.1)
    return np.maximum(out, -lum)


pelvic_labels = labels_argmin(pelvic_parts)
PLANE_NECK = (NECK + np.array([0, 0, -0.25]), ZV)
ANCHOR_SET.update({"U_Blase": np.array([0, 3.0, -4.4]), "M_Prostata": PR_C + np.array([0, 0.9, 0]),
                   "M_HarnSamenRoehre": APEX + np.array([0, 0.1, -0.5])})
log("Blase, Prostata, Bläschendrüsen …")
emit_field("Beckenorgane", pelvic, pelvic_labels, (-3.8, -0.4, -10.9), (3.8, 5.0, -2.6), 0.04,
           {"G": None, "F": lambda P: P[:, 1] - 2.85, "S": cut_side}, target=26000, planes=[PLANE_NECK])

# ======================================================================================
# Hoden (mit Läppchen und Kanälchen), Nebenhoden, Hodensack
# ======================================================================================
TESTIS = {}
for s, tag in SIDES:
    c = np.array([s * 1.75, 4.6, -15.4]) if tag == "L" else np.array([s * 1.75, 4.8, -14.8])
    ax = norm([0, 0.25, 1.0])
    fwd = norm(YV - np.dot(YV, ax) * ax)
    lat = XV * s
    R = np.array([ax, XV, fwd])           # Halbachsen: lang (2,2), quer (1,45), tief (1,2)
    M = c + ax * 0.7 - fwd * 0.95         # Mittelfell: Ausgangspunkt der Scheidewände (oben hinten)
    epi_pts = [c + ax * 2.05 - fwd * 0.55 + lat * 0.45, c + ax * 1.0 - fwd * 1.2 + lat * 0.6,
               c - ax * 1.0 - fwd * 1.2 + lat * 0.55, c - ax * 1.95 - fwd * 0.85 + lat * 0.3]
    epi = Tube(epi_pts, lambda t: float(np.interp(t, [0, 0.2, 0.5, 0.85, 1], [0.62, 0.5, 0.34, 0.42, 0.36])) * rounded(t, 0.12, 0.1) + 0.05)
    TESTIS[tag] = dict(c=c, ax=ax, fwd=fwd, lat=lat, R=R, M=M, epi=epi, epi_pts=epi_pts, s=s)


def testis_parts(P, tag):
    T = TESTIS[tag]
    outer = sd_ellipsoid(P, T["c"], (2.2, 1.45, 1.2), T["R"])
    shell = np.maximum(outer, -(outer + 0.14))                       # weiße Hodenhülle
    # Scheidewände: Halbebenen, die vom Mittelfell aus fächerförmig nach vorn/unten laufen (Läppchen)
    q = P - T["M"]
    sept = np.full(len(P), 1e3)
    for phi in np.radians(np.arange(-20, 141, 16)):
        d = math.cos(phi) * (-T["ax"]) + math.sin(phi) * T["fwd"]
        n = np.cross(d, XV)
        sept = np.minimum(sept, np.maximum(np.abs(q @ n) - 0.045, -(q @ d) + 1.0))    # erst ab 1 cm vom Mittelfell (sonst zu schmale Läppchen)
    lob = np.maximum(outer + 0.14, -sept)
    lob = lob + 0.04 * fbm(P, 5.0, 2, seed=41)                       # gewundene Kanälchen (Oberflächenstruktur)
    epi = T["epi"].d(P) + 0.06 * fbm(P, 4.0, 2, seed=43)
    return {f"M_Hoden_{tag}": shell, f"M_Hodenkanaelchen_{tag}": lob, f"M_Nebenhoden_{tag}": epi}


def testis(P, tag):
    p = testis_parts(P, tag)
    k = list(p.values())
    return smin(np.minimum(k[0], k[1]), k[2], 0.15)


for s, tag in SIDES:
    T = TESTIS[tag]
    cutF = lambda P, c=T["c"]: P[:, 1] - c[1]       # vordere Hälfte weg (Blick von vorn)
    cutS = lambda P, c=T["c"]: P[:, 0] - c[0]       # Längsschnitt durch die Hodenmitte (Blick von rechts)
    ANCHOR_SET[f"M_Hoden_{tag}"] = T["c"] + T["fwd"] * 1.0
    ANCHOR_SET[f"M_Nebenhoden_{tag}"] = T["epi_pts"][0]
    ANCHOR_SET[f"M_Hodenkanaelchen_{tag}"] = T["c"] - T["ax"] * 0.4
    variants = {"G": None, "F": cutF, "S": cutS} if tag == "L" else {"G": None, "F": cutF}
    log(f"Hoden {tag} …")
    emit_field("Hoden", lambda P, tag=tag: testis(P, tag), labels_argmin(lambda P, tag=tag: testis_parts(P, tag)),
               T["c"] - 3.0, T["c"] + 3.0, 0.03, variants, target=16000)

# Hodensack: dünne Haut um beide Hoden, mit Scheidewand; oben offen (geht in die Haut des Damms über)
SC_TOP = -10.6


def scrotum_outer(P):
    d = smin(sd_ellipsoid(P, TESTIS["L"]["c"] + np.array([0, -0.15, 0]), (3.0, 2.2, 2.5), TESTIS["L"]["R"]),
             sd_ellipsoid(P, TESTIS["R"]["c"] + np.array([0, -0.15, 0]), (3.0, 2.2, 2.5), TESTIS["R"]["R"]), 1.2)
    d = smin(d, sd_ellipsoid(P, np.array([0, 4.6, -11.4]), (2.4, 2.0, 1.6)), 1.4)
    return d + noise(P, 0.05, 1.2, 0.02, 4.0, seed=47)


def scrotum(P, septum=True):
    o = scrotum_outer(P)
    d = np.maximum(o, -(o + 0.28))
    if septum:
        d = np.minimum(d, np.maximum(np.abs(P[:, 0]) - 0.1, o))
    return np.maximum(d, P[:, 2] - SC_TOP)


ANCHOR_SET["M_Hodensack"] = np.array([2.6, 5.6, -16.8])
log("Hodensack …")
emit_field("Hoden", scrotum, lambda P: np.full(len(P), "M_Hodensack"), (-4.6, 1.0, -19.6), (4.6, 8.2, -10.2), 0.04,
           {"G": None, "F": lambda P: P[:, 1] - 4.7}, target=14000, planes=[((0, 0, SC_TOP), ZV)])
emit_field("Hoden", lambda P: scrotum(P, septum=False), lambda P: np.full(len(P), "M_Hodensack"), (-4.6, 1.0, -19.6),
           (4.6, 8.2, -10.2), 0.04, {"S": cut_side}, target=14000, planes=[((0, 0, SC_TOP), ZV)])

# ======================================================================================
# Samenleiter: Nebenhoden → Leistenkanal → über die Blase → Ampulle → Spritzkanälchen in der Prostata
# ======================================================================================
VAS = {}
for s, tag in SIDES:
    T = TESTIS[tag]
    tail = T["epi_pts"][-1]
    pts = [tail, tail + T["ax"] * 0.9 - T["fwd"] * 0.35 - T["lat"] * 0.35, T["c"] + T["ax"] * 1.6 - T["fwd"] * 1.55 - T["lat"] * 0.25,
           (s * 1.75, 3.9, -12.2), (s * 2.0, 5.2, -9.8), (s * 2.35, 6.55, -7.0), (s * 2.8, 6.85, -4.0),     # Samenstrang, äußerer Leistenring
           (s * 3.8, 6.1, -2.3), (s * 4.6, 4.9, -1.2),                                                        # Leistenkanal, innerer Leistenring
           (s * 4.5, 3.6, -1.15), (s * 4.0, 2.0, -2.3), (s * 3.15, 0.65, -4.5),                               # über den Beckenrand, seitlich der Blase nach hinten
           (s * 1.45, 0.95, -5.9), (s * 0.85, 1.5, -7.0), (s * 0.35, 2.4, -7.75), JUNC]                        # Ampulle, Spritzkanälchen
    cv = Curve(pts)
    tA = float(cv.s[np.argmin(np.linalg.norm(cv.D - np.array([s * 1.2, 1.1, -6.3]), axis=1))])   # Ampulle
    tP = float(cv.s[np.argmin(np.linalg.norm(cv.D - np.array([s * 0.6, 2.0, -7.4]), axis=1))])   # Eintritt in die Prostata
    VAS[tag] = dict(cv=cv, tube=Tube(cv, lambda t, tA=tA, tP=tP: 0.2 + 0.17 * math.exp(-((t - tA) / 0.035) ** 2)
                                     - 0.1 * H.smooth01((t - tP) / 0.02), ends=("round", "round")), tA=tA)


def vas_parts(P):
    return {f"M_Samenleiter_{t}": VAS[t]["tube"].d(P) for t in ("L", "R")}


def vas(P):
    p = vas_parts(P)
    return np.minimum(p["M_Samenleiter_L"], p["M_Samenleiter_R"])


ANCHOR_SET.update({f"M_Samenleiter_{t}": VAS[t]["cv"].at(0.5)[0] for t in ("L", "R")})
lo, hi = bounds(*[VAS[t]["tube"] for t in ("L", "R")])
log("Samenleiter …")
emit_field("Samenwege", vas, labels_argmin(vas_parts), lo, hi, 0.03, {"G": None, "S": cut_side}, target=12000)

# ======================================================================================
# Penis-Wurzel (fest): Schwellkörper-Schenkel am Schambogen, Harnröhrenschwellkörper mit Zwiebel
# ======================================================================================
S_BACK = np.array([0.0, 6.4, -8.15])          # gemeinsamer Ansatz aller Stellungen (unter der Haut)
S0 = np.array([0.0, 7.25, -8.6])              # Aufhängung vor der Schambeinfuge
CRURA = {}
for s, tag in SIDES:
    CRURA[tag] = Tube([(s * 3.9, 0.9, -9.45), (s * 2.9, 2.6, -9.1), (s * 1.75, 4.3, -8.75), (s * 0.7, 5.7, -8.55), (s * 0.45, 6.6, -8.3)],
                      lambda t: (0.42 + 0.2 * t) * rounded(t, 0.12, 0) + 0.05, ends=("round", "flat"))
BULB = Tube([(0, 1.9, -10.75), (0, 3.2, -11.0), (0, 4.8, -10.85), (0, 6.0, -10.2), (0, 6.75, -9.4)],
            lambda t: (1.0 - 0.5 * t) * rounded(t, 0.25, 0) + 0.05, lambda t: (0.85 - 0.45 * t) * rounded(t, 0.25, 0) + 0.05,
            ref=(1, 0, 0), ends=("round", "flat"))
UR_PEN = Tube([(0, 3.4, -10.75), (0, 4.8, -10.9), (0, 6.0, -10.3), (0, 6.8, -9.4)], 0.07, ends=("open", "open"))


def root_parts(P):
    return {"M_Penisschwellkoerper_Wurzel_L": CRURA["L"].d(P), "M_Penisschwellkoerper_Wurzel_R": CRURA["R"].d(P),
            "M_Harnroehrenschwellkoerper_Wurzel": BULB.d(P)}


def root(P):
    p = root_parts(P)
    d = smin(smin(p["M_Penisschwellkoerper_Wurzel_L"], p["M_Penisschwellkoerper_Wurzel_R"], 0.3),
             p["M_Harnroehrenschwellkoerper_Wurzel"], 0.12)
    return np.maximum(d + noise(P, 0.02, 1.5, 0.0, 1.0, seed=53), -UR_PEN.d(P))


log("Penis-Wurzel …")
emit_field("Penis", root, labels_argmin(root_parts), (-4.6, 0.6, -12.0), (4.6, 7.2, -7.6), 0.035,
           {"G": None, "S": cut_side}, target=12000)

# ======================================================================================
# Penis (beweglich): drei Stellungen → Shape Keys. Gleiche Topologie in allen Stellungen.
# ======================================================================================
POSES = {
    "schlaff": dict(pts=[S_BACK, S0, (0, 8.35, -9.8), (0, 8.65, -12.0), (0, 8.5, -14.2), (0, 8.25, -16.7)], k=1.0),
    "halb": dict(pts=[S_BACK, S0, (0, 8.75, -9.25), (0, 10.6, -11.0), (0, 12.3, -12.7), (0, 13.95, -14.45)], k=1.17),
    "steif": dict(pts=[S_BACK, S0, (0, 8.65, -8.05), (0, 11.45, -6.95), (0, 14.25, -5.85), (0, 17.1, -4.75)], k=1.36),
}
for ps in POSES.values():
    ps["cv"] = Curve(ps["pts"])
T_GLANS = 0.83        # Eichelkranz (Übergang Schaft → Eichel)
NS = 48               # Stützpunkte der versetzten Mittellinien


def offset_curve(pose, a, b, t0=0.0, t1=1.0):
    """Mittellinie, seitlich (a, entlang x) und nach unten/hinten (b, Harnröhrenseite) versetzt."""
    cv = POSES[pose]["cv"]
    ts = np.linspace(t0, t1, NS)
    C, T = cv.at(ts), cv.tangent(ts)
    L, P = H.frames(C, T, (1, 0, 0))
    A = np.array([a(t) if callable(a) else a for t in ts])
    B = np.array([b(t) if callable(b) else b for t in ts])
    return C + A[:, None] * L + B[:, None] * P


def skin(pose):
    k = POSES[pose]["k"]
    r = lambda t: (1.22 * k) * (0.92 + 0.08 * H.smooth01(t / 0.3)) * rounded(t, 0.06, 0) + 0.05
    return lambda keep: sweep(POSES[pose]["cv"], r, lambda t: r(t) * 0.96, lambda t: r(t) - 0.12, lambda t: r(t) * 0.96 - 0.12,
                              n=70, ring=40, keep=keep, t0=0.0, t1=T_GLANS + 0.01, spacing="lin", wall_min=0.08)


def cavern(pose, s):
    k = POSES[pose]["k"]
    a = lambda t: s * (0.5 * k) * (1 - 0.35 * H.smooth01((t - 0.6) / 0.25))
    pts = offset_curve(pose, a, -0.05 * k, 0.0, T_GLANS + 0.02)
    r = lambda t: (0.5 * k) * rounded(t, 0.05, 0.12) + 0.04
    return lambda keep: sweep(pts, r, lambda t: r(t) * 0.95, n=60, ring=28, keep=keep, spacing="lin")


def spongy(pose):
    k = POSES[pose]["k"]
    pts = offset_curve(pose, 0.0, lambda t: 0.66 * k * (1 - 0.6 * H.smooth01((t - 0.7) / 0.15)), 0.0, T_GLANS + 0.04)
    r = lambda t: (0.36 * (0.85 + 0.15 * k)) * rounded(t, 0.04, 0) + 0.04
    return lambda keep: sweep(pts, r, lambda t: r(t) * 0.9, lambda t: 0.1 + 0.03 * k, lambda t: 0.025 + 0.02 * k,
                              n=60, ring=28, keep=keep, spacing="lin", wall_min=0.08)


def glans(pose):
    r = lambda t: glans_r(pose, (T_GLANS - 0.01) + t * (1 - (T_GLANS - 0.01)))     # Eichelkranz wulstig, vorn gerundet
    il = lambda t: 0.09 + 0.05 * H.smooth01((t - 0.85) / 0.15)
    pts = offset_curve(pose, 0.0, lambda t: 0.12 * (1 - t), T_GLANS - 0.01, 1.0)
    return lambda keep: sweep(pts, r, lambda t: r(t) * 0.94, il, lambda t: il(t) * 0.6, n=40, ring=40, keep=keep,
                              spacing="lin", wall_min=0.05)


FORESKIN = {"schlaff": (0.79, 1.0, 1.0), "halb": (0.71, 0.93, 0.6), "steif": (0.6, 0.8, 0.0)}   # Bereich, Bedeckung der Eichel


def glans_r(pose, tt):
    """Radius der Eichel an der Stelle tt der Mittellinie (None vor dem Eichelkranz)."""
    kk = 1 + (POSES[pose]["k"] - 1) * 0.6
    u = (tt - (T_GLANS - 0.01)) / (1 - (T_GLANS - 0.01))
    if u < 0:
        return None
    u = min(u, 1.0)
    return (1.12 * kk * (1 - 0.32 * u ** 1.6) + 0.12 * kk * math.exp(-((u - 0.06) / 0.07) ** 2)) * rounded(u, 0, 0.3) + 0.06


def foreskin(pose):
    """Vorhaut: entspannt liegt sie eng an der Eichel und lässt vorn eine kleine Öffnung,
    versteift ist sie hinter den Eichelkranz zurückgeschoben (Falte am Schaft)."""
    k = POSES[pose]["k"]
    a, b, cover = FORESKIN[pose]
    shaft_r = 1.22 * k + 0.05            # Außenradius der Schafthaut → Vorhaut setzt ohne Stufe an

    def r_in(t):
        tt = a + (b - a) * t
        g = glans_r(pose, tt)
        hug = shaft_r - 0.12 if g is None else max(g + 0.03, 0.22)        # liegt der Eichel eng an
        return cover * hug + (1 - cover) * (shaft_r - 0.12)

    r_out = lambda t: r_in(t) + 0.12 + 0.3 * (1 - cover) * math.sin(math.pi * t)
    return lambda keep: sweep(POSES[pose]["cv"], r_out, lambda t: r_out(t) * 0.97, r_in, lambda t: r_in(t) * 0.97,
                              n=44, ring=40, keep=keep, t0=a, t1=b, spacing="lin", wall_min=0.08)


def morph_emit(base, matname, builder, variants, anchor_t=0.5):
    shapes = [("Halb", builder("halb")), ("Steif", builder("steif"))]
    emit(base, matname, "Penis", variants, builder("schlaff"), shapes=shapes)
    for pose, key in (("schlaff", None), ("halb", "ankerHalb"), ("steif", "ankerSteif")):
        pos = POSES[pose]["cv"].at(anchor_t)[0]
        if key is None:
            ANCHORS[base] = pos.tolist()
        else:
            MARKS.setdefault(key, {})[base] = to_three(pos)


log("Penis (drei Stellungen) …")
if not NUR_PRUEFEN:
    morph_emit("M_Penis", "Penis", skin, VAR_MID, anchor_t=0.45)
    morph_emit("M_Eichel", "Eichel", glans, VAR_MID, anchor_t=0.93)
    morph_emit("M_Vorhaut", "Vorhaut", foreskin, VAR_MID, anchor_t=0.88)
    morph_emit("M_Harnroehrenschwellkoerper", "Harnroehrenschwellkoerper", spongy, {"GF": None, "S": "S"}, anchor_t=0.55)
    for s, tag in SIDES:
        morph_emit(f"M_Penisschwellkoerper_{tag}", "Penisschwellkoerper", lambda pose, s=s: cavern(pose, s), var_side(tag),
                   anchor_t=0.4)

# ======================================================================================
# Umgebung: Enddarm, Becken (männlich), Körperumriss (männlich); Abstandsprüfungen
# ======================================================================================
build_rectum()
BECKEN = Becken(maennlich=True)
for tag in ("L", "R"):
    P_ = surface_points(VAS[tag]["tube"])
    g = BECKEN(P_)
    i = np.argmin(g)
    log(f"Abstand Samenleiter {tag} ↔ Becken: min {g[i]:.2f} cm bei {np.round(P_[i], 2)}")
    g = bladder_body(P_)
    log(f"Abstand Samenleiter {tag} ↔ Blase: min {g.min():.2f} cm")
for tag in ("L", "R"):
    P_ = surface_points(TESTIS[tag]["epi"])
    log(f"Nebenhoden {tag} ↔ Hodensack (innen): min {(-(scrotum_outer(P_) + 0.28)).min():.2f} cm")
if NUR_PRUEFEN:
    sys.exit(0)
BECKEN.emit()
Koerper(maennlich=True).emit(checks=[("Becken", BECKEN), ("Blase", bladder_body)])

# ======================================================================================
# Wege für den Viewer: Spermien (Hoden → Nebenhoden → Samenleiter → Harn-Samen-Röhre → außen)
# ======================================================================================
TL = TESTIS["L"]
epi_cv = Curve(TL["epi_pts"])
vas_cv = VAS["L"]["cv"]
fixed = [TL["c"] - TL["ax"] * 0.3, TL["M"], TL["epi_pts"][0]] + list(epi_cv.at(np.linspace(0.1, 1, 10)))
n_epi = len(fixed)
fixed += list(vas_cv.at(np.linspace(0.02, 1, 70)))
n_vas = len(fixed)
fixed += [JUNC + np.array([0, 0, -0.3]), APEX, np.array([0, 3.05, -10.2]), np.array([0, 3.6, -10.8]),
          np.array([0, 4.8, -10.9]), np.array([0, 6.0, -10.3]), np.array([0, 6.8, -9.4])]
n_fix = len(fixed)
for pose, name in (("schlaff", "spermien"), ("steif", "spermien_steif")):
    pen = offset_curve(pose, 0.0, lambda t: 0.66 * POSES[pose]["k"] * (1 - 0.6 * H.smooth01((t - 0.7) / 0.15)), 0.08, 0.86)
    tip = POSES[pose]["cv"].at(1.0)[0]
    path = np.array(fixed + list(pen) + [tip, tip + POSES[pose]["cv"].tangent(1.0)[0] * 2.5])
    PATHS[name] = path.tolist()
    cum = polyline_len(path)
    MARKS[name] = {"nebenhoden": float(cum[2] / cum[-1]), "samenleiter": float(cum[n_epi] / cum[-1]),
                   "ampulle": float(cum[n_epi + int(70 * VAS["L"]["tA"])] / cum[-1]),
                   "harnroehre": float(cum[n_vas] / cum[-1]), "penis": float(cum[n_fix] / cum[-1]),
                   "spitze": float(cum[-2] / cum[-1])}

export("three.js: +x rechts (Person), +y oben, -z vorn")

if DO_CHECK:
    setup_render(24)
    os.makedirs(CHECK_DIR, exist_ok=True)
    scene.render.resolution_x, scene.render.resolution_y = 1000, 800
    cam = camera((0, 40, 0), (0, 0, 0), 50)
    views = {"front": ((0, 52, -8), (0, 3, -9)), "right": ((52, 3, -8), (0, 3, -8)), "q34": ((-38, 38, 6), (0, 3, -8)),
             "hoden": ((26, 6, -14), (-1.8, 4.6, -15))}
    jobs = [("G", "q34", True, False, ()), ("G", "front", False, False, ("U_",)), ("S", "right", True, True, ()),
            ("F", "front", False, False, ()), ("S", "hoden", False, False, ("M_Hodensack", "U_"))]
    for mode, v, umg, bek, hide in jobs:
        show_mode(mode, umg, bek, extra_hide=hide)
        aim(cam, *views[v])
        scene.render.filepath = os.path.join(CHECK_DIR, f"m_{mode}_{v}.jpg")
        bpy.ops.render.render(write_still=True)
        log("check", mode, v)
    # versteifte Stellung (Shape Key „Steif“) zur Kontrolle
    for o in bpy.data.objects:
        if o.type == "MESH" and o.data.shape_keys:
            o.data.shape_keys.key_blocks["Steif"].value = 1.0
    show_mode("S", True, True)
    aim(cam, *views["right"])
    scene.render.filepath = os.path.join(CHECK_DIR, "m_S_right_steif.jpg")
    bpy.ops.render.render(write_still=True)
    for o in bpy.data.objects:
        if o.type == "MESH" and o.data.shape_keys:
            o.data.shape_keys.key_blocks["Steif"].value = 0.0

if DO_RENDER:
    setup_render(64)
    show_mode("G", umgebung=True, becken=False)
    cam = camera((-36, 44, 4), (0, 3.2, -7.5), 50)
    scene.render.resolution_x, scene.render.resolution_y = 1600, 1000
    scene.render.filepath = RENDER_PATH
    bpy.ops.render.render(write_still=True)
    log("Vorschaubild gerendert")

save_blend()

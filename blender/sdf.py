"""Signed-Distance-Felder (SDF) und Vernetzung – Grundlage für organisch verschmolzene Formen.

Wie beim Gehirnmodell entstehen Organe nicht als einzelne Röhren, sondern als Distanzfelder, die
weich ineinander übergehen (smooth min). Daraus wird mit „Surface Nets“ ein Dreiecksnetz erzeugt,
anschließend geglättet. Schnittmodelle sind einfach: Feld ∩ Halbraum (max mit einem Schnittfeld).

Läuft mit numpy + scipy (in Blenders Python vorhanden) und auch außerhalb von Blender.
Konvention: Feld < 0 = innen.
"""
import math
import numpy as np
from scipy.spatial import cKDTree
from scipy import ndimage, sparse

# --------------------------------------------------------------------------------------
# Grundoperationen
# --------------------------------------------------------------------------------------
def smin(a, b, k):
    if k <= 0:
        return np.minimum(a, b)
    h = np.clip(0.5 + 0.5 * (b - a) / k, 0.0, 1.0)
    return b * (1 - h) + a * h - k * h * (1 - h)


def smax(a, b, k):
    return -smin(-a, -b, k)


def sminn(fields, k):
    out = fields[0]
    for f in fields[1:]:
        out = smin(out, f, k)
    return out


def sd_ellipsoid(P, c, r, R=None):
    """Ellipsoid (Näherung nach Quilez). R: 3×3-Matrix, Zeilen = lokale Achsen."""
    q = P - np.asarray(c, dtype=np.float64)
    if R is not None:
        q = q @ np.asarray(R).T
    r = np.asarray(r, dtype=np.float64)
    k0 = np.linalg.norm(q / r, axis=1)
    k1 = np.linalg.norm(q / (r * r), axis=1) + 1e-9
    return k0 * (k0 - 1.0) / k1


def frame_from(axis, ref=(1, 0, 0)):
    """Orthonormale Achsen (a, b, c): a = axis, b ≈ ref."""
    a = np.asarray(axis, dtype=np.float64)
    a = a / np.linalg.norm(a)
    b = np.asarray(ref, dtype=np.float64) - np.dot(ref, a) * a
    b /= np.linalg.norm(b)
    return np.array([a, b, np.cross(a, b)])


# --------------------------------------------------------------------------------------
# Rauschen (Perlin, vektorisiert) für organische Unregelmäßigkeit
# --------------------------------------------------------------------------------------
_rng = np.random.default_rng(1234)
_PERM = np.concatenate([_rng.permutation(256)] * 2)
_GRAD = np.array([[1, 1, 0], [-1, 1, 0], [1, -1, 0], [-1, -1, 0], [1, 0, 1], [-1, 0, 1], [1, 0, -1], [-1, 0, -1],
                  [0, 1, 1], [0, -1, 1], [0, 1, -1], [0, -1, -1], [1, 1, 0], [-1, 1, 0], [0, -1, 1], [0, -1, -1]], dtype=np.float64)


def perlin(P):
    P = np.asarray(P, dtype=np.float64)
    Pi = np.floor(P).astype(np.int64)
    f = P - Pi
    Pi &= 255
    u = f * f * f * (f * (f * 6 - 15) + 10)
    out = np.zeros(len(P))
    vals = {}
    for dx in (0, 1):
        for dy in (0, 1):
            for dz in (0, 1):
                h = _PERM[_PERM[_PERM[Pi[:, 0] + dx] + Pi[:, 1] + dy] + Pi[:, 2] + dz] & 15
                g = _GRAD[h]
                vals[(dx, dy, dz)] = np.einsum("ij,ij->i", g, f - np.array([dx, dy, dz]))
    lerp = lambda a, b, t: a + t * (b - a)
    x00 = lerp(vals[(0, 0, 0)], vals[(1, 0, 0)], u[:, 0])
    x10 = lerp(vals[(0, 1, 0)], vals[(1, 1, 0)], u[:, 0])
    x01 = lerp(vals[(0, 0, 1)], vals[(1, 0, 1)], u[:, 0])
    x11 = lerp(vals[(0, 1, 1)], vals[(1, 1, 1)], u[:, 0])
    return lerp(lerp(x00, x10, u[:, 1]), lerp(x01, x11, u[:, 1]), u[:, 2])


def fbm(P, freq=1.0, octaves=3, seed=0.0):
    out = np.zeros(len(P))
    amp, f = 1.0, freq
    off = np.array([seed * 17.3, seed * 9.1, seed * 3.7])
    for _ in range(octaves):
        out += amp * perlin(P * f + off)
        amp *= 0.5
        f *= 2.0
    return out


# --------------------------------------------------------------------------------------
# Kurven (Catmull-Rom, nach Bogenlänge parametrisiert)
# --------------------------------------------------------------------------------------
def catmull(points, samples):
    P = np.asarray(points, dtype=np.float64)
    P = np.vstack([2 * P[0] - P[1], P, 2 * P[-1] - P[-2]])
    segs = len(points) - 1
    u = np.linspace(0, segs, samples)
    k = np.minimum(u.astype(int), segs - 1)
    t = (u - k)[:, None]
    p0, p1, p2, p3 = P[k], P[k + 1], P[k + 2], P[k + 3]
    return 0.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (-p0 + 3 * p1 - 3 * p2 + p3) * t ** 3)


class Curve:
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


# --------------------------------------------------------------------------------------
# Röhrenfeld entlang einer Kurve (variabler, elliptischer Querschnitt)
# --------------------------------------------------------------------------------------
class Tube:
    """Distanzfeld einer Röhre entlang einer Kurve.
    rl(t), rp(t): Halbachsen (rl entlang der Bezugsrichtung ref, rp senkrecht dazu), t = 0…1 nach Bogenlänge.
    ends: ('round'|'flat'|'open', …) für Anfang und Ende. 'open' = Feld läuft geradlinig weiter
    (für Hohlräume, die nach außen offen sind).
    shape(l, p, t) optional: verformt die lokalen Koordinaten vor der Ellipsen-Distanz."""

    def __init__(self, curve, rl, rp=None, ref=(1, 0, 0), ends=("round", "round"), step=0.02, shape=None, margin=1.0):
        self.cv = curve if hasattr(curve, 'at') else Curve(curve)
        n = max(40, int(self.cv.length / step))
        self.t = np.linspace(0, 1, n)
        self.C = self.cv.at(self.t)
        T = np.gradient(self.C, axis=0)
        T /= np.linalg.norm(T, axis=1, keepdims=True)
        refs = np.broadcast_to(np.asarray(ref, dtype=np.float64), self.C.shape)
        L = refs - np.einsum("ij,ij->i", refs, T)[:, None] * T
        nl = np.linalg.norm(L, axis=1, keepdims=True)
        L = L / np.maximum(nl, 1e-6)
        self.T, self.L, self.P = T, L, np.cross(T, L)
        f = lambda r: (r if callable(r) else (lambda t, r=r: r))
        self.rl = np.array([f(rl)(x) for x in self.t])
        self.rp = np.array([f(rp if rp is not None else rl)(x) for x in self.t])
        self.ends = ends
        self.shape = shape
        self.tree = cKDTree(self.C)
        rmax = max(self.rl.max(), self.rp.max())
        # Begrenzungsbox mit Sicherheitsrand: außerhalb liefert das Feld nur „Abstand zur Box + Rand“.
        # Der Rand muss größer sein als der Verschmelzungsradius (smin-k), sonst bildet sich die Box ab.
        self.margin = margin
        self.lo = self.C.min(0) - rmax - margin
        self.hi = self.C.max(0) + rmax + margin

    def local(self, P):
        """Lokale Koordinaten bezüglich der Kurve – auf das nächste Segment projiziert und interpoliert,
        damit das Feld auch an der Innenseite von Krümmungen stetig bleibt."""
        _, i = self.tree.query(P, workers=-1)
        n = len(self.C)
        best_d = np.full(len(P), np.inf)
        j_best = np.zeros(len(P), np.int64)
        u_best = np.zeros(len(P))
        for off in (-1, 0):
            j0 = np.clip(i + off, 0, n - 2)
            A, B = self.C[j0], self.C[j0 + 1]
            AB = B - A
            u = np.clip(np.einsum("ij,ij->i", P - A, AB) / np.einsum("ij,ij->i", AB, AB), 0.0, 1.0)
            Q = A + u[:, None] * AB
            d = np.einsum("ij,ij->i", P - Q, P - Q)
            m = d < best_d
            best_d[m], j_best[m], u_best[m] = d[m], j0[m], u[m]
        j0, u = j_best, u_best[:, None]
        lerp = lambda X: X[j0] * (1 - u) + X[j0 + 1] * u
        C = lerp(self.C)
        T = lerp(self.T)
        T /= np.linalg.norm(T, axis=1, keepdims=True)
        L = lerp(self.L)
        L -= np.einsum("ij,ij->i", L, T)[:, None] * T
        L /= np.maximum(np.linalg.norm(L, axis=1, keepdims=True), 1e-9)
        Pn = np.cross(T, L)
        v = P - C
        a = np.zeros(len(P))
        s0 = (j0 == 0) & (u[:, 0] <= 0)
        s1 = (j0 == n - 2) & (u[:, 0] >= 1)
        a[s0] = np.einsum("ij,ij->i", P[s0] - self.C[0], self.T[0][None, :])
        a[s1] = np.einsum("ij,ij->i", P[s1] - self.C[-1], self.T[-1][None, :])
        uu = u[:, 0]
        frac = dict(t=self.t[j0] * (1 - uu) + self.t[j0 + 1] * uu,
                    rl=self.rl[j0] * (1 - uu) + self.rl[j0 + 1] * uu,
                    rp=self.rp[j0] * (1 - uu) + self.rp[j0 + 1] * uu,
                    start=s0, end=s1, C=C, T=T, Lv=L, Pv=Pn)
        l = np.einsum("ij,ij->i", v, L)
        p = np.einsum("ij,ij->i", v, Pn)
        return frac, a, l, p

    def d(self, P, grow=0.0):
        """Abstand (negativ innen). grow: Querschnitt um diesen Betrag vergrößern/verkleinern."""
        out = np.full(len(P), 1e3)
        inb = np.all((P > self.lo - abs(grow)) & (P < self.hi + abs(grow)), axis=1)
        if not inb.any():
            return out + self._box(P)
        Q = P[inb]
        fr, a, l, p = self.local(Q)
        t = fr["t"]
        rl = np.maximum(fr["rl"] + grow, 1e-3)
        rp = np.maximum(fr["rp"] + grow, 1e-3)
        if self.shape is not None:
            l, p = self.shape(l, p, t)
        k0 = np.sqrt((l / rl) ** 2 + (p / rp) ** 2)
        k1 = np.sqrt((l / rl ** 2) ** 2 + (p / rp ** 2) ** 2) + 1e-9
        e = k0 * (k0 - 1.0) / k1
        for end, sel, sgn in ((self.ends[0], fr["start"], -1.0), (self.ends[1], fr["end"], 1.0)):
            if end == "open" or not sel.any():
                continue
            ax = np.maximum(sgn * a[sel], 0.0)
            if end == "flat":
                e[sel] = np.maximum(e[sel], ax)
            else:
                es = np.maximum(e[sel], 0.0)
                e[sel] = np.where(ax > 0, np.sqrt(es ** 2 + ax ** 2), e[sel])
        res = out.copy()
        res[inb] = e
        res[~inb] = self._box(P[~inb]) + self.margin
        return res

    def _box(self, P):
        q = np.maximum(self.lo - P, 0) + np.maximum(P - self.hi, 0)
        return np.linalg.norm(q, axis=1)

    def side(self, P, kd):
        """Schnittfeld: < 0 auf der Seite kd (senkrecht zur Kurve) – Schnittfläche enthält die Mittellinie."""
        fr, a, l, p = self.local(P)
        kd = np.asarray(kd, dtype=np.float64)
        T = fr["T"]
        w = kd[None, :] - np.einsum("ij,j->i", T, kd)[:, None] * T
        w /= np.maximum(np.linalg.norm(w, axis=1, keepdims=True), 1e-6)
        return -np.einsum("ij,ij->i", P - fr["C"], w)

    def dist_axis(self, P):
        d, _ = self.tree.query(P, workers=-1)
        return d


def capsule_chain(points, r0, r1=None):
    """Einfache Röhre mit linear veränderlichem Radius und runden Enden."""
    return Tube(points, (lambda t: r0 + ((r1 if r1 is not None else r0) - r0) * t), ends=("round", "round"))


# --------------------------------------------------------------------------------------
# Vernetzung: Surface Nets mit schmalem Band
# --------------------------------------------------------------------------------------
def sample_grid(fn, lo, hi, h, coarse=4, band=2.5):
    lo = np.asarray(lo, dtype=np.float64)
    hi = np.asarray(hi, dtype=np.float64)
    n = np.ceil((hi - lo) / h).astype(int) + 1
    n = ((n + coarse - 1) // coarse) * coarse + 1
    nc = (n - 1) // coarse + 1
    hc = h * coarse
    gc = np.stack(np.meshgrid(*[lo[k] + hc * np.arange(nc[k]) for k in range(3)], indexing="ij"), -1).reshape(-1, 3)
    vc = fn(gc).reshape(nc).astype(np.float32)
    # auf das feine Gitter interpolieren, nur nahe der Fläche genau auswerten
    # Ausgabeform exakt n → Ecken-ausgerichtete Abbildung mit Faktor (nc-1)/(n-1) = 1/coarse
    up = ndimage.zoom(vc, [n[k] / nc[k] for k in range(3)], order=1, grid_mode=False)
    assert up.shape == tuple(n), (up.shape, n)
    mask = np.abs(up) < band * hc
    idx = np.nonzero(mask)
    P = lo + h * np.stack(idx, 1)
    vals = up.copy()
    chunk = 400000
    out = np.empty(len(P), dtype=np.float32)
    for s in range(0, len(P), chunk):
        out[s:s + chunk] = fn(P[s:s + chunk])
    vals[idx] = out
    return vals, lo


def surface_nets(vals, lo, h):
    s = vals < 0
    nx, ny, nz = vals.shape
    corners = [(a, b, c) for a in (0, 1) for b in (0, 1) for c in (0, 1)]
    sl = lambda a, b, c: s[a:nx - 1 + a, b:ny - 1 + b, c:nz - 1 + c]
    anyin = np.zeros((nx - 1, ny - 1, nz - 1), bool)
    allin = np.ones_like(anyin)
    for c in corners:
        x = sl(*c)
        anyin |= x
        allin &= x
    active = anyin & ~allin
    ci, cj, ck = np.nonzero(active)
    nv = len(ci)
    vid = np.full(active.shape, -1, np.int64)
    vid[ci, cj, ck] = np.arange(nv)
    acc = np.zeros((nv, 3))
    cnt = np.zeros(nv)
    edges = []
    for axis in range(3):
        for o1 in (0, 1):
            for o2 in (0, 1):
                a = [0, 0, 0]
                o = [x for x in range(3) if x != axis]
                a[o[0]], a[o[1]] = o1, o2
                b = list(a)
                b[axis] = 1
                edges.append((tuple(a), tuple(b)))
    for a, b in edges:
        va = vals[ci + a[0], cj + a[1], ck + a[2]]
        vb = vals[ci + b[0], cj + b[1], ck + b[2]]
        m = (va < 0) != (vb < 0)
        t = va[m] / (va[m] - vb[m])
        pa = np.stack([ci[m] + a[0], cj[m] + a[1], ck[m] + a[2]], 1).astype(np.float64)
        pb = np.stack([ci[m] + b[0], cj[m] + b[1], ck[m] + b[2]], 1).astype(np.float64)
        acc[m] += pa + t[:, None] * (pb - pa)
        cnt[m] += 1
    V = lo + h * (acc / np.maximum(cnt, 1)[:, None])
    # Flächen: jede Gitterkante mit Vorzeichenwechsel → Viereck aus den 4 angrenzenden Zellen
    quads = []
    for axis in range(3):
        u, w = [(1, 2), (2, 0), (0, 1)][axis]
        sh = [slice(None)] * 3
        e0 = s[tuple(slice(0, d - 1) if k == axis else slice(1, d - 1) for k, d in enumerate(s.shape))]
        e1 = s[tuple(slice(1, d) if k == axis else slice(1, d - 1) for k, d in enumerate(s.shape))]
        m = e0 != e1
        I = np.nonzero(m)
        base = [I[0].copy(), I[1].copy(), I[2].copy()]
        for k in range(3):
            if k != axis:
                base[k] += 1   # Gitterpunkt-Index (Kante beginnt bei base)
        inside0 = e0[I]
        cells = []
        for du, dw in ((-1, -1), (0, -1), (0, 0), (-1, 0)):
            c = [base[0].copy(), base[1].copy(), base[2].copy()]
            c[u] += du
            c[w] += dw
            cells.append(vid[c[0], c[1], c[2]])
        q = np.stack(cells, 1)
        q[~inside0] = q[~inside0][:, ::-1]
        quads.append(q)
    Q = np.vstack(quads)
    Q = Q[(Q >= 0).all(1)]
    F = np.vstack([Q[:, [0, 1, 2]], Q[:, [0, 2, 3]]])
    return V, F


def vertex_normals(V, F):
    fn = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]])
    N = np.zeros_like(V)
    for k in range(3):
        np.add.at(N, F[:, k], fn)
    return N / (np.linalg.norm(N, axis=1, keepdims=True) + 1e-12)


def taubin(V, F, iters=4, lam=0.5, mu=-0.53, pinned=None):
    n = len(V)
    I = np.concatenate([F[:, 0], F[:, 1], F[:, 2], F[:, 1], F[:, 2], F[:, 0]])
    J = np.concatenate([F[:, 1], F[:, 2], F[:, 0], F[:, 0], F[:, 1], F[:, 2]])
    A = sparse.coo_matrix((np.ones(len(I)), (I, J)), shape=(n, n)).tocsr()
    A.data[:] = 1.0
    deg = np.asarray(A.sum(1)).ravel()
    deg[deg == 0] = 1
    V = V.copy()
    for _ in range(iters):
        for f in (lam, mu):
            L = A @ V / deg[:, None] - V
            if pinned is not None:
                L[pinned] = 0
            V = V + f * L
    return V


def relax_to_field(V, F, fn, rounds=3, lam=0.4, eps=0.012):
    """Reduziertes Netz entzerren: tangential glätten (gleichmäßigere Dreiecke, keine Falten)
    und die Punkte danach wieder auf die Nullfläche des Feldes ziehen."""
    n = len(V)
    I = np.concatenate([F[:, 0], F[:, 1], F[:, 2], F[:, 1], F[:, 2], F[:, 0]])
    J = np.concatenate([F[:, 1], F[:, 2], F[:, 0], F[:, 0], F[:, 1], F[:, 2]])
    A = sparse.coo_matrix((np.ones(len(I)), (I, J)), shape=(n, n)).tocsr()
    A.data[:] = 1.0
    deg = np.maximum(np.asarray(A.sum(1)).ravel(), 1)

    def grad(P):
        g = np.zeros_like(P)
        for k in range(3):
            d = np.zeros(3)
            d[k] = eps
            g[:, k] = fn(P + d) - fn(P - d)
        return g / (np.linalg.norm(g, axis=1, keepdims=True) + 1e-12)

    V = V.copy()
    for _ in range(rounds):
        g = grad(V)
        L = A @ V / deg[:, None] - V
        L -= np.einsum("ij,ij->i", L, g)[:, None] * g        # nur tangential
        V = V + lam * L
        for _ in range(2):                                    # zurück auf die Fläche
            g = grad(V)
            V = V - fn(V)[:, None] * g
    return V


def mesh_field(fn, lo, hi, h, smooth=4):
    vals, lo = sample_grid(fn, lo, hi, h)
    V, F = surface_nets(vals, lo, h)
    if smooth:
        V = taubin(V, F, iters=smooth)
    return V, F


if __name__ == "__main__":
    import time
    t0 = time.time()
    V, F = mesh_field(lambda P: np.linalg.norm(P, axis=1) - 1.0, (-1.3,) * 3, (1.3,) * 3, 0.05)
    N = vertex_normals(V, F)
    out = np.mean(np.einsum("ij,ij->i", N, V) > 0)
    vol = np.einsum("ij,ij->i", V[F[:, 0]], np.cross(V[F[:, 1]], V[F[:, 2]])).sum() / 6
    print(f"Kugel: {len(V)} Vertices, {len(F)} Dreiecke, Normalen außen {out:.3f}, Volumen {vol:.3f} (Soll 4,19), {time.time() - t0:.2f}s")

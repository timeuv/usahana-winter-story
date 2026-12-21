"""Procedural 3D Usahana Christmas Tree Scene Generator (Python + NumPy).

Generates a high-detail 3D snowy pine Christmas tree decorated with warm golden
fairy lights, Usahana-palette pastel glass ornaments, a glowing 5-pointed star,
wrapped gift boxes, and 3D Usahana wearing a cozy Santa hat & knit scarf.

Exports a compact 16-byte/vertex binary buffer (`tree.bin`) for 60 FPS WebGL
rendering on mobile and desktop browsers.
"""

from __future__ import annotations

import math
import struct
import numpy as np

TAU = 2.0 * math.pi

# --- Material IDs (matched in webgl-tree.js shader) --------------------------
EMPTY_M = 0
PINE_M = 1       # Emerald pine needles + frosted snow tips
SNOW_M = 2       # Snowy ground mound & Santa hat fluff
WOOD_M = 3       # Warm tree trunk
ORNAMENT_M = 4   # Glossy glass baubles & ribbon sheen
GLOW_M = 5       # Fairy lights & golden star (emissive warm glow!)
USAHANA_M = 6    # Pastel Usahana plush surfaces
FACE_M = 7       # Crisp Usahana facial features & flower heart (no dark AO)
SPARKLE_M = 8    # Drifting snowflakes & warm stardust

# --- Palette (RGB 0..255) ----------------------------------------------------
PINE_DEEP = np.array([15, 56, 36], dtype=np.float32)
PINE_MID = np.array([32, 102, 62], dtype=np.float32)
PINE_BRIGHT = np.array([62, 146, 86], dtype=np.float32)
SNOW_SHADE = np.array([186, 212, 240], dtype=np.float32)
SNOW_PURE = np.array([250, 252, 255], dtype=np.float32)
TRUNK_DARK = np.array([84, 52, 34], dtype=np.float32)
TRUNK_LIGHT = np.array([134, 88, 56], dtype=np.float32)

# Warm Christmas Glow & Santa Red
STAR_GOLD = np.array([255, 226, 108], dtype=np.float32)
STAR_CORE = np.array([255, 248, 206], dtype=np.float32)
FAIRY_WARM = np.array([255, 232, 152], dtype=np.float32)
SANTA_RED = np.array([224, 48, 76], dtype=np.float32)
SANTA_DARK = np.array([164, 28, 54], dtype=np.float32)
SCARF_CREAM = np.array([255, 244, 224], dtype=np.float32)

# Usahana Official Palette (used for both Usahana & pastel ornaments/gifts!)
USA_CREAM = np.array([255, 248, 200], dtype=np.float32)
USA_BLUE = np.array([0, 126, 214], dtype=np.float32)
USA_PINK = np.array([240, 66, 134], dtype=np.float32)
USA_ORANGE = np.array([250, 144, 12], dtype=np.float32)
USA_YELLOW = np.array([255, 228, 48], dtype=np.float32)
USA_SKY = np.array([108, 204, 252], dtype=np.float32)
USA_PURPLE = np.array([162, 146, 208], dtype=np.float32)
USA_GREEN = np.array([88, 192, 98], dtype=np.float32)
USA_TAIL = np.array([255, 250, 228], dtype=np.float32)

GIFT_PINK = np.array([248, 152, 188], dtype=np.float32)
GIFT_SKY = np.array([124, 208, 250], dtype=np.float32)
GIFT_GOLD = np.array([255, 224, 132], dtype=np.float32)


# --- Vectorized Math & Geometry Samplers -------------------------------------
def smoothstep(lo, hi, x):
    t = np.clip((x - lo) / (hi - lo + 1e-8), 0.0, 1.0)
    return t * t * (3.0 - 2.0 * t)


def mixcolor(a, b, t):
    t_arr = np.asarray(t, dtype=np.float32)
    if t_arr.ndim == 0:
        return a * (1.0 - t_arr) + b * t_arr
    return a + (b - a) * t_arr[..., None]


def normalize(v):
    v = np.asarray(v, dtype=np.float32)
    return v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-8)


def basis_from_up(up):
    up = normalize(up)
    ref = np.array([0.0, 0.0, 1.0], dtype=np.float32)
    if abs(float(np.dot(up, ref))) > 0.94:
        ref = np.array([1.0, 0.0, 0.0], dtype=np.float32)
    right = normalize(np.cross(up, ref))
    fwd = normalize(np.cross(right, up))
    return np.stack([right, up, fwd], axis=0)


def rot_xyz(rx=0.0, ry=0.0, rz=0.0):
    cx, sx = math.cos(rx), math.sin(rx)
    cy, sy = math.cos(ry), math.sin(ry)
    cz, sz = math.cos(rz), math.sin(rz)
    mx = np.array([[1, 0, 0], [0, cx, -sx], [0, sx, cx]], dtype=np.float32)
    my = np.array([[cy, 0, sy], [0, 1, 0], [-sy, 0, cy]], dtype=np.float32)
    mz = np.array([[cz, -sz, 0], [sz, cz, 0], [0, 0, 1]], dtype=np.float32)
    return (mz @ my @ mx).astype(np.float32)


def surface_grid(x, y, z) -> np.ndarray:
    return np.stack(np.broadcast_arrays(x, y, z), axis=-1).astype(np.float32)


def sheet_normals(grid: np.ndarray) -> np.ndarray:
    return normalize(np.cross(np.gradient(grid, axis=0), np.gradient(grid, axis=1)))


def fib_ellipsoid(center, radii, spacing=0.012, rot=None):
    rx, ry, rz = float(radii[0]), float(radii[1]), float(radii[2])
    p = 1.6075
    area = 4.0 * math.pi * (
        ((rx * ry) ** p + (rx * rz) ** p + (ry * rz) ** p) / 3.0
    ) ** (1.0 / p)
    n_pts = max(70, int(area / (spacing * spacing)))

    idx = np.arange(n_pts, dtype=np.float32) + 0.5
    phi = np.arccos(1.0 - 2.0 * idx / n_pts)
    theta = idx * (math.pi * (1.0 + math.sqrt(5.0)))

    sx = np.sin(phi) * np.cos(theta)
    sy = np.cos(phi)
    sz = np.sin(phi) * np.sin(theta)

    pts = np.stack([sx * rx, sy * ry, sz * rz], axis=-1)
    nrm = normalize(np.stack([sx / rx, sy / ry, sz / rz], axis=-1))
    if rot is not None:
        pts = pts @ rot.T
        nrm = nrm @ rot.T
    return (pts + np.asarray(center, dtype=np.float32)).astype(np.float32), nrm.astype(np.float32)


def solid_capsule(p0, p1, r0, r1=None, spacing=0.012, flatten_z=1.0, bend=None):
    p0 = np.asarray(p0, dtype=np.float32)
    p1 = np.asarray(p1, dtype=np.float32)
    if r1 is None:
        r1 = r0
    axis = p1 - p0
    length = float(np.linalg.norm(axis))
    frame = basis_from_up(axis)
    r_max = max(float(r0), float(r1))

    n_ax = max(16, int(length / spacing) + 1)
    n_th = max(28, int(TAU * r_max / spacing) + 1)
    t = np.linspace(0.0, 1.0, n_ax, dtype=np.float32)[:, None]
    th = np.linspace(0.0, TAU, n_th, endpoint=False, dtype=np.float32)[None, :]
    swell = 1.0 + 0.08 * np.sin(t * math.pi)
    rad = (r0 + (r1 - r0) * t) * swell
    lx = rad * np.cos(th)
    ly = np.broadcast_to(t * length, lx.shape)
    lz = rad * np.sin(th) * flatten_z
    shaft = p0 + np.stack([lx, ly, lz], axis=-1) @ frame
    if bend is not None:
        bend_v = np.asarray(bend, dtype=np.float32)
        shaft = shaft + (np.sin(t * math.pi)[:, :, None] * bend_v[None, None, :])

    snrm = normalize(
        surface_grid(np.cos(th), np.zeros_like(lx), np.sin(th) / max(flatten_z, 0.2)) @ frame
    )

    rot_m = frame.T
    c0_pts, c0_nrm = fib_ellipsoid(p0, (r0, r0, r0 * flatten_z), spacing=spacing, rot=rot_m)
    c1_pts, c1_nrm = fib_ellipsoid(p1, (r1, r1, r1 * flatten_z), spacing=spacing, rot=rot_m)
    return (
        np.concatenate([shaft.reshape(-1, 3), c0_pts, c1_pts], axis=0),
        np.concatenate([snrm.reshape(-1, 3), c0_nrm, c1_nrm], axis=0),
    )


def solid_box(center, size, rot=None, spacing=0.015):
    """Generate 6 dense faces of an oriented 3D gift box."""
    sx, sy, sz = float(size[0]), float(size[1]), float(size[2])
    hx, hy, hz = sx * 0.5, sy * 0.5, sz * 0.5
    pts_list, nrm_list, uv_list = [], [], []

    faces = [
        # (u_axis, v_axis, n_axis, u_len, v_len, n_dist)
        ((1, 0, 0), (0, 1, 0), (0, 0, 1), sx, sy, hz),
        ((1, 0, 0), (0, 1, 0), (0, 0, -1), sx, sy, hz),
        ((0, 0, 1), (0, 1, 0), (1, 0, 0), sz, sy, hx),
        ((0, 0, 1), (0, 1, 0), (-1, 0, 0), sz, sy, hx),
        ((1, 0, 0), (0, 0, 1), (0, 1, 0), sx, sz, hy),
    ]
    for ua, va, na, ul, vl, nd in faces:
        nu = max(12, int(ul / spacing) + 1)
        nv = max(12, int(vl / spacing) + 1)
        u = np.linspace(-0.5, 0.5, nu, dtype=np.float32)[:, None]
        v = np.linspace(-0.5, 0.5, nv, dtype=np.float32)[None, :]
        ua_v = np.array(ua, dtype=np.float32)
        va_v = np.array(va, dtype=np.float32)
        na_v = np.array(na, dtype=np.float32)
        p = (u * ul)[..., None] * ua_v + (v * vl)[..., None] * va_v + nd * na_v
        n = np.broadcast_to(na_v, p.shape)
        uv = np.stack(np.broadcast_arrays(u, v), axis=-1)
        pts_list.append(p.reshape(-1, 3))
        nrm_list.append(n.reshape(-1, 3))
        uv_list.append(uv.reshape(-1, 2))

    pts = np.concatenate(pts_list, axis=0)
    nrm = np.concatenate(nrm_list, axis=0)
    uvs = np.concatenate(uv_list, axis=0)
    if rot is not None:
        pts = pts @ rot.T
        nrm = nrm @ rot.T
    pts = pts + np.asarray(center, dtype=np.float32)
    return pts.astype(np.float32), nrm.astype(np.float32), uvs.astype(np.float32)


# --- Christmas Tree + Usahana Scene Builder ----------------------------------
class UsahanaChristmasScene:
    def __init__(self, seed=2425, spacing=0.0160):
        self.rng = np.random.default_rng(seed)
        self.spacing = spacing
        self.tree_origin = np.array([0.05, 0.0, -0.26], dtype=np.float32)
        self._pos = []
        self._nrm = []
        self._col = []
        self._mat = []
        self._grp = []      # 0=tree/snow/gifts, 1=usahana, 2=snowflakes, 3=gold stardust
        self._grow = []     # vertical light-up wave [0..1]
        self._sparkle = []

    def _add(self, pts, nrm, col, mat=PINE_M, group=0, grow=None, jitter=2.8):
        pts = np.asarray(pts, dtype=np.float32).reshape(-1, 3)
        nrm = np.asarray(nrm, dtype=np.float32).reshape(-1, 3)
        col = np.asarray(col, dtype=np.float32).reshape(-1, 3)
        n = pts.shape[0]
        if col.shape[0] == 1:
            col = np.repeat(col, n, axis=0)
        if grow is None:
            grow_arr = np.clip((pts[:, 1] + 1.38) / 3.00, 0.0, 1.0).astype(np.float32)
        else:
            grow_arr = np.broadcast_to(np.asarray(grow, dtype=np.float32).ravel(), (n,)).astype(np.float32)

        if jitter > 0.0:
            col = np.clip(
                col + self.rng.uniform(-jitter, jitter, size=(n, 1)).astype(np.float32),
                0.0,
                255.0,
            )
        self._pos.append(pts)
        self._nrm.append(nrm)
        self._col.append(col)
        self._mat.append(np.full(n, mat, dtype=np.uint8))
        self._grp.append(np.full(n, group, dtype=np.uint8))
        self._grow.append(grow_arr)
        self._sparkle.append(self.rng.uniform(0.0, TAU, size=n).astype(np.float32))

    # --- 1. Cozy Snowy Hill Base (Waterproof Fibonacci Disk + Plush Rim) -----
    def build_snow_base(self):
        # Area-uniform Vogel/Fibonacci disk -> silky solid snow with zero radial lines!
        r_max = 1.40
        z_off = 0.14
        n_pts = 43000
        idx = np.arange(n_pts, dtype=np.float32) + 0.5
        rn = np.sqrt(idx / n_pts)
        r = rn * r_max
        a = idx * (math.pi * (1.0 + math.sqrt(5.0)))

        y = -1.26 + 0.16 * (1.0 - rn * rn) + 0.020 * np.sin(3.0 * a + 0.7) * rn * (1.0 - rn)
        y = y - 0.08 * smoothstep(0.85, 1.0, rn)
        pts = np.stack([r * np.cos(a), y, r * np.sin(a) + z_off], axis=-1).astype(np.float32)
        # Soft upward-curving mound normal
        nrm = normalize(np.stack([0.28 * rn * np.cos(a), np.ones_like(rn), 0.28 * rn * np.sin(a)], axis=-1))
        col = mixcolor(SNOW_PURE, SNOW_SHADE, 0.14 + 0.50 * (rn ** 1.55))
        self._add(pts, nrm, col, mat=SNOW_M, group=0, grow=0.04, jitter=2.0)

        # Plush rounded outer snow rim lip so low/side angles look thick & cozy
        n_rim_a = 720
        n_rim_v = 7
        ra = np.linspace(0.0, TAU, n_rim_a, endpoint=False, dtype=np.float32)[:, None]
        rv = np.linspace(0.0, math.pi * 0.65, n_rim_v, dtype=np.float32)[None, :]
        rad_rim = r_max - 0.004 + 0.016 * np.sin(rv)
        ry = -1.34 + 0.026 * (np.cos(rv) - 1.0) - 0.018 * np.sin(rv)
        r_pts = surface_grid(rad_rim * np.cos(ra), ry, rad_rim * np.sin(ra) + z_off)
        r_nrm = normalize(surface_grid(np.cos(ra) * np.sin(rv + 0.45), np.cos(rv + 0.45), np.sin(ra) * np.sin(rv + 0.45)))
        r_col = mixcolor(SNOW_PURE, SNOW_SHADE, 0.58 + 0.26 * (rv / (math.pi * 0.65)))
        r_col = np.broadcast_to(r_col, r_pts.shape)
        self._add(r_pts.reshape(-1, 3), r_nrm.reshape(-1, 3), r_col.reshape(-1, 3), mat=SNOW_M, group=0, grow=0.03, jitter=1.4)

    # --- 2. Lush 7-Tier Snow-Dusted Pine Tree + Fairy Lights + Star ----------
    def build_tree(self):
        ox, _, oz = self.tree_origin

        # Warm wooden trunk
        t_pts, t_nrm = solid_capsule(
            (ox, -1.24, oz), (ox, -0.78, oz), r0=0.145, r1=0.125, spacing=self.spacing * 1.1
        )
        t_col = mixcolor(TRUNK_DARK, TRUNK_LIGHT, 0.5 + 0.5 * np.sin(t_pts[:, 0] * 18.0))
        self._add(t_pts, t_nrm, t_col, mat=WOOD_M, group=0, grow=0.08, jitter=4.0)

        # 7 lush scalloped snow-dusted bough tiers rising to y = +1.36
        tiers = [
            # (y_top, y_bot, r_top, r_bot, n_lobes, phase)
            (-0.42, -0.94, 0.38, 0.86, 12, 0.10),
            (-0.10, -0.60, 0.32, 0.78, 11, 0.55),
            ( 0.22, -0.26, 0.26, 0.68, 10, 0.20),
            ( 0.52,  0.06, 0.20, 0.57,  9, 0.72),
            ( 0.80,  0.36, 0.15, 0.45,  8, 0.34),
            ( 1.06,  0.66, 0.09, 0.34,  7, 0.88),
            ( 1.36,  0.96, 0.02, 0.22,  6, 0.15),
        ]

        for idx, (yt, yb, rt, rb, lobes, ph) in enumerate(tiers):
            n_s = max(44, int((yt - yb) / (self.spacing * 0.54)))
            n_a = max(210, int(TAU * rb / (self.spacing * 0.62)))
            s = np.linspace(0.0, 1.0, n_s, dtype=np.float32)[:, None]  # 0=top, 1=outer skirt tip
            a = np.linspace(0.0, TAU, n_a, endpoint=False, dtype=np.float32)[None, :]

            # Scalloped bough branches + organic needle fluffiness
            bough = np.abs(np.cos(a * lobes * 0.5 + ph)) ** 0.75
            fluff = 0.026 * np.sin(a * lobes * 2.0 + s * 6.0) + 0.014 * np.cos(a * 23.0 + idx)
            r = rt + (rb - rt) * (s ** 0.86) + (0.085 * bough + fluff) * smoothstep(0.10, 0.95, s)
            # Gentle bough droop & upward curl at very edge
            y = yt + (yb - yt) * (s ** 1.08) - 0.055 * (1.0 - bough) * smoothstep(0.30, 1.0, s)
            y = y + 0.024 * (smoothstep(0.75, 1.0, s) ** 2.0) * bough

            grid = surface_grid(ox + r * np.cos(a), y, oz + r * np.sin(a))
            nrm = sheet_normals(grid)
            out_dir = surface_grid(np.cos(a), np.full_like(y, 0.42), np.sin(a))
            nrm = np.where(np.sum(nrm * out_dir, axis=-1, keepdims=True) < 0.0, -nrm, nrm)

            # Deep emerald pine interior -> bright pine -> frosted snow on upper bough tips!
            pine_t = smoothstep(0.05, 0.88, s) * (0.45 + 0.55 * bough)
            col = mixcolor(PINE_DEEP, PINE_MID, pine_t)
            col = mixcolor(col, PINE_BRIGHT, smoothstep(0.55, 0.95, s) * bough * 0.60)

            # Soft frosted snow resting gracefully on top edge & tips of pine branches
            snow_mask = smoothstep(0.62, 0.94, s) * smoothstep(0.32, 0.82, bough)
            snow_dust = smoothstep(0.45, 0.90, 0.5 + 0.5 * np.sin(a * 17.0 + s * 9.0)) * 0.35
            frost = np.clip(snow_mask * 0.88 + snow_dust * smoothstep(0.50, 1.0, s), 0.0, 1.0)
            col = mixcolor(col, SNOW_PURE, frost * 0.85)
            # Subtle shadow deep under upper tier
            tier_ao = 0.66 + 0.34 * smoothstep(0.0, 0.45, s)
            col = np.clip(col * tier_ao[..., None], 0.0, 255.0)
            self._add(grid, nrm, col, mat=PINE_M, group=0, jitter=3.5)

        # Warm Golden Fairy-Light Garland spiralling up the tree (4.5 turns!)
        n_bulbs = 96
        for k in range(n_bulbs):
            u = k / float(n_bulbs - 1)
            y = -0.82 + 2.04 * u
            # Hug right outside the pine silhouette
            r = 0.87 * (1.0 - 0.82 * u) + 0.055 + 0.022 * math.sin(u * 28.0)
            ang = u * TAU * 4.6 + 0.3
            pos = np.array([ox + r * math.cos(ang), y, oz + r * math.sin(ang)], dtype=np.float32)
            # Small glowing warm bulb
            b_pts, b_nrm = fib_ellipsoid(pos, (0.030, 0.030, 0.030), spacing=self.spacing * 0.72)
            c_bulb = mixcolor(FAIRY_WARM, STAR_CORE, 0.4 + 0.6 * (k % 2))
            self._add(b_pts, b_nrm, c_bulb, mat=GLOW_M, group=0, grow=0.14 + 0.80 * u, jitter=1.5)

        # 26 Pastel Usahana-Colored Glossy Glass Ornaments hanging around the tree
        orn_palette = [
            USA_PINK, USA_BLUE, USA_YELLOW, USA_ORANGE, USA_SKY, USA_PURPLE, STAR_GOLD
        ]
        n_orn = 26
        for k in range(n_orn):
            u = (k + 0.5) / float(n_orn)
            y = -0.80 + 1.92 * (u ** 0.92)
            ang = k * 2.3999632 + 0.45
            r = 0.86 * (1.0 - 0.80 * (u ** 0.92)) + 0.06
            # Avoid clipping right into Usahana at front-bottom
            if y < -0.25 and math.sin(ang) > 0.35 and math.cos(ang) < 0.25:
                ang += 1.25
            pos = np.array([ox + r * math.cos(ang), y, oz + r * math.sin(ang)], dtype=np.float32)
            rad = 0.062 - 0.016 * u
            o_pts, o_nrm = fib_ellipsoid(pos, (rad, rad, rad), spacing=self.spacing * 0.72)
            c_orn = orn_palette[k % len(orn_palette)]
            self._add(o_pts, o_nrm, c_orn, mat=ORNAMENT_M, group=0, grow=0.16 + 0.78 * u, jitter=2.0)

        # Sculpted 3D Glowing Golden 5-Pointed Star on top!
        star_c = np.array([ox, 1.49, oz], dtype=np.float32)
        self._build_star(star_c, r_outer=0.23, r_inner=0.095, depth=0.076)

    def _build_star(self, center, r_outer=0.22, r_inner=0.092, depth=0.068):
        """Generate a solid, faceted 3D 5-pointed glowing golden star."""
        verts = []
        for i in range(10):
            ang = math.pi * 0.5 + i * TAU / 10.0
            r = r_outer if i % 2 == 0 else r_inner
            verts.append(np.array([r * math.cos(ang), r * math.sin(ang), 0.0], dtype=np.float32))

        pts_all, nrm_all, col_all = [], [], []
        # 20 triangular facets (10 front + 10 back) meeting at front/back apex
        for side in (1.0, -1.0):
            apex = np.array([0.0, 0.0, side * depth], dtype=np.float32)
            for i in range(10):
                v0 = verts[i]
                v1 = verts[(i + 1) % 10]
                fn = normalize(np.cross(v1 - apex, v0 - apex))
                if fn[2] * side < 0.0:
                    fn = -fn
                # Dense barycentric sampling over each star triangle
                n_steps = 14
                for a_i in range(n_steps + 1):
                    for b_i in range(n_steps + 1 - a_i):
                        wa = a_i / float(n_steps)
                        wb = b_i / float(n_steps)
                        wc = 1.0 - wa - wb
                        p = apex * wc + v0 * wa + v1 * wb
                        pts_all.append(center + p)
                        nrm_all.append(fn)
                        # Brighter warm white-gold toward center apex, rich gold at tips
                        col_all.append(mixcolor(STAR_GOLD, STAR_CORE, wc * 0.75))

        self._add(
            np.stack(pts_all, axis=0),
            np.stack(nrm_all, axis=0),
            np.stack(col_all, axis=0),
            mat=GLOW_M,
            group=0,
            grow=0.96,
            jitter=1.5,
        )

    # --- 3. Cute Pastel Wrapped Gift Boxes Under the Tree --------------------
    def build_gifts(self):
        gifts = [
            # (center, size, yaw, box_col, ribbon_col)
            ((0.46, -1.04, 0.72), (0.29, 0.24, 0.27), -0.30, GIFT_PINK, GIFT_GOLD),
            ((0.86, -1.09, 0.28), (0.24, 0.21, 0.24),  0.46, GIFT_SKY,  USA_PINK),
            ((-0.82, -1.09, 0.36), (0.25, 0.22, 0.25), 0.28, USA_YELLOW, USA_BLUE),
        ]
        for center, size, yaw, b_col, r_col in gifts:
            rot = rot_xyz(ry=yaw)
            pts, nrm, uvs = solid_box(center, size, rot=rot, spacing=self.spacing * 0.80)
            # Crisp cross-ribbon bands along u=0 and v=0
            is_ribbon = (np.abs(uvs[:, 0]) < 0.13) | (np.abs(uvs[:, 1]) < 0.13)
            col = np.where(is_ribbon[:, None], r_col[None, :], b_col[None, :])
            # Add box & ribbon cleanly
            self._add(pts[~is_ribbon], nrm[~is_ribbon], col[~is_ribbon], mat=USAHANA_M, group=0, grow=0.10, jitter=2.2)
            self._add(pts[is_ribbon], nrm[is_ribbon], col[is_ribbon], mat=ORNAMENT_M, group=0, grow=0.12, jitter=1.5)

            # Cute twin bow puffs on top of each gift box
            top_c = np.array(center, dtype=np.float32) + np.array([0.0, size[1] * 0.5 + 0.03, 0.0], dtype=np.float32)
            for sgn in (-1.0, 1.0):
                off = np.array([sgn * 0.055, 0.01, 0.0], dtype=np.float32) @ rot.T
                bp, bn = fib_ellipsoid(top_c + off, (0.055, 0.036, 0.038), spacing=self.spacing * 0.72, rot=rot)
                self._add(bp, bn, r_col, mat=ORNAMENT_M, group=0, grow=0.12, jitter=1.5)

    # --- 4. 3D Usahana Wearing Cozy Santa Hat & Scarf in Front of the Tree ---
    def build_christmas_usahana(self):
        """Sculpt adorable 3D Usahana in cozy Christmas Santa hat & knit scarf."""
        base_pos = np.array([-0.24, -0.97, 0.90], dtype=np.float32)
        rot_u = rot_xyz(ry=0.12)  # Gently turned slightly inward toward viewer
        sp = self.spacing * 0.56  # Extra-dense smooth plush sampling

        def to_world(pts, nrm):
            return base_pos + pts @ rot_u.T, nrm @ rot_u.T

        # 1) Creamy Pale-Yellow Head
        head_c = np.array([0.0, 0.39, 0.02], dtype=np.float32)
        head_r = (0.315, 0.252, 0.242)
        h_pts, h_nrm = fib_ellipsoid(head_c, head_r, spacing=sp)
        wp, wn = to_world(h_pts, h_nrm)
        self._add(wp, wn, USA_CREAM, mat=USAHANA_M, group=1, grow=0.22, jitter=1.6)

        # Crisp facial features projected cleanly onto head front (+z)
        def project_on_head(fx, fy, relief=0.012):
            rx, ry, rz = head_r
            valid = (fx / rx) ** 2 + (fy / ry) ** 2 < 0.94
            fx, fy = fx[valid], fy[valid]
            fz = rz * np.sqrt(np.maximum(1.0 - (fx / rx) ** 2 - (fy / ry) ** 2, 0.0))
            nrm = normalize(np.stack([fx / rx, fy / ry, fz / rz], axis=-1))
            pts = head_c + np.stack([fx, fy, fz], axis=-1) + nrm * relief
            return to_world(pts, nrm)

        # Cerulean-blue vertical oval eyes
        gx, gy = np.meshgrid(
            np.linspace(-0.040, 0.040, 20, dtype=np.float32),
            np.linspace(-0.060, 0.060, 26, dtype=np.float32),
        )
        eye_mask = (gx / 0.032) ** 2 + (gy / 0.054) ** 2 <= 1.0
        for ex in (-0.132, 0.132):
            wp, wn = project_on_head(ex + gx[eye_mask], -0.010 + gy[eye_mask], relief=0.013)
            self._add(wp, wn, USA_BLUE, mat=FACE_M, group=1, grow=0.24, jitter=0.8)

        # Hot-pink oval nose (cleanly separated above w-mouth)
        nx_g, ny_g = np.meshgrid(
            np.linspace(-0.028, 0.028, 16, dtype=np.float32),
            np.linspace(-0.022, 0.022, 14, dtype=np.float32),
        )
        nose_mask = (nx_g / 0.023) ** 2 + (ny_g / 0.016) ** 2 <= 1.0
        wp, wn = project_on_head(nx_g[nose_mask], -0.026 + ny_g[nose_mask], relief=0.014)
        self._add(wp, wn, USA_PINK, mat=FACE_M, group=1, grow=0.24, jitter=0.8)

        # Crisp hot-pink 'w' (omega) bunny smile
        mx_g, my_g = np.meshgrid(
            np.linspace(-0.088, 0.088, 52, dtype=np.float32),
            np.linspace(-0.118, -0.038, 36, dtype=np.float32),
        )
        arc_l = np.hypot(mx_g + 0.031, my_g + 0.064)
        arc_r = np.hypot(mx_g - 0.031, my_g + 0.064)
        m_w = (my_g < -0.056) & (my_g > -0.106) & (
            ((np.abs(arc_l - 0.030) < 0.0085) & (mx_g <= 0.003) & (mx_g >= -0.067))
            | ((np.abs(arc_r - 0.030) < 0.0085) & (mx_g >= -0.003) & (mx_g <= 0.067))
        )
        m_mid = (np.abs(mx_g) < 0.0070) & (my_g < -0.042) & (my_g > -0.068)
        wp, wn = project_on_head(mx_g[m_w | m_mid], my_g[m_w | m_mid], relief=0.014)
        self._add(wp, wn, USA_PINK, mat=FACE_M, group=1, grow=0.24, jitter=0.8)

        # 2) Left Blue Floppy Ear & Right Pink Perked Ear
        el_p, el_n = solid_capsule(
            head_c + np.array([-0.22, 0.08, -0.01], dtype=np.float32),
            head_c + np.array([-0.58, 0.03, -0.02], dtype=np.float32),
            r0=0.080, r1=0.094, spacing=sp, flatten_z=0.60, bend=(0.0, 0.034, 0.0)
        )
        wp, wn = to_world(el_p, el_n)
        self._add(wp, wn, USA_BLUE, mat=USAHANA_M, group=1, grow=0.24, jitter=1.6)

        er_p, er_n = solid_capsule(
            head_c + np.array([0.19, 0.14, -0.01], dtype=np.float32),
            head_c + np.array([0.45, 0.44, -0.02], dtype=np.float32),
            r0=0.078, r1=0.092, spacing=sp, flatten_z=0.60, bend=(-0.018, 0.022, 0.0)
        )
        wp, wn = to_world(er_p, er_n)
        self._add(wp, wn, USA_PINK, mat=USAHANA_M, group=1, grow=0.24, jitter=1.6)

        # 3) Signature 5-Petal Orange Flower + Yellow Heart at Pink Ear Base
        fl_c = head_c + np.array([0.222, 0.172, 0.148], dtype=np.float32)
        fl_rot = rot_xyz(rx=-0.28, ry=0.40, rz=-0.12)
        for k in range(5):
            ang = k * TAU / 5.0 + 0.18
            off = np.array([0.070 * math.cos(ang), 0.070 * math.sin(ang), 0.0], dtype=np.float32)
            p_p, p_n = fib_ellipsoid(fl_c + off @ fl_rot.T, (0.049, 0.049, 0.034), spacing=sp * 0.9, rot=fl_rot)
            wp, wn = to_world(p_p, p_n)
            self._add(wp, wn, USA_ORANGE, mat=USAHANA_M, group=1, grow=0.25, jitter=1.6)

        hx_g, hy_g = np.meshgrid(
            np.linspace(-0.052, 0.052, 24, dtype=np.float32),
            np.linspace(-0.052, 0.052, 24, dtype=np.float32),
        )
        ux, uy = hx_g / 0.038, (hy_g + 0.004) / 0.038
        hval = (ux * ux + uy * uy - 1.0) ** 3 - (ux * ux) * (uy ** 3)
        hm = hval <= 0.0
        hz = 0.039 + 0.012 * np.clip(-hval[hm], 0.0, 1.0) ** 0.35
        h_loc = fl_c + np.stack([hx_g[hm], hy_g[hm], hz], axis=-1) @ fl_rot.T
        h_n = np.repeat((np.array([0.0, 0.0, 1.0], dtype=np.float32) @ fl_rot.T)[None, :], len(h_loc), axis=0)
        wp, wn = to_world(h_loc, h_n)
        self._add(wp, wn, USA_YELLOW, mat=FACE_M, group=1, grow=0.25, jitter=0.8)

        # 4) Cozy Red Santa Hat perched playfully on top of her head!
        hat_c = head_c + np.array([-0.035, 0.215, 0.01], dtype=np.float32)
        hat_rot = rot_xyz(rx=-0.08, rz=0.24)  # Jaunty cute tilt toward left ear
        # Fluffy white hat cuff torus
        u_c = np.linspace(0.0, TAU, 72, endpoint=False, dtype=np.float32)[:, None]
        v_c = np.linspace(0.0, TAU, 24, endpoint=False, dtype=np.float32)[None, :]
        R_cuff, r_cuff = 0.145, 0.044
        cx = (R_cuff + r_cuff * np.cos(v_c)) * np.cos(u_c)
        cy = r_cuff * np.sin(v_c)
        cz = (R_cuff + r_cuff * np.cos(v_c)) * np.sin(u_c)
        cuff_p = hat_c + surface_grid(cx, cy, cz) @ hat_rot.T
        cuff_n = normalize(surface_grid(np.cos(v_c) * np.cos(u_c), np.sin(v_c), np.cos(v_c) * np.sin(u_c)) @ hat_rot.T)
        wp, wn = to_world(cuff_p.reshape(-1, 3), cuff_n.reshape(-1, 3))
        self._add(wp, wn, SNOW_PURE, mat=SNOW_M, group=1, grow=0.26, jitter=1.5)

        # Curved red Santa cone tapering to soft flopping tip (cleanly seated inside white cuff)
        s_h = np.linspace(0.0, 1.0, 36, dtype=np.float32)[:, None]
        a_h = np.linspace(0.0, TAU, 68, endpoint=False, dtype=np.float32)[None, :]
        r_cone = 0.124 * ((1.0 - s_h) ** 0.90) + 0.014
        # Curve tip playfully to the left-back
        bend_x = -0.132 * (s_h ** 1.9)
        bend_y = 0.028 + 0.252 * s_h - 0.072 * (s_h ** 2.6)
        bend_z = -0.05 * (s_h ** 1.8)
        cone_loc = surface_grid(
            bend_x + r_cone * np.cos(a_h),
            bend_y,
            bend_z + r_cone * np.sin(a_h),
        )
        cone_p = hat_c + cone_loc @ hat_rot.T
        cone_n = sheet_normals(cone_p)
        out_h = surface_grid(np.cos(a_h), np.full_like(a_h, 0.35), np.sin(a_h)) @ hat_rot.T
        cone_n = np.where(np.sum(cone_n * out_h, axis=-1, keepdims=True) < 0.0, -cone_n, cone_n)
        hat_col = mixcolor(SANTA_DARK, SANTA_RED, 0.45 + 0.55 * (1.0 - s_h))
        hat_col = np.broadcast_to(hat_col, cone_p.shape)
        wp, wn = to_world(cone_p.reshape(-1, 3), cone_n.reshape(-1, 3))
        self._add(wp, wn, hat_col.reshape(-1, 3), mat=USAHANA_M, group=1, grow=0.26, jitter=2.0)

        # Fluffy white Santa hat pom-pom!
        pom_loc = hat_c + np.array([-0.14, 0.205, -0.055], dtype=np.float32) @ hat_rot.T
        pom_p, pom_n = fib_ellipsoid(pom_loc, (0.052, 0.052, 0.052), spacing=sp * 0.9)
        wp, wn = to_world(pom_p, pom_n)
        self._add(wp, wn, SNOW_PURE, mat=SNOW_M, group=1, grow=0.27, jitter=1.5)

        # 5) Cozy Red & Cream Knit Scarf around neck
        neck_c = np.array([0.0, 0.18, 0.02], dtype=np.float32)
        u_s = np.linspace(0.0, TAU, 76, endpoint=False, dtype=np.float32)[:, None]
        v_s = np.linspace(0.0, TAU, 24, endpoint=False, dtype=np.float32)[None, :]
        R_sc, r_sc = 0.165, 0.044
        sc_p = neck_c + surface_grid(
            (R_sc + r_sc * np.cos(v_s)) * np.cos(u_s),
            r_sc * np.sin(v_s),
            (R_sc + r_sc * np.cos(v_s)) * np.sin(u_s),
        )
        sc_n = normalize(surface_grid(np.cos(v_s) * np.cos(u_s), np.sin(v_s), np.cos(v_s) * np.sin(u_s)))
        stripe = (np.sin(u_s * 7.0) > 0.25).astype(np.float32)
        sc_col = mixcolor(SANTA_RED, SCARF_CREAM, stripe * 0.85)
        sc_col = np.broadcast_to(sc_col, sc_p.shape)
        wp, wn = to_world(sc_p.reshape(-1, 3), sc_n.reshape(-1, 3))
        self._add(wp, wn, sc_col.reshape(-1, 3), mat=USAHANA_M, group=1, grow=0.20, jitter=1.8)

        # Short scarf tail resting on front-right chest with cream stripe accent
        st_p, st_n = solid_capsule(
            neck_c + np.array([0.09, -0.02, 0.155], dtype=np.float32),
            neck_c + np.array([0.13, -0.15, 0.175], dtype=np.float32),
            r0=0.042, r1=0.036, spacing=sp, flatten_z=0.55
        )
        tail_stripe = ((st_p[:, 1] > 0.068) & (st_p[:, 1] < 0.096)).astype(np.float32)
        st_col = mixcolor(SANTA_RED, SCARF_CREAM, tail_stripe * 0.90)
        wp, wn = to_world(st_p, st_n)
        self._add(wp, wn, st_col, mat=USAHANA_M, group=1, grow=0.20, jitter=1.6)

        # 6) Sky-Blue Torso, Cream Tail, Yellow & Lavender Arms, Seated Orange & Green Legs
        body_c = np.array([0.0, 0.04, 0.02], dtype=np.float32)
        b_p, b_n = fib_ellipsoid(body_c, (0.190, 0.165, 0.162), spacing=sp)
        wp, wn = to_world(b_p, b_n)
        self._add(wp, wn, USA_SKY, mat=USAHANA_M, group=1, grow=0.18, jitter=1.6)

        tail_p, tail_n = fib_ellipsoid(
            body_c + np.array([0.0, -0.03, -0.168], dtype=np.float32),
            (0.068, 0.064, 0.064), spacing=sp
        )
        wp, wn = to_world(tail_p, tail_n)
        self._add(wp, wn, USA_TAIL, mat=USAHANA_M, group=1, grow=0.18, jitter=1.5)

        al_p, al_n = solid_capsule(
            body_c + np.array([-0.140, 0.045, 0.03], dtype=np.float32),
            body_c + np.array([-0.290, -0.045, 0.11], dtype=np.float32),
            r0=0.064, r1=0.056, spacing=sp
        )
        wp, wn = to_world(al_p, al_n)
        self._add(wp, wn, USA_YELLOW, mat=USAHANA_M, group=1, grow=0.18, jitter=1.6)

        ar_p, ar_n = solid_capsule(
            body_c + np.array([0.140, 0.045, 0.03], dtype=np.float32),
            body_c + np.array([0.290, -0.045, 0.11], dtype=np.float32),
            r0=0.064, r1=0.056, spacing=sp
        )
        wp, wn = to_world(ar_p, ar_n)
        self._add(wp, wn, USA_PURPLE, mat=USAHANA_M, group=1, grow=0.18, jitter=1.6)

        ll_p, ll_n = solid_capsule(
            body_c + np.array([-0.088, -0.095, 0.08], dtype=np.float32),
            body_c + np.array([-0.130, -0.130, 0.28], dtype=np.float32),
            r0=0.078, r1=0.070, spacing=sp
        )
        wp, wn = to_world(ll_p, ll_n)
        self._add(wp, wn, USA_ORANGE, mat=USAHANA_M, group=1, grow=0.16, jitter=1.6)

        lr_p, lr_n = solid_capsule(
            body_c + np.array([0.088, -0.095, 0.08], dtype=np.float32),
            body_c + np.array([0.130, -0.130, 0.28], dtype=np.float32),
            r0=0.078, r1=0.070, spacing=sp
        )
        wp, wn = to_world(lr_p, lr_n)
        self._add(wp, wn, USA_GREEN, mat=USAHANA_M, group=1, grow=0.16, jitter=1.6)

    # --- 5. Gentle Falling Snowflakes & Warm Golden Stardust -----------------
    def build_atmosphere(self):
        # Soft falling snowflakes around the winter tree
        for _ in range(72):
            ang = float(self.rng.uniform(0.0, TAU))
            rad = float(self.rng.uniform(0.55, 1.48))
            y = float(self.rng.uniform(-1.30, 1.65))
            p = np.array([[rad * math.cos(ang), y, rad * math.sin(ang)]], dtype=np.float32)
            n = np.array([[0.0, 0.3, 0.95]], dtype=np.float32)
            self._add(p, n, SNOW_PURE, mat=SPARKLE_M, group=2, grow=float(self.rng.uniform(0.0, 1.0)), jitter=2.0)

        # Warm golden & pastel stardust floating gently upward
        dust_pal = [STAR_GOLD, FAIRY_WARM, USA_PINK, USA_SKY, USA_YELLOW]
        for _ in range(44):
            ang = float(self.rng.uniform(0.0, TAU))
            rad = float(self.rng.uniform(0.32, 1.24))
            y = float(self.rng.uniform(-1.10, 1.55))
            c = dust_pal[int(self.rng.integers(0, len(dust_pal)))]
            p = np.array([[rad * math.cos(ang), y, rad * math.sin(ang)]], dtype=np.float32)
            n = np.array([[0.0, 0.3, 0.95]], dtype=np.float32)
            self._add(p, n, c, mat=SPARKLE_M, group=3, grow=float(self.rng.uniform(0.0, 1.0)), jitter=1.5)

    def finalize(self):
        return {
            "count": int(sum(len(p) for p in self._pos)),
            "pos": np.concatenate(self._pos, axis=0).astype(np.float32),
            "nrm": np.concatenate(self._nrm, axis=0).astype(np.float32),
            "col": np.clip(np.concatenate(self._col, axis=0), 0.0, 255.0).astype(np.uint8),
            "mat": np.concatenate(self._mat, axis=0).astype(np.uint8),
            "grp": np.concatenate(self._grp, axis=0).astype(np.uint8),
            "grow": np.concatenate(self._grow, axis=0).astype(np.float32),
            "sparkle": np.concatenate(self._sparkle, axis=0).astype(np.float32),
        }


def cull_visible(scene, grid_w: int = 240, grid_h: int = 276, views: int = 18):
    pos = scene["pos"]
    grp = scene["grp"]
    keep = grp != 0  # Always keep Usahana + snowflakes + stardust intact
    idx0 = np.flatnonzero(grp == 0)
    bp = pos[idx0]

    cam_z = 6.9
    fov = 415.0 * (grid_w / 240.0)
    pitch = 0.16
    cp, sp_ang = math.cos(pitch), math.sin(pitch)
    total = grid_w * grid_h

    for k in range(views):
        ang = k * TAU / views
        ca, sa = math.cos(ang), math.sin(ang)
        x1 = bp[:, 0] * ca + bp[:, 2] * sa
        z1 = -bp[:, 0] * sa + bp[:, 2] * ca
        y1 = bp[:, 1]
        y2 = y1 * cp - z1 * sp_ang
        z2 = y1 * sp_ang + z1 * cp
        depth = cam_z - z2
        inv_z = 1.0 / np.maximum(depth, 0.8)
        sx = np.floor(grid_w * 0.50 + x1 * fov * inv_z).astype(np.int32)
        sy = np.floor(grid_h * 0.50 - (y2 - 0.14) * fov * inv_z).astype(np.int32)
        inside = (sx >= 0) & (sx < grid_w) & (sy >= 0) & (sy < grid_h)
        cell = np.where(inside, sy * grid_w + sx, 0)
        near = np.full(total, np.inf, dtype=np.float32)
        np.minimum.at(near, cell[inside], depth[inside])
        vis = inside & (depth <= near[cell] + 0.042)
        keep[idx0[vis]] = True

    idx = np.flatnonzero(keep)
    return {k: (int(idx.size) if k == "count" else v[idx]) for k, v in scene.items()}


def build_scene(seed: int = 2425, spacing: float = 0.0165, cull: bool = True):
    s = UsahanaChristmasScene(seed=seed, spacing=spacing)
    s.build_snow_base()
    s.build_tree()
    s.build_gifts()
    s.build_christmas_usahana()
    s.build_atmosphere()
    data = s.finalize()
    return cull_visible(data) if cull else data


def export_binary(out_path: str = "tree.bin", seed: int = 2425, spacing: float = 0.0165):
    scene = build_scene(seed=seed, spacing=spacing, cull=True)
    n = scene["count"]
    pos_scale = 3.0

    buf = np.empty((n, 16), dtype=np.uint8)
    pos_q = np.clip(np.rint(scene["pos"] / pos_scale * 32767.0), -32767, 32767).astype("<i2")
    buf[:, 0:6] = pos_q.view(np.uint8).reshape(n, 6)
    buf[:, 6] = np.clip(np.rint(scene["grow"] * 255.0), 0, 255).astype(np.uint8)
    buf[:, 7] = np.clip(np.rint((scene["sparkle"] % TAU) / TAU * 255.0), 0, 255).astype(np.uint8)

    nrm_q = np.clip(np.rint(scene["nrm"] * 127.0), -127, 127).astype(np.int8)
    buf[:, 8:11] = nrm_q.view(np.uint8).reshape(n, 3)
    buf[:, 11] = (scene["mat"].astype(np.uint8) & 0x0F) | ((scene["grp"].astype(np.uint8) & 0x0F) << 4)
    buf[:, 12:15] = scene["col"]
    buf[:, 15] = 255

    header = struct.pack("<IIfI", 0x54524545, n, pos_scale, 0)  # "TREE"
    with open(out_path, "wb") as fh:
        fh.write(header)
        fh.write(buf.tobytes())
    print(f"Exported {out_path}: {n:,} facets ({len(header) + buf.nbytes:,} bytes)")
    return scene


def render_preview_png(scene, yaw: float, out_path: str, grid_w: int = 240, grid_h: int = 276):
    from PIL import Image

    pos, nrm = scene["pos"], scene["nrm"]
    col = scene["col"].astype(np.float32)
    mat = scene["mat"]

    ca, sa = math.cos(yaw), math.sin(yaw)
    x1 = pos[:, 0] * ca + pos[:, 2] * sa
    z1 = -pos[:, 0] * sa + pos[:, 2] * ca
    y1 = pos[:, 1]
    nx1 = nrm[:, 0] * ca + nrm[:, 2] * sa
    nz1 = -nrm[:, 0] * sa + nrm[:, 2] * ca
    ny1 = nrm[:, 1]

    pitch = 0.16
    cp, sp = math.cos(pitch), math.sin(pitch)
    y2 = y1 * cp - z1 * sp
    z2 = y1 * sp + z1 * cp
    ny2 = ny1 * cp - nz1 * sp
    nz2 = ny1 * sp + nz1 * cp

    cam_z = 6.9
    fov = 415.0 * (grid_w / 240.0)
    depth = cam_z - z2
    inv_z = 1.0 / np.maximum(depth, 0.8)
    sx = np.floor(grid_w * 0.50 + x1 * fov * inv_z).astype(np.int32)
    sy = np.floor(grid_h * 0.50 - (y2 - 0.14) * fov * inv_z).astype(np.int32)

    inside = (sx >= 0) & (sx < grid_w) & (sy >= 0) & (sy < grid_h)
    sx, sy, depth = sx[inside], sy[inside], depth[inside]
    idx = np.flatnonzero(inside)

    lx, ly, lz = -0.45, 0.55, 0.70
    ndotl = np.clip(nx1[idx] * lx + ny2[idx] * ly + nz2[idx] * lz, 0.0, 1.0)
    is_glow = (mat[idx] == GLOW_M) | (mat[idx] == SPARKLE_M) | (mat[idx] == FACE_M)
    shade = np.where(is_glow, 1.05, 0.48 + 0.56 * ndotl)
    lit = np.clip(col[idx] * shade[:, None], 0.0, 255.0).astype(np.uint8)

    order = np.argsort(-depth)  # far-to-near
    img = np.full((grid_h, grid_w, 3), (12, 16, 30), dtype=np.uint8)
    img[sy[order], sx[order]] = lit[order]
    Image.fromarray(img).resize((grid_w * 2, grid_h * 2), Image.NEAREST).save(out_path)


if __name__ == "__main__":
    import argparse
    import os

    parser = argparse.ArgumentParser()
    parser.add_argument("--previews", action="store_true")
    args = parser.parse_args()

    scene = export_binary("tree.bin")
    if args.previews:
        os.makedirs("previews", exist_ok=True)
        for name, yaw in (("front", 0.0), ("side", 1.15), ("back", 3.14)):
            p = f"previews/tree_{name}.png"
            render_preview_png(scene, yaw, p)
            print("Saved", p)

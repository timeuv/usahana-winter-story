"""Procedural 3D Particle Morph Scene Generator — V3 (52,000 Lush Particles/Target).

Generates 6 iconic, unmistakably recognizable, THICK & VIBRANT 3D particle morph
targets with identical vertex count (N = 52,000 each) for smooth 60 FPS GPU morphing:
  0: Winter Galaxy & 3D Crescent Moon
  1: Thick Lush Blooming 3D Particle Rose (26 overlapping golden-angle petals)
  2: Glowing 3D Winter Lantern & Snow
  3: 3D Pastel Usahana Silhouette
  4: Thick Plump 3D Volumetric Heart (Newton-refined exact Taubin surface + inner core)
  5: Golden Christmas Spiral Vortex

Exports `morphs.bin` (~3.12 MB):
  Header (16 bytes, little-endian <IIIf):
    magic      = 0x4D525048 ("MRPH")
    numTargets = 6
    count      = 52000
    posScale   = 2.8
  Each target block (count * 10 bytes):
    int16[3] pos  (normalized to +-32767 via posScale)
    uint8[3] rgb  (0..255)
    uint8    seed (0..255, sparkle/phase/group hint)
"""

from __future__ import annotations

import math
import os
import struct
import numpy as np

TAU = 2.0 * math.pi
TARGET_COUNT = 52000
POS_SCALE = 2.8
MAGIC = 0x4D525048  # "MRPH"


def rot_xyz(rx=0.0, ry=0.0, rz=0.0):
    cx, sx = math.cos(rx), math.sin(rx)
    cy, sy = math.cos(ry), math.sin(ry)
    cz, sz = math.cos(rz), math.sin(rz)
    mx = np.array([[1, 0, 0], [0, cx, -sx], [0, sx, cx]], dtype=np.float32)
    my = np.array([[cy, 0, sy], [0, 1, 0], [-sy, 0, cy]], dtype=np.float32)
    mz = np.array([[cz, -sz, 0], [sz, cz, 0], [0, 0, 1]], dtype=np.float32)
    return (mz @ my @ mx).astype(np.float32)


def mix(a, b, t):
    a = np.asarray(a, dtype=np.float32)
    b = np.asarray(b, dtype=np.float32)
    t = np.asarray(t, dtype=np.float32)
    if t.ndim == 1 and a.ndim == 1:
        return a[None, :] + (b - a)[None, :] * t[:, None]
    if t.ndim == 1 and b.ndim == 1:
        return a + (b[None, :] - a) * t[:, None]
    if t.ndim == 1:
        return a + (b - a) * t[:, None]
    return a + (b - a) * t


def normalize_v(v):
    v = np.asarray(v, dtype=np.float32)
    return v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-8)


def fib_ellipsoid(n, center, radii, rot=None):
    rx, ry, rz = radii
    idx = np.arange(n, dtype=np.float32) + 0.5
    phi = np.arccos(np.clip(1.0 - 2.0 * idx / n, -1.0, 1.0))
    theta = idx * (math.pi * (1.0 + math.sqrt(5.0)))
    pts = np.stack([
        np.sin(phi) * np.cos(theta) * rx,
        np.cos(phi) * ry,
        np.sin(phi) * np.sin(theta) * rz,
    ], axis=-1)
    if rot is not None:
        pts = pts @ rot.T
    pts += np.asarray(center, dtype=np.float32)
    return pts.astype(np.float32)


def sample_capsule(rng, n, p0, p1, r0, r1=None, flatten_z=1.0, bend=(0.0, 0.0, 0.0)):
    p0 = np.asarray(p0, dtype=np.float32)
    p1 = np.asarray(p1, dtype=np.float32)
    if r1 is None:
        r1 = r0
    axis = p1 - p0
    length = float(np.linalg.norm(axis))
    up = axis / max(length, 1e-6)
    ref = np.array([0.0, 0.0, 1.0], dtype=np.float32)
    if abs(float(np.dot(up, ref))) > 0.92:
        ref = np.array([1.0, 0.0, 0.0], dtype=np.float32)
    right = normalize_v(np.cross(up, ref))
    fwd = normalize_v(np.cross(right, up))
    basis = np.stack([right, up, fwd], axis=0)

    n_cap = int(n * 0.14)
    n_shaft = n - 2 * n_cap

    t = rng.uniform(0.0, 1.0, size=n_shaft).astype(np.float32)
    th = rng.uniform(0.0, TAU, size=n_shaft).astype(np.float32)
    swell = 1.0 + 0.07 * np.sin(t * math.pi)
    rad = (r0 + (r1 - r0) * t) * swell
    loc = np.stack([rad * np.cos(th), t * length, rad * np.sin(th) * flatten_z], axis=-1)
    shaft = p0 + loc @ basis + (np.sin(t * math.pi)[:, None] * np.asarray(bend, dtype=np.float32)[None, :])

    c0 = fib_ellipsoid(n_cap, p0, (r0, r0, r0 * flatten_z), rot=basis.T)
    c1 = fib_ellipsoid(n_cap, p1, (r1, r1, r1 * flatten_z), rot=basis.T)
    return np.concatenate([shaft, c0, c1], axis=0).astype(np.float32)


def sample_segment(rng, n, p0, p1, radius=0.025):
    p0 = np.asarray(p0, dtype=np.float32)
    p1 = np.asarray(p1, dtype=np.float32)
    t = rng.uniform(0.0, 1.0, size=n).astype(np.float32)
    ang = rng.uniform(0.0, TAU, size=n).astype(np.float32)
    rad = radius * np.sqrt(rng.uniform(0.0, 1.0, size=n).astype(np.float32))
    axis = p1 - p0
    up = axis / max(float(np.linalg.norm(axis)), 1e-6)
    ref = np.array([0.0, 0.0, 1.0], dtype=np.float32)
    if abs(float(np.dot(up, ref))) > 0.92:
        ref = np.array([1.0, 0.0, 0.0], dtype=np.float32)
    u = normalize_v(np.cross(up, ref))
    v = normalize_v(np.cross(u, up))
    pts = (
        p0[None, :]
        + t[:, None] * axis[None, :]
        + (rad * np.cos(ang))[:, None] * u[None, :]
        + (rad * np.sin(ang))[:, None] * v[None, :]
    )
    return pts.astype(np.float32)


def finalize_target(pos, col, rng, n=TARGET_COUNT, sort_by_height=True):
    pos = np.asarray(pos, dtype=np.float32).reshape(-1, 3)
    col = np.clip(np.asarray(col, dtype=np.float32).reshape(-1, 3), 0.0, 255.0)
    cur = len(pos)
    if cur > n:
        pick = rng.choice(cur, size=n, replace=False)
        pos, col = pos[pick], col[pick]
    elif cur < n:
        extra = rng.choice(cur, size=n - cur, replace=True)
        pos = np.concatenate([
            pos,
            pos[extra] + rng.normal(0.0, 0.006, size=(n - cur, 3)).astype(np.float32),
        ], axis=0)
        col = np.concatenate([col, col[extra]], axis=0)

    if sort_by_height:
        ang = np.arctan2(pos[:, 2], pos[:, 0])
        y_q = np.floor((pos[:, 1] + 2.0) * 6.0)
        order = np.lexsort((ang, y_q))
        pos, col = pos[order], col[order]

    seed = rng.integers(0, 256, size=n, dtype=np.uint8)
    return pos.astype(np.float32), col.astype(np.uint8), seed


# --- Target 0: Winter Galaxy & 3D Crescent Moon (52,000 pts) -----------------
def build_moon_galaxy(rng):
    moon_c = np.array([-0.06, 0.34, 0.04], dtype=np.float32)
    moon_r = 0.72
    cut_dx, cut_dy, cut_r = 0.34, 0.12, 0.60

    moon_pts, moon_col = [], []
    gold_core = np.array([255, 246, 204], dtype=np.float32)
    gold_warm = np.array([255, 208, 114], dtype=np.float32)
    silver_rim = np.array([224, 236, 255], dtype=np.float32)

    need = 23000
    while sum(len(x) for x in moon_pts) < need:
        m = 32000
        x = rng.uniform(-moon_r, moon_r, size=m).astype(np.float32)
        y = rng.uniform(-moon_r, moon_r, size=m).astype(np.float32)
        r2 = x * x + y * y
        dc2 = (x - cut_dx) ** 2 + (y - cut_dy) ** 2
        ok = (r2 <= moon_r * moon_r) & (dc2 >= cut_r * cut_r)
        if np.any(ok):
            xo, yo = x[ok], y[ok]
            ro = np.sqrt(r2[ok])
            dco = np.sqrt(dc2[ok])
            edge_outer = np.clip(1.0 - (ro / moon_r) ** 2, 0.0, 1.0)
            edge_inner = np.clip((dco - cut_r) / 0.24, 0.0, 1.0)
            z_env = 0.27 * np.sqrt(edge_outer) * (0.45 + 0.55 * np.sqrt(edge_inner))
            sgn = np.where(rng.uniform(0.0, 1.0, size=len(xo)) < 0.5, 1.0, -1.0).astype(np.float32)
            shell = rng.uniform(0.0, 1.0, size=len(xo)).astype(np.float32) ** 0.30
            zo = sgn * z_env * shell
            p = np.stack([xo, yo, zo], axis=-1)
            c = mix(gold_core, gold_warm, np.clip((dco - cut_r) / 0.50, 0.0, 1.0) * 0.72)
            c = mix(c, silver_rim, np.clip((1.0 - edge_inner) * 0.45, 0.0, 0.34))
            moon_pts.append(p)
            moon_col.append(c)

    mp = np.concatenate(moon_pts, axis=0)[:need]
    mc = np.concatenate(moon_col, axis=0)[:need]
    moon_rot = rot_xyz(rx=0.10, ry=-0.16, rz=0.30)
    mp = mp @ moon_rot.T + moon_c[None, :]

    # Lush swirling winter galaxy disc
    n_gal = 20500
    arm = rng.integers(0, 3, size=n_gal)
    u = rng.uniform(0.0, 1.0, size=n_gal).astype(np.float32) ** 0.68
    r_gal = 0.16 + 1.38 * u
    theta = arm * (TAU / 3.0) + u * 4.4 + rng.normal(0.0, 0.23 + 0.10 * u, size=n_gal).astype(np.float32)
    yg = rng.normal(0.0, 0.042 * (1.0 - 0.55 * u) + 0.014, size=n_gal).astype(np.float32)
    gp = np.stack([r_gal * np.cos(theta), yg, r_gal * np.sin(theta)], axis=-1)
    gal_rot = rot_xyz(rx=0.46, ry=0.10, rz=-0.16)
    gp = gp @ gal_rot.T + np.array([0.0, -0.50, 0.0], dtype=np.float32)

    gal_core = np.array([255, 248, 224], dtype=np.float32)
    gal_ice = np.array([148, 206, 255], dtype=np.float32)
    gal_deep = np.array([112, 134, 232], dtype=np.float32)
    gc = mix(gal_core, gal_ice, np.clip(u * 1.15, 0.0, 1.0))
    gc = mix(gc, gal_deep, np.clip((u - 0.45) * 1.5, 0.0, 1.0))

    # Feathered aurora ribbon
    n_aur = 5000
    ta = np.clip(rng.normal(0.0, 0.55, size=n_aur).astype(np.float32), -1.2, 1.2)
    va = rng.uniform(0.0, 1.0, size=n_aur).astype(np.float32)
    ax = ta * 1.28
    taper = np.exp(-ta * ta * 1.15)
    ay = 0.24 + 0.48 * np.cos(ta * 1.25) + 0.10 * np.sin(ta * 3.2) + (va - 0.5) * 0.28 * taper
    az = -0.82 + 0.20 * np.sin(ta * 2.0)
    ap = np.stack([ax, ay, az], axis=-1)
    ac = mix(np.array([108, 228, 238]), np.array([236, 154, 232]), 0.5 + 0.5 * np.sin(ta * 2.1))
    ac = mix(ac, np.array([225, 248, 255]), (1.0 - np.abs(va - 0.5) * 2.0) * 0.35)

    # Crisp winter starfield halo
    n_st = TARGET_COUNT - need - n_gal - n_aur
    sv = normalize_v(rng.normal(size=(n_st, 3)).astype(np.float32))
    sr = rng.uniform(0.85, 1.58, size=n_st).astype(np.float32)
    sp = sv * sr[:, None]
    sc = mix(np.array([220, 236, 255]), np.array([255, 238, 178]), rng.uniform(0.0, 1.0, size=n_st).astype(np.float32))

    return finalize_target(
        np.concatenate([mp, gp, ap, sp], axis=0),
        np.concatenate([mc, gc, ac, sc], axis=0),
        rng,
    )


# --- Target 1: THICK LUSH Blooming 3D Particle Rose (52,000 pts) -------------
def build_rose(rng):
    petal_pts, petal_col = [], []
    golden = 2.39996323

    # Rich, velvety crimson -> vibrant rose -> blush -> pearl-white rim palette
    heart_c = np.array([196, 28, 88], dtype=np.float32)     # #C41C58 deep raspberry-crimson throat
    mid_c = np.array([246, 102, 158], dtype=np.float32)     # #F6669E vibrant rose pink
    outer_c = np.array([255, 168, 204], dtype=np.float32)   # rich blush petal body
    tip_c = np.array([255, 224, 236], dtype=np.float32)     # #FFE0EC luminous pearl-blush rim

    # 26 tightly packed overlapping curved petals (~39,000 pts total!)
    n_petals = 26
    pts_per_petal = 1480
    for i in range(n_petals):
        t = i / float(n_petals - 1)  # 0=inner velvet bud, 1=outer lush full bloom
        ang_c = i * golden

        tilt = 0.14 + 0.96 * (t ** 0.88)
        base_r = 0.035 + 0.30 * (t ** 1.04)
        w = 0.24 + 0.44 * (t ** 0.72)
        h = 0.40 + 0.50 * (t ** 0.70)

        # Stratified dense petal surface grid + slight jitter -> ZERO patchy gaps!
        n_u = 37
        n_v = pts_per_petal // n_u
        ug = np.linspace(-1.0, 1.0, n_u, dtype=np.float32)
        vg = np.linspace(0.0, 1.0, n_v, dtype=np.float32) ** 0.84
        u_m, v_m = np.meshgrid(ug, vg)
        u = u_m.ravel() + rng.uniform(-0.022, 0.022, size=n_u * n_v).astype(np.float32)
        v = np.clip(v_m.ravel() + rng.uniform(-0.014, 0.014, size=n_u * n_v).astype(np.float32), 0.0, 1.0)
        u = np.clip(u, -1.0, 1.0)

        # Rounded lush velvet rose petal contour
        width_env = (np.sin(np.clip(v, 0.0, 1.0) * math.pi * 0.93) ** 0.52) * (0.72 + 0.32 * v)
        px = u * w * width_env
        # Sculpted cupped bowl + delicate rolled velvet lip at outer edge
        lip_curl = 0.125 * (t + 0.28) * (np.maximum(v - 0.58, 0.0) / 0.42) ** 1.95
        cup_z = -0.175 * (1.0 - t * 0.28) * (1.0 - u * u) * np.sin(v * math.pi * 0.92) + lip_curl
        py = v * h

        loc = np.stack([px, py, cup_z + base_r], axis=-1)
        rm = rot_xyz(rx=tilt, ry=ang_c)
        wp = loc @ rm.T
        wp[:, 1] -= 0.14 * (1.0 - t)
        petal_pts.append(wp)

        # Velvety depth shading inside each petal (deeper crimson at base, pearl rim on edge!)
        c = mix(heart_c, mid_c, np.clip(t * 1.25 + v * 0.25, 0.0, 1.0))
        c = mix(c, outer_c, np.clip((t - 0.38) * 1.60, 0.0, 1.0))
        c = mix(c, tip_c, np.clip((v - 0.72) * 3.1, 0.0, 1.0) * (0.48 + 0.52 * t))
        # Subtle petal base darkening for lush 3D sculptural separation between layers!
        petal_ao = 0.76 + 0.28 * np.clip(v * 1.35, 0.0, 1.0)
        petal_col.append(np.clip(c * petal_ao[:, None], 0.0, 255.0))

    rp = np.concatenate(petal_pts, axis=0)
    rc = np.concatenate(petal_col, axis=0)

    # Tilt forward heroically so layered crimson spiral heart & thick petals shine!
    bloom_rot = rot_xyz(rx=0.62, ry=0.14, rz=-0.08)
    rp = rp @ bloom_rot.T + np.array([0.0, 0.34, 0.08], dtype=np.float32)

    # Botanical sepal calyx cradling the blossom base (2,100 pts)
    n_sep = 2100
    sp_a = rng.integers(0, 5, size=n_sep) * (TAU / 5.0) + 0.2
    sv = rng.uniform(0.0, 1.0, size=n_sep).astype(np.float32)
    su = rng.uniform(-1.0, 1.0, size=n_sep).astype(np.float32) * (1.0 - sv * 0.78) * 0.14
    sr = 0.08 + 0.38 * sv
    sy = -0.02 - 0.14 * np.sin(sv * math.pi * 0.8) + 0.02 * sv
    sep_p = np.stack([
        sr * np.cos(sp_a) - su * np.sin(sp_a),
        sy,
        sr * np.sin(sp_a) + su * np.cos(sp_a),
    ], axis=-1) @ bloom_rot.T + np.array([0.0, 0.22, 0.0], dtype=np.float32)
    emerald_dark = np.array([28, 108, 62], dtype=np.float32)
    emerald_mid = np.array([56, 152, 88], dtype=np.float32)
    emerald_lit = np.array([104, 202, 122], dtype=np.float32)
    sep_c = mix(emerald_dark, emerald_lit, sv * 0.78)

    # Thick solid curved emerald stem (4,800 pts)
    n_stem = 4800
    n_ax, n_th = 160, n_stem // 160
    tg = np.linspace(0.0, 1.0, n_ax, dtype=np.float32)
    thg = np.linspace(0.0, TAU, n_th, endpoint=False, dtype=np.float32)
    st_m, sa_m = np.meshgrid(tg, thg)
    st, sa = st_m.ravel(), sa_m.ravel()
    srad = 0.062 + 0.014 * (1.0 - st)
    sx = -0.045 * np.sin(st * math.pi * 1.1) + srad * np.cos(sa)
    sy_s = 0.16 - st * 1.50
    sz = -0.075 * np.sin(st * math.pi * 0.85) + srad * np.sin(sa)
    stem_p = np.stack([sx, sy_s, sz], axis=-1)
    stem_c = mix(emerald_dark, emerald_lit, 0.32 + 0.48 * (0.5 + 0.5 * np.cos(sa - 0.6)))

    # 3 full lush curved veined emerald rose leaves (4,800 pts)
    leaf_pts, leaf_col = [], []
    leaf_specs = [
        (np.array([-0.03, -0.40, -0.02]), rot_xyz(rx=0.22, ry=0.26, rz=0.95), 0.66, 0.28),
        (np.array([ 0.02, -0.72,  0.00]), rot_xyz(rx=0.26, ry=-0.22, rz=-0.90), 0.60, 0.26),
        (np.array([-0.02, -0.98,  0.06]), rot_xyz(rx=0.40, ry=0.48, rz=0.78), 0.48, 0.21),
    ]
    for origin, lrot, llen, lwid in leaf_specs:
        nu_l, nv_l = 40, 40
        lu, lv = np.meshgrid(
            np.linspace(-1.0, 1.0, nu_l, dtype=np.float32),
            np.linspace(0.0, 1.0, nv_l, dtype=np.float32),
        )
        u, v = lu.ravel(), lv.ravel()
        env = (np.maximum(np.sin(v * math.pi), 0.0) ** 0.68) * (1.0 - 0.12 * v)
        lx = u * lwid * env
        ly = v * llen
        lz = -0.065 * (u * u) + 0.055 * np.sin(v * math.pi)
        lp = np.stack([lx, ly, lz], axis=-1) @ lrot.T + origin[None, :]
        vein = np.exp(-np.abs(u) * 10.0) * 0.35
        lc = mix(emerald_dark, emerald_mid, 0.35 + 0.55 * v)
        lc = mix(lc, emerald_lit, np.clip(vein + 0.45 * (1.0 - np.abs(u)) * v, 0.0, 1.0))
        leaf_pts.append(lp)
        leaf_col.append(lc)

    # Gentle elliptical golden-rose stardust halo framed cleanly behind the blossom
    cur_n = len(rp) + len(sep_p) + len(stem_p) + sum(len(x) for x in leaf_pts)
    n_dust = TARGET_COUNT - cur_n
    da_d = rng.uniform(0.0, TAU, size=n_dust).astype(np.float32)
    dr_d = rng.uniform(1.06, 1.56, size=n_dust).astype(np.float32)
    dp = np.stack([
        dr_d * np.cos(da_d),
        dr_d * np.sin(da_d) * 0.92 + 0.04,
        rng.normal(-0.58, 0.22, size=n_dust).astype(np.float32),
    ], axis=-1)
    dc = mix(np.array([255, 224, 238]), np.array([255, 226, 152]), rng.uniform(0.0, 1.0, size=n_dust).astype(np.float32))

    return finalize_target(
        np.concatenate([rp, sep_p, stem_p, *leaf_pts, dp], axis=0),
        np.concatenate([rc, sep_c, stem_c, *leaf_col, dc], axis=0),
        rng,
    )


# --- Target 2: Glowing 3D Winter Lantern & Snow (52,000 pts) -----------------
def build_lantern(rng):
    bronze_dark = np.array([112, 74, 54], dtype=np.float32)
    bronze_gold = np.array([222, 174, 112], dtype=np.float32)
    amber_glass = np.array([255, 206, 118], dtype=np.float32)
    flame_core = np.array([255, 252, 224], dtype=np.float32)
    flame_outer = np.array([255, 156, 52], dtype=np.float32)

    pts, cols = [], []

    # Flame core
    nf = 11200
    fv = rng.uniform(0.0, 1.0, size=nf).astype(np.float32)
    fa = rng.uniform(0.0, TAU, size=nf).astype(np.float32)
    fr_env = (np.sin(fv * math.pi) ** 0.72) * (1.0 - 0.55 * fv) * 0.25
    fr = fr_env * (rng.uniform(0.0, 1.0, size=nf).astype(np.float32) ** 0.42)
    fp = np.stack([fr * np.cos(fa), -0.34 + fv * 0.74, fr * np.sin(fa)], axis=-1)
    fc = mix(flame_core, flame_outer, np.clip(fr / 0.22 * 0.8 + fv * 0.35, 0.0, 1.0))
    pts.append(fp); cols.append(fc)

    # Wax candle pillar
    nc = 2600
    cv = rng.uniform(0.0, 1.0, size=nc).astype(np.float32)
    ca = rng.uniform(0.0, TAU, size=nc).astype(np.float32)
    cp = np.stack([0.135 * np.cos(ca), -0.78 + cv * 0.46, 0.135 * np.sin(ca)], axis=-1)
    cc = mix(np.array([248, 230, 200]), np.array([255, 206, 132]), cv * 0.55)
    pts.append(cp); cols.append(cc)

    # Warm amber hexagonal glass
    n_sides = 6
    n_pane = 15200
    side_idx = rng.integers(0, n_sides, size=n_pane)
    pv = rng.uniform(0.0, 1.0, size=n_pane).astype(np.float32)
    pu = rng.uniform(-1.0, 1.0, size=n_pane).astype(np.float32)
    r_bot, r_top = 0.46, 0.56
    rad_p = r_bot + (r_top - r_bot) * pv
    a0 = side_idx * (TAU / n_sides)
    a1 = (side_idx + 1) * (TAU / n_sides)
    v0 = np.stack([rad_p * np.cos(a0), -0.78 + pv * 1.18, rad_p * np.sin(a0)], axis=-1)
    v1 = np.stack([rad_p * np.cos(a1), -0.78 + pv * 1.18, rad_p * np.sin(a1)], axis=-1)
    t_u = (pu * 0.5 + 0.5)[:, None]
    gp = v0 * (1.0 - t_u) + v1 * t_u
    dist_flame = np.abs(gp[:, 1] - (-0.02))
    gc = mix(np.array([255, 232, 162]), amber_glass, np.clip(dist_flame * 1.35 + np.abs(pu) * 0.35, 0.0, 1.0))
    pts.append(gp); cols.append(gc)

    # Thick bronze/gold architectural frame
    frame_seg = []
    for s in range(n_sides):
        a = s * TAU / n_sides
        an = (s + 1) * TAU / n_sides
        p0 = (r_bot * math.cos(a), -0.78, r_bot * math.sin(a))
        p1 = (r_top * math.cos(a),  0.40, r_top * math.sin(a))
        frame_seg.append(sample_segment(rng, 700, p0, p1, radius=0.032))
        frame_seg.append(sample_segment(rng, 380, p0, (r_bot * math.cos(an), -0.78, r_bot * math.sin(an)), radius=0.036))
        frame_seg.append(sample_segment(rng, 400, p1, (r_top * math.cos(an),  0.40, r_top * math.sin(an)), radius=0.040))
        frame_seg.append(sample_segment(rng, 380, p1, (0.28 * math.cos(a), 0.72, 0.28 * math.sin(a)), radius=0.032))
        frame_seg.append(sample_segment(rng, 320, p0, (0.54 * math.cos(a), -0.92, 0.54 * math.sin(a)), radius=0.038))

    fp_all = np.concatenate(frame_seg, axis=0)
    fc_all = mix(bronze_dark, bronze_gold, np.clip((fp_all[:, 1] + 0.92) / 1.8, 0.25, 0.94))
    pts.append(fp_all); cols.append(fc_all)

    # Chimney cap & hanging ring
    n_cap = 2100
    cv2 = rng.uniform(0.0, 1.0, size=n_cap).astype(np.float32)
    ca2 = rng.uniform(0.0, TAU, size=n_cap).astype(np.float32)
    cr2 = 0.28 * (1.0 - 0.55 * cv2)
    cap_p = np.stack([cr2 * np.cos(ca2), 0.70 + cv2 * 0.22, cr2 * np.sin(ca2)], axis=-1)
    cap_c = mix(bronze_dark, bronze_gold, 0.55 + 0.35 * cv2)
    pts.append(cap_p); cols.append(cap_c)

    n_ring = 1100
    ra = rng.uniform(0.0, TAU, size=n_ring).astype(np.float32)
    rt = rng.uniform(0.0, TAU, size=n_ring).astype(np.float32)
    ring_p = np.stack([
        (0.18 + 0.030 * np.cos(rt)) * np.cos(ra),
        1.08 + (0.18 + 0.030 * np.cos(rt)) * np.sin(ra),
        0.030 * np.sin(rt),
    ], axis=-1)
    pts.append(ring_p); cols.append(np.repeat(bronze_gold[None, :], n_ring, axis=0))

    # Gentle swirling snowflakes
    cur_n = sum(len(x) for x in pts)
    n_snow = TARGET_COUNT - cur_n
    sa = rng.uniform(0.0, TAU, size=n_snow).astype(np.float32)
    sr = rng.uniform(0.76, 1.62, size=n_snow).astype(np.float32)
    sy = rng.uniform(-1.25, 1.40, size=n_snow).astype(np.float32)
    sp = np.stack([sr * np.cos(sa), sy, sr * np.sin(sa)], axis=-1)
    sc = mix(np.array([224, 240, 255]), np.array([255, 242, 198]), rng.uniform(0.0, 0.5, size=n_snow).astype(np.float32))
    pts.append(sp); cols.append(sc)

    return finalize_target(np.concatenate(pts, axis=0), np.concatenate(cols, axis=0), rng)


# --- Target 3: 3D Pastel Usahana Silhouette (52,000 pts) ---------------------
def build_usahana(rng):
    USA_CREAM = np.array([255, 248, 202], dtype=np.float32)
    USA_BLUE = np.array([0, 134, 224], dtype=np.float32)
    USA_PINK = np.array([244, 72, 140], dtype=np.float32)
    USA_ORANGE = np.array([252, 148, 18], dtype=np.float32)
    USA_YELLOW = np.array([255, 232, 58], dtype=np.float32)
    USA_SKY = np.array([108, 206, 252], dtype=np.float32)
    USA_PURPLE = np.array([168, 148, 214], dtype=np.float32)
    USA_GREEN = np.array([88, 196, 102], dtype=np.float32)
    USA_TAIL = np.array([255, 250, 230], dtype=np.float32)

    pts, cols = [], []

    def add(p, c):
        pts.append(p)
        cols.append(np.repeat(c[None, :], len(p), axis=0) if c.ndim == 1 else c)

    sc = 1.68
    head_c = np.array([0.0, 0.34, 0.0], dtype=np.float32) * sc
    head_r = (0.36 * sc, 0.285 * sc, 0.26 * sc)

    add(fib_ellipsoid(13600, head_c, head_r), USA_CREAM)

    def face_patch(fx, fy, relief=0.026):
        rx, ry, rz = head_r
        ok = (fx / rx) ** 2 + (fy / ry) ** 2 < 0.92
        fx, fy = fx[ok], fy[ok]
        fz = rz * np.sqrt(np.maximum(1.0 - (fx / rx) ** 2 - (fy / ry) ** 2, 0.0))
        nrm = normalize_v(np.stack([fx / rx, fy / ry, fz / rz], axis=-1))
        return head_c[None, :] + np.stack([fx, fy, fz], axis=-1) + nrm * relief

    for ex in (-0.15 * sc, 0.15 * sc):
        ea = rng.uniform(0.0, TAU, size=900).astype(np.float32)
        er = np.sqrt(rng.uniform(0.0, 1.0, size=900).astype(np.float32))
        add(face_patch(ex + er * np.cos(ea) * 0.039 * sc, -0.012 * sc + er * np.sin(ea) * 0.064 * sc, 0.025), USA_BLUE)

    na = rng.uniform(0.0, TAU, size=420).astype(np.float32)
    nr = np.sqrt(rng.uniform(0.0, 1.0, size=420).astype(np.float32))
    add(face_patch(nr * np.cos(na) * 0.028 * sc, -0.028 * sc + nr * np.sin(na) * 0.020 * sc, 0.027), USA_PINK)

    wt = rng.uniform(-1.0, 1.0, size=1000).astype(np.float32)
    wx = wt * 0.066 * sc + rng.normal(0.0, 0.007, size=1000).astype(np.float32)
    wy = (-0.072 - 0.032 * np.abs(np.sin(wt * math.pi))) * sc + rng.normal(0.0, 0.007, size=1000).astype(np.float32)
    add(face_patch(wx, wy, 0.027), USA_PINK)
    bt = rng.uniform(0.0, 1.0, size=160).astype(np.float32)
    add(face_patch(rng.normal(0.0, 0.005, size=160).astype(np.float32), (-0.044 - 0.028 * bt) * sc, 0.027), USA_PINK)

    add(sample_capsule(
        rng, 5200,
        head_c + np.array([-0.34, 0.09, -0.01]) * sc,
        head_c + np.array([-0.72, -0.02, -0.03]) * sc,
        r0=0.088 * sc, r1=0.102 * sc, flatten_z=0.58, bend=(0.0, 0.055, 0.0),
    ), USA_BLUE)
    add(sample_capsule(
        rng, 5200,
        head_c + np.array([0.27, 0.18, -0.01]) * sc,
        head_c + np.array([0.55, 0.50, -0.03]) * sc,
        r0=0.086 * sc, r1=0.100 * sc, flatten_z=0.58, bend=(-0.030, 0.025, 0.0),
    ), USA_PINK)

    fl_c = head_c + np.array([0.255, 0.185, 0.165]) * sc
    fl_rot = rot_xyz(rx=-0.26, ry=0.38, rz=-0.10)
    for k in range(5):
        a = k * TAU / 5.0 + 0.18
        off = np.array([0.080 * math.cos(a), 0.080 * math.sin(a), 0.0], dtype=np.float32) * sc
        add(fib_ellipsoid(820, fl_c + off @ fl_rot.T, (0.056 * sc, 0.056 * sc, 0.038 * sc), rot=fl_rot), USA_ORANGE)
    ht = rng.uniform(0.0, TAU, size=900).astype(np.float32)
    hr = np.sqrt(rng.uniform(0.0, 1.0, size=900).astype(np.float32)) * 0.0040 * sc
    hx = hr * (16.0 * np.sin(ht) ** 3)
    hy = hr * (13.0 * np.cos(ht) - 5.0 * np.cos(2.0 * ht) - 2.0 * np.cos(3.0 * ht) - np.cos(4.0 * ht))
    add(fl_c[None, :] + np.stack([hx, hy, np.full_like(hx, 0.048 * sc)], axis=-1) @ fl_rot.T, USA_YELLOW)

    body_c = np.array([0.0, -0.09, 0.0], dtype=np.float32) * sc
    add(fib_ellipsoid(6600, body_c, (0.22 * sc, 0.20 * sc, 0.18 * sc)), USA_SKY)
    add(fib_ellipsoid(700, body_c + np.array([0.0, -0.04, -0.22]) * sc, (0.068 * sc, 0.064 * sc, 0.064 * sc)), USA_TAIL)

    add(sample_capsule(rng, 2500, body_c + np.array([-0.21, 0.04, 0.02]) * sc, body_c + np.array([-0.37, -0.09, 0.10]) * sc, 0.070 * sc, 0.060 * sc), USA_YELLOW)
    add(sample_capsule(rng, 2500, body_c + np.array([ 0.21, 0.04, 0.02]) * sc, body_c + np.array([ 0.37, -0.09, 0.10]) * sc, 0.070 * sc, 0.060 * sc), USA_PURPLE)
    add(sample_capsule(rng, 2800, body_c + np.array([-0.12, -0.17, 0.08]) * sc, body_c + np.array([-0.17, -0.26, 0.28]) * sc, 0.084 * sc, 0.076 * sc), USA_ORANGE)
    add(sample_capsule(rng, 2800, body_c + np.array([ 0.12, -0.17, 0.08]) * sc, body_c + np.array([ 0.17, -0.26, 0.28]) * sc, 0.084 * sc, 0.076 * sc), USA_GREEN)

    cur_n = sum(len(x) for x in pts)
    n_halo = TARGET_COUNT - cur_n
    ha = rng.uniform(0.0, TAU, size=n_halo).astype(np.float32)
    hr_h = rng.uniform(0.95, 1.50, size=n_halo).astype(np.float32)
    hp = np.stack([hr_h * np.cos(ha), hr_h * np.sin(ha) * 0.85 + 0.18, rng.normal(-0.48, 0.14, size=n_halo).astype(np.float32)], axis=-1)
    hc = mix(np.array([255, 232, 156]), np.array([255, 198, 224]), rng.uniform(0.0, 1.0, size=n_halo).astype(np.float32))
    add(hp, hc)

    p_all = np.concatenate(pts, axis=0)
    p_all[:, 1] -= 0.12
    return finalize_target(p_all, np.concatenate(cols, axis=0), rng)


# --- Target 4: THICK PLUMP 3D Volumetric Heart (52,000 pts) ------------------
def _taubin_f_and_grad(p):
    x, y, z = p[:, 0], p[:, 1], p[:, 2]
    q = x * x + 2.25 * z * z + y * y - 1.0
    y2 = y * y
    y3 = y2 * y
    xz = x * x + 0.1125 * z * z
    f = q * q * q - xz * y3
    dfdx = 6.0 * q * q * x - 2.0 * x * y3
    dfdy = 6.0 * q * q * y - 3.0 * xz * y2
    dfdz = 13.5 * q * q * z - 0.225 * z * y3
    grad = np.stack([dfdx, dfdy, dfdz], axis=-1)
    return f, grad


def build_heart(rng):
    # Lush saturated ruby-rose -> glowing coral-pink -> pearly blush rim!
    ruby_rose = np.array([220, 34, 106], dtype=np.float32)     # #DC226A
    coral_pink = np.array([255, 116, 166], dtype=np.float32)    # #FF74A6
    pearl_rim = np.array([255, 226, 240], dtype=np.float32)     # #FFE2F0
    gold_core = np.array([255, 222, 164], dtype=np.float32)     # warm rose-gold inner heart

    # 1) 74% (~38,500 pts): Razor-smooth Fibonacci-sampled 3D plump Valentine Heart!
    # Zero radial lines, zero rings, zero pinch crease — silky porcelain velvet!
    n_half = 19250
    idx = np.arange(n_half, dtype=np.float32) + 0.5
    s_f = np.sqrt(idx / n_half)
    t_f = (idx * 2.39996323) % TAU
    t = np.concatenate([t_f, t_f], axis=0)
    s = np.concatenate([s_f, s_f], axis=0)
    sgn = np.concatenate([np.ones(n_half, dtype=np.float32), -np.ones(n_half, dtype=np.float32)], axis=0)
    hx = (16.0 * np.sin(t) ** 3) * (1.16 / 16.0)
    hy = (13.0 * np.cos(t) - 5.0 * np.cos(2.0 * t) - 2.0 * np.cos(3.0 * t) - np.cos(4.0 * t)) * (1.16 / 16.0) + 0.16
    # Slight plumpness modulation so heart feels lushly sculpted
    px = hx * s
    py = hy * s + 0.06 * (1.0 - s)
    pz = sgn * 0.62 * np.sqrt(np.maximum(1.0 - s * s, 0.0)) * (0.92 + 0.08 * np.cos(t))
    shell_p = np.stack([px, py, pz], axis=-1).astype(np.float32)

    # Smooth analytic outward normal for gorgeous 3D lighting
    nx = hx * s * 0.85
    ny = (hy * s - 0.08) * 0.85
    nz = sgn * np.maximum(np.sqrt(np.maximum(1.0 - s * s, 0.0)), 0.18) * 1.15
    snrm = normalize_v(np.stack([nx, ny, nz], axis=-1))
    ldir = normalize_v(np.array([-0.36, 0.58, 0.72], dtype=np.float32))
    ndotl = np.clip(snrm @ ldir, 0.0, 1.0)
    fresnel = np.clip(1.0 - np.abs(snrm[:, 2]), 0.0, 1.0) ** 1.7

    up_t = np.clip((shell_p[:, 1] + 1.05) / 2.20, 0.0, 1.0)
    shell_c = mix(ruby_rose, coral_pink, np.clip(0.26 + up_t * 0.48 + ndotl * 0.36, 0.0, 1.0))
    shell_c = mix(shell_c, pearl_rim, np.clip((ndotl ** 2.4) * 0.56 + fresnel * 0.36, 0.0, 0.78))
    shade = 0.78 + 0.28 * ndotl
    shell_c = np.clip(shell_c * shade[:, None], 0.0, 255.0)

    # 2) 20% (~10,400 pts): Radiant warm rose-gold inner heart core tucked cleanly inside
    n_core = 10400
    pick_c = rng.choice(len(shell_p), size=n_core, replace=False)
    sc_c = rng.uniform(0.22, 0.62, size=n_core).astype(np.float32)
    core_p = shell_p[pick_c] * sc_c[:, None]
    core_c = mix(np.array([255, 246, 212], dtype=np.float32), gold_core, (sc_c - 0.22) / 0.40)

    # 3) 6% (~3,100 pts): Soft orbiting golden stardust framed gracefully around/behind heart
    n_dust = TARGET_COUNT - len(shell_p) - n_core
    da_d = rng.uniform(0.0, TAU, size=n_dust).astype(np.float32)
    dr_d = rng.uniform(1.18, 1.58, size=n_dust).astype(np.float32)
    dust_p = np.stack([
        dr_d * np.cos(da_d),
        dr_d * np.sin(da_d) * 0.92 + 0.04,
        rng.normal(-0.45, 0.28, size=n_dust).astype(np.float32),
    ], axis=-1)
    dust_c = mix(pearl_rim, np.array([255, 224, 146], dtype=np.float32), rng.uniform(0.0, 1.0, size=n_dust).astype(np.float32))

    return finalize_target(
        np.concatenate([shell_p, core_p, dust_p], axis=0),
        np.concatenate([shell_c, core_c, dust_c], axis=0),
        rng,
    )


# --- Target 5: Golden Christmas Spiral Vortex (52,000 pts) -------------------
def build_vortex(rng):
    gold_bright = np.array([255, 246, 198], dtype=np.float32)
    gold_rich = np.array([255, 206, 98], dtype=np.float32)
    amber = np.array([246, 152, 72], dtype=np.float32)
    pastel_pal = np.array([
        [255, 166, 206],
        [136, 214, 255],
        [208, 182, 255],
        [255, 240, 134],
    ], dtype=np.float32)

    pts, cols = [], []

    n_hel = 36500
    u = rng.uniform(0.0, 1.0, size=n_hel).astype(np.float32) ** 0.85
    strand = rng.integers(0, 3, size=n_hel)
    r_cone = 1.24 * ((1.0 - u) ** 0.88) + 0.05
    ang = u * TAU * 5.2 + strand * (TAU / 3.0) + rng.normal(0.0, 0.14, size=n_hel).astype(np.float32)
    rad = r_cone + rng.normal(0.0, 0.055 * (1.0 - 0.5 * u) + 0.012, size=n_hel).astype(np.float32)
    y = -1.32 + u * 2.58 + rng.normal(0.0, 0.028, size=n_hel).astype(np.float32)
    hp = np.stack([rad * np.cos(ang), y, rad * np.sin(ang)], axis=-1)
    hc = mix(amber, gold_rich, np.clip(u * 1.15, 0.0, 1.0))
    hc = mix(hc, gold_bright, np.clip((u - 0.52) * 1.6, 0.0, 1.0))
    is_orn = rng.uniform(0.0, 1.0, size=n_hel) < 0.09
    hc[is_orn] = pastel_pal[rng.integers(0, len(pastel_pal), size=int(is_orn.sum()))]
    pts.append(hp); cols.append(hc)

    # Thick radiant 5-pointed star crown
    star_c = np.array([0.0, 1.40, 0.0], dtype=np.float32)
    r_out, r_in, depth = 0.35, 0.15, 0.115
    verts = []
    for i in range(10):
        a = math.pi * 0.5 + i * TAU / 10.0
        r = r_out if i % 2 == 0 else r_in
        verts.append(np.array([r * math.cos(a), r * math.sin(a), 0.0], dtype=np.float32))
    sp_l, sc_l = [], []
    per_tri = 420
    for side in (1.0, -1.0):
        apex = np.array([0.0, 0.0, side * depth], dtype=np.float32)
        for i in range(10):
            v0, v1 = verts[i], verts[(i + 1) % 10]
            u1 = rng.uniform(0.0, 1.0, size=per_tri).astype(np.float32)
            u2 = rng.uniform(0.0, 1.0, size=per_tri).astype(np.float32)
            flip = (u1 + u2) > 1.0
            u1[flip] = 1.0 - u1[flip]
            u2[flip] = 1.0 - u2[flip]
            u0 = 1.0 - u1 - u2
            tri_p = star_c[None, :] + u0[:, None] * apex[None, :] + u1[:, None] * v0[None, :] + u2[:, None] * v1[None, :]
            tri_c = mix(gold_rich, np.array([255, 252, 224]), u0 * 0.85)
            sp_l.append(tri_p); sc_l.append(tri_c)
    pts.append(np.concatenate(sp_l, axis=0))
    cols.append(np.concatenate(sc_l, axis=0))

    cur_n = sum(len(x) for x in pts)
    n_d = TARGET_COUNT - cur_n
    du = rng.uniform(0.0, 1.0, size=n_d).astype(np.float32)
    da = rng.uniform(0.0, TAU, size=n_d).astype(np.float32)
    dr = (1.48 * (1.0 - 0.65 * du)) + rng.uniform(-0.20, 0.35, size=n_d).astype(np.float32)
    dp = np.stack([dr * np.cos(da), -1.30 + du * 2.85, dr * np.sin(da)], axis=-1)
    dc = mix(gold_rich, gold_bright, du)
    pts.append(dp); cols.append(dc)

    return finalize_target(np.concatenate(pts, axis=0), np.concatenate(cols, axis=0), rng)


def render_preview(pos, col, out_path, yaw=0.0, size=320, solid=False):
    from PIL import Image
    ca, sa = math.cos(yaw), math.sin(yaw)
    x1 = pos[:, 0] * ca + pos[:, 2] * sa
    z1 = -pos[:, 0] * sa + pos[:, 2] * ca
    y1 = pos[:, 1]
    depth = 5.4 - z1
    inv_z = 1.0 / np.maximum(depth, 0.8)
    fov = 490.0 * (size / 320.0)
    sx = np.rint(size * 0.5 + x1 * fov * inv_z).astype(np.int32)
    sy = np.rint(size * 0.5 - y1 * fov * inv_z).astype(np.int32)
    ok = (sx >= 2) & (sx < size - 2) & (sy >= 2) & (sy < size - 2)
    sx, sy, depth, c = sx[ok], sy[ok], depth[ok], col[ok].astype(np.float32)

    img = np.full((size, size, 3), (12, 16, 34), dtype=np.float32)
    order = np.argsort(-depth)
    sx, sy, c = sx[order], sy[order], c[order]
    if solid:
        for dx, dy in ((0, 0), (-1, 0), (1, 0), (0, -1), (0, 1)):
            img[sy + dy, sx + dx] = np.clip(c, 0.0, 255.0)
    else:
        for dx, dy, w in ((0, 0, 0.72), (-1, 0, 0.16), (1, 0, 0.16), (0, -1, 0.16), (0, 1, 0.16)):
            img[sy + dy, sx + dx] = np.clip(img[sy + dy, sx + dx] * (1.0 - w * 0.45) + c * w, 0.0, 255.0)
    Image.fromarray(img.astype(np.uint8)).save(out_path)


def export_morphs(out_path="morphs.bin", previews=False):
    rng = np.random.default_rng(20251224)
    builders = [
        ("0_moon_galaxy", build_moon_galaxy, False),
        ("1_rose", build_rose, True),
        ("2_lantern", build_lantern, False),
        ("3_usahana", build_usahana, True),
        ("4_heart", build_heart, True),
        ("5_vortex", build_vortex, False),
    ]

    header = struct.pack("<IIIf", MAGIC, len(builders), TARGET_COUNT, POS_SCALE)
    chunks = [header]

    if previews:
        os.makedirs("previews", exist_ok=True)

    for name, fn, is_solid in builders:
        pos, col, seed = fn(rng)
        assert pos.shape == (TARGET_COUNT, 3), (name, pos.shape)
        assert col.shape == (TARGET_COUNT, 3), (name, col.shape)
        assert np.isfinite(pos).all(), f"Non-finite pos in {name}"

        buf = np.empty((TARGET_COUNT, 10), dtype=np.uint8)
        pos_q = np.clip(np.rint(pos / POS_SCALE * 32767.0), -32767, 32767).astype("<i2")
        buf[:, 0:6] = pos_q.view(np.uint8).reshape(TARGET_COUNT, 6)
        buf[:, 6:9] = col
        buf[:, 9] = seed
        chunks.append(buf.tobytes())
        print(f"Built {name}: {TARGET_COUNT:,} pts  bbox=[{pos.min(0).round(2)} .. {pos.max(0).round(2)}]")

        if previews and name in ("1_rose", "4_heart", "3_usahana"):
            p = f"previews/v3_{name}.png"
            render_preview(pos, col, p, yaw=0.0, solid=is_solid)
            print("  Saved", p)

    blob = b"".join(chunks)
    with open(out_path, "wb") as fh:
        fh.write(blob)
    print(f"Exported {out_path}: {len(builders)} targets x {TARGET_COUNT:,} = {len(blob):,} bytes ({len(blob)/1e6:.2f} MB)")


if __name__ == "__main__":
    import argparse
    parser = argparse.ArgumentParser()
    parser.add_argument("--previews", action="store_true")
    args = parser.parse_args()
    export_morphs("morphs.bin", previews=args.previews)

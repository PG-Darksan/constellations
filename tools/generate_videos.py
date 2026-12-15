#!/usr/bin/env python3
"""
星空・星座アトラス — HD解説動画ジェネレーター (全114本)

1280x720 @ 20fps H.264 MP4 + AAC オリジナルアンビエントBGM + WebPポスターサムネイルを一括生成する。
全動画の末尾 3.8 秒に、アプリ内部画面を見せず公式アイコンと文面のみで構成した
HisatorNotebook PR 広告エンドカードを収録する。

Usage:
  python3 tools/generate_videos.py --workers 2
  python3 tools/generate_videos.py --ids overview-japan-sky,const-ori,month-02
  python3 tools/generate_videos.py --skip-existing --workers 2
  python3 tools/generate_videos.py --manifest-only
"""

import argparse
import concurrent.futures
import json
import math
import os
import subprocess
import sys
import tempfile
import time
import wave
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFont

ROOT_DIR = Path(__file__).resolve().parent.parent
TOOLS_DIR = ROOT_DIR / "tools"
VIDEOS_DIR = ROOT_DIR / "videos"
POSTERS_DIR = VIDEOS_DIR / "posters"
DATA_JSON = TOOLS_DIR / "sky_data.json"
LOGO_HD_PATH = ROOT_DIR / "assets" / "hisator-logo-hd.png"
LOGO_FALLBACK_PATH = ROOT_DIR / "assets" / "hisator-logo.png"
MANIFEST_JS_PATH = ROOT_DIR / "videos-data.js"

W, H = 1280, 720
FPS = 20
AD_DURATION = 3.8  # seconds for HisatorNotebook icon+text end card

# Fonts (verified JP index=0 in Noto CJK TTCs, Mono JP index=5)
FONT_SERIF_BOLD = "/usr/share/fonts/opentype/noto/NotoSerifCJK-Bold.ttc"
FONT_SERIF_REG = "/usr/share/fonts/opentype/noto/NotoSerifCJK-Regular.ttc"
FONT_SANS_BOLD = "/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc"
FONT_SANS_REG = "/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc"
FONT_MONO_PATH = "/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc"
FONT_DEJAVU_BOLD = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"

# Palette (Observatory Midnight Navy & Celestial Brass)
COL_BG_CENTER = (19, 34, 62)
COL_BG_EDGE = (6, 10, 20)
COL_TEXT = (238, 242, 248)
COL_TEXT_SEC = (186, 201, 222)
COL_TEXT_MUTED = (132, 149, 176)
COL_GOLD = (226, 184, 107)
COL_GOLD_BRIGHT = (244, 214, 148)
COL_SKY = (126, 200, 242)
COL_LIVE = (78, 201, 149)
COL_CORAL = (232, 130, 91)
COL_BORDER = (218, 198, 158, 72)
COL_BORDER_STRONG = (226, 184, 107, 130)

SPEC_RGB = {
    "O": (156, 201, 255),
    "B": (181, 216, 255),
    "A": (238, 246, 255),
    "F": (255, 248, 232),
    "G": (255, 235, 194),
    "K": (255, 201, 130),
    "M": (255, 149, 102),
}

SPEC_LABELS = {
    "O": "O型（青白い超高温星・約30,000K〜）",
    "B": "B型（青白い高温星・約10,000〜30,000K）",
    "A": "A型（純白の星・約7,500〜10,000K）",
    "F": "F型（黄白色の星・約6,000〜7,500K）",
    "G": "G型（太陽に似た黄白色・約5,200〜6,000K）",
    "K": "K型（温かなオレンジ色・約3,700〜5,200K）",
    "M": "M型（赤い巨星・約2,400〜3,700K）",
}

KINSOKU_HEAD = set("。、．，・：；！？）」』】〉》〕｝ー〜…—")

_FONT_CACHE = {}
_SPRITE_CACHE = {}
_BASE_BG_IMG = None
_AD_STATIC_CACHE = None


def sanitize_text(s: str) -> str:
    """Replace characters missing from Noto CJK JP with visually crisp supported equivalents."""
    if not s:
        return ""
    return (
        str(s)
        .replace("≒", "≈")
        .replace("✦", "★")
        .replace("✔", "✓")
        .replace("☿", "")
        .replace("♃", "")
        .replace("♄", "")
    )


def get_font(kind: str, size: int) -> ImageFont.FreeTypeFont:
    key = (kind, size)
    if key not in _FONT_CACHE:
        if kind == "serif_b":
            _FONT_CACHE[key] = ImageFont.truetype(FONT_SERIF_BOLD, size, index=0)
        elif kind == "serif":
            _FONT_CACHE[key] = ImageFont.truetype(FONT_SERIF_REG, size, index=0)
        elif kind == "sans_b":
            _FONT_CACHE[key] = ImageFont.truetype(FONT_SANS_BOLD, size, index=0)
        elif kind == "sans":
            _FONT_CACHE[key] = ImageFont.truetype(FONT_SANS_REG, size, index=0)
        elif kind == "mono":
            _FONT_CACHE[key] = ImageFont.truetype(FONT_MONO_PATH, size, index=5)
        elif kind == "mono_b":
            _FONT_CACHE[key] = ImageFont.truetype(FONT_SANS_BOLD, size, index=5)
        else:
            _FONT_CACHE[key] = ImageFont.truetype(FONT_DEJAVU_BOLD, size)
    return _FONT_CACHE[key]


def clamp(v: float, lo: float = 0.0, hi: float = 1.0) -> float:
    return lo if v < lo else hi if v > hi else v


def ease_out_cubic(t: float) -> float:
    t = clamp(t)
    return 1.0 - (1.0 - t) ** 3


def ease_in_out_cubic(t: float) -> float:
    t = clamp(t)
    return 4 * t * t * t if t < 0.5 else 1.0 - ((-2 * t + 2) ** 3) / 2.0


def ease_out_back(t: float) -> float:
    t = clamp(t)
    c1 = 1.70158
    c3 = c1 + 1.0
    return 1.0 + c3 * ((t - 1.0) ** 3) + c1 * ((t - 1.0) ** 2)


def hex_to_rgb(h: str) -> tuple[int, int, int]:
    h = h.lstrip("#")
    return (int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16))


def spec_rgb(sp: str) -> tuple[int, int, int]:
    return SPEC_RGB.get((sp or "A")[0].upper(), (238, 246, 255))


def paste_rgba(dst_rgb: Image.Image, src_rgba: Image.Image, pos: tuple[int, int]):
    """Fast C-level alpha composite of an RGBA sprite onto an RGB canvas."""
    dst_rgb.paste(src_rgba, pos, src_rgba)


_WRAP_CACHE = {}


def wrap_jp(text: str, font: ImageFont.FreeTypeFont, max_w: int, max_lines: int = 8) -> list[str]:
    key = (text, id(font), max_w, max_lines)
    cached = _WRAP_CACHE.get(key)
    if cached is not None:
        return cached
    clean = sanitize_text(text)
    if not clean:
        return []
    lines = []
    for para in clean.split("\n"):
        cur = ""
        for ch in para:
            test = cur + ch
            if font.getlength(test) <= max_w or not cur:
                cur = test
            else:
                if ch in KINSOKU_HEAD and len(cur) > 1:
                    lines.append(cur + ch)
                    cur = ""
                else:
                    lines.append(cur)
                    cur = ch
        if cur:
            lines.append(cur)
    if len(lines) > max_lines:
        lines = lines[:max_lines]
        last = lines[-1]
        while len(last) > 1 and font.getlength(last + "…") > max_w:
            last = last[:-1]
        lines[-1] = last + "…"
    if len(_WRAP_CACHE) > 2048:
        _WRAP_CACHE.clear()
    _WRAP_CACHE[key] = lines
    return lines


def draw_text_block(
    draw: ImageDraw.ImageDraw,
    x: int,
    y: int,
    text: str,
    font: ImageFont.FreeTypeFont,
    fill: tuple,
    max_w: int,
    line_gap: int = 8,
    max_lines: int = 6,
    align: str = "left",
) -> int:
    lines = wrap_jp(text, font, max_w, max_lines=max_lines)
    bbox = font.getbbox("あ漢Ag")
    line_h = (bbox[3] - bbox[1]) + line_gap
    cy = y
    for ln in lines:
        if align == "center":
            lw = font.getlength(ln)
            draw.text((x + (max_w - lw) / 2, cy), ln, font=font, fill=fill)
        elif align == "right":
            lw = font.getlength(ln)
            draw.text((x + max_w - lw, cy), ln, font=font, fill=fill)
        else:
            draw.text((x, cy), ln, font=font, fill=fill)
        cy += line_h
    return cy


def draw_centered_text(draw: ImageDraw.ImageDraw, cx: float, y: float, text: str, font, fill):
    text = sanitize_text(text)
    tw = font.getlength(text)
    draw.text((cx - tw / 2.0, y), text, font=font, fill=fill)


def draw_pill(
    draw: ImageDraw.ImageDraw,
    x: int,
    y: int,
    text: str,
    font: ImageFont.FreeTypeFont,
    bg: tuple,
    border: tuple,
    fg: tuple,
    pad_x: int = 14,
    pad_y: int = 6,
) -> int:
    text = sanitize_text(text)
    tw = int(math.ceil(font.getlength(text)))
    bb = font.getbbox(text)
    th = bb[3] - bb[1]
    pw = tw + pad_x * 2
    ph = th + pad_y * 2 + 2
    draw.rounded_rectangle([x, y, x + pw, y + ph], radius=ph // 2, fill=bg, outline=border, width=1)
    draw.text((x + pad_x, y + pad_y - bb[1] + 1), text, font=font, fill=fg)
    return pw


def get_base_bg_img() -> Image.Image:
    """Pre-compute rich radial observatory night sky gradient (1280x720 RGB Image)."""
    global _BASE_BG_IMG
    if _BASE_BG_IMG is not None:
        return _BASE_BG_IMG
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    dx = (xx - W * 0.45) / (W * 0.72)
    dy = (yy - H * 0.35) / (H * 0.78)
    dist = np.clip(np.sqrt(dx * dx + dy * dy), 0.0, 1.0)
    t = dist ** 1.25
    bg = np.zeros((H, W, 3), dtype=np.float32)
    for c in range(3):
        bg[:, :, c] = COL_BG_CENTER[c] * (1.0 - t) + COL_BG_EDGE[c] * t
    dx2 = (xx - W * 0.82) / (W * 0.42)
    dy2 = (yy - H * 0.22) / (H * 0.48)
    neb = np.exp(-(dx2 * dx2 + dy2 * dy2) * 1.8)
    bg[:, :, 0] += neb * 4.0
    bg[:, :, 1] += neb * 14.0
    bg[:, :, 2] += neb * 28.0
    _BASE_BG_IMG = Image.fromarray(np.clip(bg, 0, 255).astype(np.uint8), mode="RGB")
    return _BASE_BG_IMG


def get_star_sprite(rgb: tuple[int, int, int], radius: float, spikes: bool = False) -> Image.Image:
    """Create a realistic radial photometric star glow sprite with smooth zero-at-border window."""
    r_key = max(1, int(round(radius * 2)))
    key = (rgb, r_key, spikes)
    if key in _SPRITE_CACHE:
        return _SPRITE_CACHE[key]

    r = r_key / 2.0
    half = max(10, int(math.ceil(r * (5.6 if spikes else 4.5))))
    size = half * 2 + 1
    yy, xx = np.mgrid[-half : half + 1, -half : half + 1].astype(np.float32)
    dist = np.sqrt(xx * xx + yy * yy)

    core = np.exp(-((dist / max(0.8, r * 0.72)) ** 2.4))
    halo = 0.56 * np.exp(-((dist / max(1.6, r * 2.05)) ** 1.4))
    alpha = core + halo

    if spikes:
        sx = np.exp(-np.abs(yy) / max(0.75, r * 0.20)) * np.exp(-np.abs(xx) / max(3.0, r * 3.1))
        sy = np.exp(-np.abs(xx) / max(0.75, r * 0.20)) * np.exp(-np.abs(yy) / max(3.0, r * 3.1))
        alpha = np.clip(alpha + 0.48 * (sx + sy), 0.0, 1.0)

    # Smooth radial window guaranteeing exact 0.0 well before square edges (zero clipping seams)
    edge_win = np.clip((half * 0.96 - dist) / max(2.0, half * 0.28), 0.0, 1.0)
    alpha = np.clip(alpha * edge_win, 0.0, 1.0)

    white_mix = np.clip(core ** 1.5, 0.0, 1.0)
    arr = np.zeros((size, size, 4), dtype=np.uint8)
    for c in range(3):
        arr[:, :, c] = np.clip(rgb[c] * (1.0 - white_mix) + 255.0 * white_mix, 0, 255).astype(np.uint8)
    arr[:, :, 3] = np.clip(alpha * 255.0, 0, 255).astype(np.uint8)

    img = Image.fromarray(arr, mode="RGBA")
    _SPRITE_CACHE[key] = img
    return img


def stamp_star(canvas: Image.Image, x: float, y: float, rgb: tuple[int, int, int], radius: float, opacity: float = 1.0, spikes: bool = False):
    if opacity <= 0.02 or radius <= 0.2:
        return
    sp = get_star_sprite(rgb, radius, spikes=spikes)
    if opacity < 0.97:
        a = sp.getchannel("A").point(lambda v: int(v * opacity))
        sp = sp.copy()
        sp.putalpha(a)
    px = int(round(x - sp.width / 2))
    py = int(round(y - sp.height / 2))
    paste_rgba(canvas, sp, (px, py))


def make_bg_stars(seed_str: str, count: int = 115) -> list[tuple]:
    h = 2166136261
    for ch in seed_str:
        h = ((h ^ ord(ch)) * 16777619) & 0xFFFFFFFF
    rng = np.random.default_rng(h)
    stars = []
    specs = ["B", "A", "A", "F", "F", "G", "K", "M"]
    for _ in range(count):
        x = float(rng.uniform(14, W - 14))
        y = float(rng.uniform(14, H - 14))
        r = float(rng.uniform(0.6, 1.5))
        phase = float(rng.uniform(0, math.tau))
        freq = float(rng.uniform(1.1, 2.8))
        rgb = SPEC_RGB[specs[int(rng.integers(0, len(specs)))]]
        base_a = float(rng.uniform(0.18, 0.56))
        stars.append((x, y, r, phase, freq, rgb, base_a))
    return stars


def render_starfield_frame(bg_stars: list[tuple], t: float, dim: float = 1.0, clear_center: bool = False) -> Image.Image:
    """Return an RGB frame with true alpha-blended subtle starfield & brass corner marks."""
    base = get_base_bg_img().copy()
    draw = ImageDraw.Draw(base, "RGBA")
    c_line = (226, 184, 107, int(62 * dim))
    m = 22
    L = 22
    for cx, cy, sx, sy in [(m, m, 1, 1), (W - m, m, -1, 1), (m, H - m, 1, -1), (W - m, H - m, -1, -1)]:
        draw.line([(cx, cy), (cx + sx * L, cy)], fill=c_line, width=1)
        draw.line([(cx, cy), (cx, cy + sy * L)], fill=c_line, width=1)

    for x, y, r, phase, freq, rgb, base_a in bg_stars:
        if clear_center and 250 < x < W - 250 and 120 < y < H - 90:
            # Keep HisatorNotebook ad center zone crystal clear behind icon & text
            continue
        tw = 0.65 + 0.35 * math.sin(t * freq + phase)
        a = int(clamp(base_a * tw * dim) * 255)
        if a < 10:
            continue
        col = (rgb[0], rgb[1], rgb[2], a)
        draw.ellipse([x - r, y - r, x + r, y + r], fill=col)
        if r > 1.15:
            col2 = (rgb[0], rgb[1], rgb[2], a // 4)
            draw.ellipse([x - r * 2.2, y - r * 2.2, x + r * 2.2, y + r * 2.2], fill=col2)
    return base


def draw_header_and_progress(
    canvas: Image.Image,
    category_label: str,
    right_tag: str,
    progress: float,
    alpha: float = 1.0,
):
    if alpha <= 0.02:
        return
    draw = ImageDraw.Draw(canvas, "RGBA")
    a_full = int(255 * alpha)
    a_muted = int(205 * alpha)
    draw.rectangle([0, 0, W, 56], fill=(7, 12, 23, int(212 * alpha)))
    draw.line([(0, 56), (W, 56)], fill=(218, 198, 158, int(52 * alpha)), width=1)

    # 4-point brass star emblem
    sx, sy = 44, 28
    pts = [
        (sx, sy - 10), (sx + 3, sy - 3), (sx + 10, sy), (sx + 3, sy + 3),
        (sx, sy + 10), (sx - 3, sy + 3), (sx - 10, sy), (sx - 3, sy - 3),
    ]
    draw.polygon(pts, fill=(226, 184, 107, a_full))
    draw.text((64, 16), "星空・星座アトラス", font=get_font("serif_b", 19), fill=(238, 242, 248, a_full))

    draw_pill(
        draw,
        262,
        15,
        category_label,
        get_font("sans_b", 13),
        bg=(226, 184, 107, int(36 * alpha)),
        border=(226, 184, 107, int(135 * alpha)),
        fg=(244, 214, 148, a_full),
        pad_x=12,
        pad_y=4,
    )

    f_r = get_font("mono", 14)
    rt = sanitize_text(right_tag)
    rw = f_r.getlength(rt)
    draw.text((W - 36 - rw, 19), rt, font=f_r, fill=(148, 168, 196, a_muted))

    draw.rectangle([0, H - 4, W, H], fill=(255, 255, 255, int(24 * alpha)))
    pw = int(W * clamp(progress))
    if pw > 0:
        draw.rectangle([0, H - 4, pw, H], fill=(226, 184, 107, int(235 * alpha)))


# ==========================================================================
# HisatorNotebook Ad End-Card (ICON + TEXT ONLY — STRICTLY NO APP INTERNAL UI!)
# ==========================================================================
def get_hisator_logo() -> Image.Image:
    p = LOGO_HD_PATH if LOGO_HD_PATH.exists() else LOGO_FALLBACK_PATH
    return Image.open(p).convert("RGBA")


def build_ad_static_assets() -> dict:
    global _AD_STATIC_CACHE
    if _AD_STATIC_CACHE is not None:
        return _AD_STATIC_CACHE
    logo_raw = get_hisator_logo()
    logo_188 = logo_raw.resize((188, 188), Image.Resampling.LANCZOS)

    # Smooth circular golden halo with guaranteed zero-alpha border (420x420)
    s = 420
    half = s // 2
    yy, xx = np.mgrid[-half:half, -half:half].astype(np.float32)
    dist = np.sqrt(xx * xx + yy * yy)
    glow = np.exp(-((dist - 94.0) / 42.0) ** 2) * 0.44 + np.exp(-(dist / 140.0) ** 2.1) * 0.22
    win = np.clip((half * 0.96 - dist) / (half * 0.30), 0.0, 1.0)
    glow = np.clip(glow * win, 0.0, 1.0)
    arr = np.zeros((s, s, 4), dtype=np.uint8)
    arr[:, :, 0] = 226
    arr[:, :, 1] = 184
    arr[:, :, 2] = 107
    arr[:, :, 3] = (glow * 255).astype(np.uint8)
    halo = Image.fromarray(arr, mode="RGBA")

    _AD_STATIC_CACHE = {"logo": logo_188, "halo": halo}
    return _AD_STATIC_CACHE


def render_hisator_ad_frame(bg_stars: list[tuple], local_t: float, total_t: float) -> Image.Image:
    """
    HisatorNotebook PR End-Card (last 3.8s of every video).
    Strictly displays ONLY the official circular app icon and concise Japanese text.
    Zero app screenshots, zero internal UI mockups, zero app frames.
    """
    assets = build_ad_static_assets()
    canvas = render_starfield_frame(bg_stars, total_t, dim=0.80, clear_center=True)
    draw = ImageDraw.Draw(canvas, "RGBA")

    e_bg = ease_out_cubic(local_t / 0.38)
    e_icon = ease_out_back(clamp((local_t - 0.08) / 0.52))
    e_txt = ease_out_cubic(clamp((local_t - 0.26) / 0.45))
    e_sub = ease_out_cubic(clamp((local_t - 0.44) / 0.45))
    fade_out = 1.0 - ease_in_out_cubic(clamp((local_t - (AD_DURATION - 0.35)) / 0.35))
    master_a = e_bg * (0.20 + 0.80 * fade_out)

    cx = W // 2
    cy_icon = 246

    # Subtle celestial brass rings around emblem (delicate alpha-blended)
    for rr, op in [(142, 42), (218, 22)]:
        rr_s = rr * (0.94 + 0.06 * e_bg)
        draw.ellipse([cx - rr_s, cy_icon - rr_s, cx + rr_s, cy_icon + rr_s], outline=(226, 184, 107, int(op * master_a)), width=1)

    # Top "PR · 広告" pill
    if e_bg > 0.04:
        f_pr = get_font("mono_b", 15)
        pr_txt = "PR · 広告"
        tw = int(math.ceil(f_pr.getlength(pr_txt)))
        px = (W - (tw + 32)) // 2
        draw_pill(
            draw,
            px,
            76,
            pr_txt,
            f_pr,
            bg=(226, 184, 107, int(34 * master_a)),
            border=(226, 184, 107, int(155 * master_a)),
            fg=(244, 214, 148, int(255 * master_a)),
            pad_x=16,
            pad_y=5,
        )

    # Center official round icon with subtle breathing golden halo (ONLY icon, no UI)
    pulse = 0.86 + 0.14 * math.sin(local_t * 2.8)
    halo = assets["halo"].copy()
    halo_a = halo.getchannel("A").point(lambda v: int(v * e_bg * pulse * fade_out))
    halo.putalpha(halo_a)
    paste_rgba(canvas, halo, (cx - halo.width // 2, cy_icon - halo.height // 2))

    scale = 0.78 + 0.22 * e_icon
    sz = max(32, int(round(188 * scale)))
    icon_scaled = assets["logo"] if sz == 188 else assets["logo"].resize((sz, sz), Image.Resampling.LANCZOS)
    if fade_out < 0.99 or e_bg < 0.99:
        icon_scaled = icon_scaled.copy()
        ia = icon_scaled.getchannel("A").point(lambda v: int(v * clamp(e_bg * fade_out)))
        icon_scaled.putalpha(ia)
    paste_rgba(canvas, icon_scaled, (cx - sz // 2, cy_icon - sz // 2))

    # Clean typography ONLY below the icon
    if e_txt > 0.02:
        dy = int((1.0 - e_txt) * 18)
        a1 = int(255 * e_txt * fade_out)
        draw_centered_text(draw, cx, 368 + dy, "HisatorNotebook", get_font("serif_b", 52), (246, 249, 255, a1))
        draw_centered_text(
            draw,
            cx,
            444 + dy,
            "マインドマップ・ノート・PDF・AI を 1 つのアプリに",
            get_font("sans_b", 26),
            (238, 200, 124, a1),
        )

    if e_sub > 0.02:
        dy2 = int((1.0 - e_sub) * 14)
        a2 = int(245 * e_sub * fade_out)
        draw_centered_text(
            draw,
            cx,
            494 + dy2,
            "星空観察の記録も、学びのノート整理も、このひとつで。",
            get_font("sans", 21),
            (196, 212, 232, a2),
        )
        line_w = int(270 * e_sub)
        draw.line([(cx - line_w, 548 + dy2), (cx + line_w, 548 + dy2)], fill=(226, 184, 107, int(105 * e_sub * fade_out)), width=1)
        draw_centered_text(
            draw,
            cx,
            568 + dy2,
            "hisator-notebook.com   ·   Windows / Android 対応",
            get_font("mono", 20),
            (142, 208, 246, a2),
        )

    return canvas


# ==========================================================================
# Astronomical Projection Helpers (Matching astronomy.js & skymap.js)
# ==========================================================================
DEG = math.pi / 180.0
RAD = 180.0 / math.pi


def norm_deg(d: float) -> float:
    return d % 360.0


def julian_date_jst(year: int, month: int, day: int, hour_float: float) -> float:
    utc_hour = hour_float - 9.0
    y, m = year, month
    if m <= 2:
        y -= 1
        m += 12
    A = y // 100
    B = 2 - A + A // 4
    day_frac = day + utc_hour / 24.0
    return int(365.25 * (y + 4716)) + int(30.6001 * (m + 1)) + day_frac + B - 1524.5


def equatorial_to_horizontal(ra_hours: float, dec_deg: float, lat_deg: float, lon_deg: float, jd: float) -> tuple[float, float]:
    d = jd - 2451545.0
    T = d / 36525.0
    gmst = norm_deg(280.46061837 + 360.98564736629 * d + 0.000387933 * T * T)
    lst = norm_deg(gmst + lon_deg)
    ha_rad = norm_deg(lst - ra_hours * 15.0) * DEG
    dec_rad = dec_deg * DEG
    lat_rad = lat_deg * DEG
    sin_alt = math.sin(dec_rad) * math.sin(lat_rad) + math.cos(dec_rad) * math.cos(lat_rad) * math.cos(ha_rad)
    alt = math.asin(clamp(sin_alt, -1.0, 1.0)) * RAD
    y = -math.sin(ha_rad) * math.cos(dec_rad)
    x = math.sin(dec_rad) * math.cos(lat_rad) - math.cos(dec_rad) * math.sin(lat_rad) * math.cos(ha_rad)
    az = norm_deg(math.atan2(y, x) * RAD)
    return alt, az


def mag_to_radius(mag: float, scale: float = 1.0) -> float:
    c = clamp(mag, -1.6, 5.2)
    return max(1.3, (4.8 - c * 0.72) * scale)


def project_tangent_plane(stars: list, box: tuple[int, int, int, int], pad_x: int = 58, pad_y: int = 52):
    sx = sy = sz = 0.0
    for s in stars:
        ra_r = s[1] * 15.0 * DEG
        dec_r = s[2] * DEG
        sx += math.cos(dec_r) * math.cos(ra_r)
        sy += math.cos(dec_r) * math.sin(ra_r)
        sz += math.sin(dec_r)
    ln = math.sqrt(sx * sx + sy * sy + sz * sz) or 1.0
    ra0 = math.atan2(sy / ln, sx / ln)
    dec0 = math.asin(clamp(sz / ln, -1.0, 1.0))

    raw = {}
    min_x = min_y = 1e9
    max_x = max_y = -1e9
    for s in stars:
        ra_r = s[1] * 15.0 * DEG
        dec_r = s[2] * DEG
        d_ra = ra_r - ra0
        px = -math.cos(dec_r) * math.sin(d_ra)
        py = -(math.sin(dec_r) * math.cos(dec0) - math.cos(dec_r) * math.sin(dec0) * math.cos(d_ra))
        raw[s[0]] = (px, py, s)
        min_x = min(min_x, px)
        max_x = max(max_x, px)
        min_y = min(min_y, py)
        max_y = max(max_y, py)

    x0, y0, bw, bh = box
    span_x = max(0.06, max_x - min_x)
    span_y = max(0.06, max_y - min_y)
    scale = min((bw - pad_x * 2) / span_x, (bh - pad_y * 2) / span_y)
    mid_x = (min_x + max_x) / 2.0
    mid_y = (min_y + max_y) / 2.0
    cx = x0 + bw / 2.0
    cy = y0 + bh / 2.0

    pts = {}
    for sid, (px, py, s) in raw.items():
        pts[sid] = (cx + (px - mid_x) * scale, cy + (py - mid_y) * scale, s)
    return pts, ra0, dec0, mid_x, mid_y, scale


def project_point_tangent(ra_h: float, dec_deg: float, ra0: float, dec0: float, mid_x: float, mid_y: float, scale: float, box: tuple[int, int, int, int]) -> tuple[float, float]:
    ra_r = ra_h * 15.0 * DEG
    dec_r = dec_deg * DEG
    d_ra = ra_r - ra0
    px = -math.cos(dec_r) * math.sin(d_ra)
    py = -(math.sin(dec_r) * math.cos(dec0) - math.cos(dec_r) * math.sin(dec0) * math.cos(d_ra))
    x0, y0, bw, bh = box
    return x0 + bw / 2.0 + (px - mid_x) * scale, y0 + bh / 2.0 + (py - mid_y) * scale


def draw_constellation_chart_animated(
    canvas: Image.Image,
    const: dict,
    box: tuple[int, int, int, int],
    star_prog: float,
    line_prog: float,
    label_prog: float,
    t: float,
    highlight_star_id: str | None = None,
    target_radec: tuple[float, float] | None = None,
    compact: bool = False,
):
    x0, y0, bw, bh = box
    draw = ImageDraw.Draw(canvas, "RGBA")

    draw.rounded_rectangle([x0, y0, x0 + bw, y0 + bh], radius=16, fill=(10, 17, 32, 224), outline=COL_BORDER_STRONG, width=1)

    cx, cy = x0 + bw / 2.0, y0 + bh / 2.0
    rad_r = min(bw, bh) * 0.42
    draw.ellipse([cx - rad_r, cy - rad_r, cx + rad_r, cy + rad_r], outline=(226, 184, 107, 42), width=1)
    rad_r2 = rad_r * 0.56
    draw.ellipse([cx - rad_r2, cy - rad_r2, cx + rad_r2, cy + rad_r2], outline=(126, 200, 242, 32), width=1)

    rot = t * 0.08
    for i in range(12):
        ang = rot + i * (math.tau / 12.0)
        x1 = cx + math.cos(ang) * (rad_r - 5)
        y1 = cy + math.sin(ang) * (rad_r - 5)
        x2 = cx + math.cos(ang) * (rad_r + 5)
        y2 = cy + math.sin(ang) * (rad_r + 5)
        draw.line([(x1, y1), (x2, y2)], fill=(226, 184, 107, 68), width=1)

    pad_x = 48 if compact else 72
    pad_y = 42 if compact else 58
    pts, ra0, dec0, mid_x, mid_y, scale = project_tangent_plane(const["stars"], box, pad_x=pad_x, pad_y=pad_y)

    lines = const.get("lines", [])
    if lines and line_prog > 0.001:
        total_segs = len(lines)
        f_idx = line_prog * total_segs
        for idx, (a_id, b_id) in enumerate(lines):
            if a_id not in pts or b_id not in pts:
                continue
            seg_p = clamp(f_idx - idx, 0.0, 1.0)
            if seg_p <= 0.0:
                continue
            ax, ay, _ = pts[a_id]
            bx, by, _ = pts[b_id]
            ex = ax + (bx - ax) * seg_p
            ey = ay + (by - ay) * seg_p
            draw.line([(ax, ay), (ex, ey)], fill=(126, 200, 242, 62), width=5)
            draw.line([(ax, ay), (ex, ey)], fill=(154, 218, 252, 210), width=2)
            if 0.03 < seg_p < 0.98:
                stamp_star(canvas, ex, ey, (180, 232, 255), 3.4, opacity=0.9)

    sorted_stars = sorted(const["stars"], key=lambda s: s[3])
    n_stars = max(1, len(sorted_stars))
    star_scale = 1.05 if compact else 1.32
    for idx, s in enumerate(sorted_stars):
        sid = s[0]
        if sid not in pts:
            continue
        sx, sy, _ = pts[sid]
        appear = ease_out_back(clamp((star_prog * (n_stars + 1.5) - idx * 0.7) / 2.2))
        if appear <= 0.02:
            continue
        mag = s[3]
        rgb = spec_rgb(s[4])
        twinkle = 0.90 + 0.10 * math.sin(t * 3.1 + idx * 1.7)
        r = mag_to_radius(mag, star_scale) * (0.35 + 0.65 * appear) * twinkle
        is_hl = highlight_star_id is not None and sid == highlight_star_id
        stamp_star(canvas, sx, sy, rgb, r * (1.28 if is_hl else 1.0), opacity=clamp(appear), spikes=(mag <= 1.25 or is_hl))

        if is_hl:
            pulse_r = 16 + 7 * math.sin(t * 4.2)
            draw.ellipse([sx - pulse_r, sy - pulse_r, sx + pulse_r, sy + pulse_r], outline=(244, 214, 148, 215), width=2)
            pulse_r2 = pulse_r + 8
            draw.ellipse([sx - pulse_r2, sy - pulse_r2, sx + pulse_r2, sy + pulse_r2], outline=(244, 214, 148, 90), width=1)

    if target_radec is not None and star_prog > 0.3:
        tx, ty = project_point_tangent(target_radec[0], target_radec[1], ra0, dec0, mid_x, mid_y, scale, box)
        tx = clamp(tx, x0 + 28, x0 + bw - 28)
        ty = clamp(ty, y0 + 28, y0 + bh - 28)
        pr = 13 + 5 * math.sin(t * 4.0)
        draw.ellipse([tx - pr, ty - pr, tx + pr, ty + pr], outline=(78, 201, 149, 235), width=2)
        draw.line([(tx - pr - 7, ty), (tx - pr + 3, ty)], fill=(78, 201, 149, 220), width=2)
        draw.line([(tx + pr - 3, ty), (tx + pr + 7, ty)], fill=(78, 201, 149, 220), width=2)
        draw.line([(tx, ty - pr - 7), (tx, ty - pr + 3)], fill=(78, 201, 149, 220), width=2)
        draw.line([(tx, ty + pr - 3), (tx, ty + pr + 7)], fill=(78, 201, 149, 220), width=2)

    if label_prog > 0.03:
        f_lbl = get_font("sans_b", 13 if compact else 15)
        placed = []
        la = int(245 * clamp(label_prog))
        for s in sorted_stars:
            sid = s[0]
            if sid not in pts:
                continue
            sx, sy, _ = pts[sid]
            clean_name = s[5].split("（")[0].strip()
            if not clean_name or "共有" in s[5]:
                continue
            if compact and len(placed) >= 4 and sid != highlight_star_id:
                continue
            if not compact and s[3] > 3.9 and len(placed) >= 7 and sid != highlight_star_id:
                continue
            lbl = f"{clean_name}" if compact else (f"{clean_name} ({s[3]:.1f}等)" if s[3] <= 2.2 else clean_name)
            tw = f_lbl.getlength(lbl)
            th = 18
            r = mag_to_radius(s[3], star_scale)
            prefer_left = sx < cx
            cands = [
                (sx - r - 9 - tw, sy - th / 2) if prefer_left else (sx + r + 9, sy - th / 2),
                (sx - tw / 2, sy - r - th - 6),
                (sx - tw / 2, sy + r + 6),
                (sx + r + 9, sy - th / 2) if prefer_left else (sx - r - 9 - tw, sy - th / 2),
            ]
            for lx, ly in cands:
                if lx < x0 + 10 or lx + tw > x0 + bw - 10 or ly < y0 + 12 or ly + th > y0 + bh - 34:
                    continue
                if any(not (lx + tw + 6 < bx1 or lx - 6 > bx2 or ly + th + 4 < by1 or ly - 4 > by2) for bx1, by1, bx2, by2 in placed):
                    continue
                placed.append((lx, ly, lx + tw, ly + th))
                for ox, oy in [(-1, 0), (1, 0), (0, -1), (0, 1)]:
                    draw.text((lx + ox, ly + oy), lbl, font=f_lbl, fill=(7, 13, 25, la))
                col = (244, 214, 148, la) if (s[3] <= 1.5 or sid == highlight_star_id) else (228, 238, 252, la)
                draw.text((lx, ly), lbl, font=f_lbl, fill=col)
                break

    f_foot = get_font("mono", 12)
    draw.text((x0 + 16, y0 + bh - 26), "N ↑   E ←", font=f_foot, fill=(140, 160, 190, 195))
    abbr_txt = f"{const['abbr']} · J2000"
    aw = f_foot.getlength(abbr_txt)
    draw.text((x0 + bw - 16 - aw, y0 + bh - 26), abbr_txt, font=f_foot, fill=(140, 160, 190, 195))


def draw_all_sky_dome(
    canvas: Image.Image,
    data: dict,
    cx: float,
    cy: float,
    R: float,
    month: int,
    hour_jst: float,
    highlight_const_ids: list[str],
    t: float,
    lat: float = 35.6762,
    lon: float = 139.6503,
):
    draw = ImageDraw.Draw(canvas, "RGBA")
    jd = julian_date_jst(2026, month, 15, hour_jst)

    draw.ellipse([cx - R - 5, cy - R - 5, cx + R + 5, cy + R + 5], fill=(8, 15, 29, 245), outline=(226, 184, 107, 155), width=2)
    draw.ellipse([cx - R, cy - R, cx + R, cy + R], fill=(6, 11, 22, 255))

    def az_alt_to_xy(alt: float, az: float):
        if alt < 0:
            return None
        r = R * (1.0 - alt / 90.0)
        rad = az * DEG
        return cx - r * math.sin(rad), cy - r * math.cos(rad)

    # Whisper-soft Milky Way band clipped cleanly inside the dome circle
    for gp in data["galacticPoints"][::2]:
        alt, az = equatorial_to_horizontal(gp["center"]["ra"], gp["center"]["dec"], lat, lon, jd)
        if alt < 6.0:
            continue
        pt = az_alt_to_xy(alt, az)
        if pt is None:
            continue
        inten = gp["intensity"]
        rr_max = R * (alt / 90.0)
        rr_outer = min(rr_max, 30 + 18 * inten)
        rr_inner = min(rr_max, 14 + 9 * inten)
        if rr_outer < 6:
            continue
        a_out = int(4 + 6 * inten)
        a_in = int(5 + 8 * inten)
        draw.ellipse([pt[0] - rr_outer, pt[1] - rr_outer, pt[0] + rr_outer, pt[1] + rr_outer], fill=(130, 175, 235, a_out))
        draw.ellipse([pt[0] - rr_inner, pt[1] - rr_inner, pt[0] + rr_inner, pt[1] + rr_inner], fill=(155, 198, 248, a_in))

    # Altitude rings & crosshairs
    for alt_ring in [30, 60]:
        rr = R * (1.0 - alt_ring / 90.0)
        draw.ellipse([cx - rr, cy - rr, cx + rr, cy + rr], outline=(126, 200, 242, 42), width=1)
    draw.line([(cx - R, cy), (cx + R, cy)], fill=(126, 200, 242, 30), width=1)
    draw.line([(cx, cy - R), (cx, cy + R)], fill=(126, 200, 242, 30), width=1)

    hl_set = set(highlight_const_ids)
    label_boxes = []
    for pass_hl in (False, True):
        for c in data["constellations"]:
            is_hl = c["id"] in hl_set
            if is_hl != pass_hl:
                continue
            pts = {}
            for s in c["stars"]:
                alt, az = equatorial_to_horizontal(s[1], s[2], lat, lon, jd)
                xy = az_alt_to_xy(alt, az)
                if xy is not None:
                    pts[s[0]] = (xy[0], xy[1], s)
            if not pts:
                continue
            line_col = (244, 210, 130, 215) if is_hl else (105, 168, 214, 92)
            lw = 2 if is_hl else 1
            for a_id, b_id in c["lines"]:
                if a_id in pts and b_id in pts:
                    draw.line([(pts[a_id][0], pts[a_id][1]), (pts[b_id][0], pts[b_id][1])], fill=line_col, width=lw)
            for sid, (sx, sy, s) in pts.items():
                mag = s[3]
                if not is_hl and mag > 3.6:
                    continue
                rgb = spec_rgb(s[4])
                r = mag_to_radius(mag, 0.86 if is_hl else 0.54)
                if is_hl or mag <= 1.8:
                    stamp_star(canvas, sx, sy, rgb, r, opacity=1.0 if is_hl else 0.80, spikes=(mag <= 0.9 and is_hl))
                else:
                    draw.ellipse([sx - r, sy - r, sx + r, sy + r], fill=(rgb[0], rgb[1], rgb[2], 195))

            if is_hl:
                alt_c, az_c = equatorial_to_horizontal(c["center"]["ra"], c["center"]["dec"], lat, lon, jd)
                cxy = az_alt_to_xy(max(4.0, alt_c), az_c) if alt_c >= 0 else None
                if cxy:
                    f_cl = get_font("sans_b", 13)
                    cname = c["nameJa"].split("（")[0]
                    tw = f_cl.getlength(cname)
                    lx = clamp(cxy[0] - tw / 2, cx - R + 12, cx + R - tw - 12)
                    ly = clamp(cxy[1] - 18, cy - R + 12, cy + R - 26)
                    for _ in range(4):
                        if not any(not (lx + tw + 4 < bx1 or lx - 4 > bx2 or ly + 17 < by1 or ly - 2 > by2) for bx1, by1, bx2, by2 in label_boxes):
                            break
                        ly += 18
                    label_boxes.append((lx, ly, lx + tw, ly + 17))
                    for ox, oy in [(-1, 0), (1, 0), (0, -1), (0, 1)]:
                        draw.text((lx + ox, ly + oy), cname, font=f_cl, fill=(6, 11, 22, 235))
                    draw.text((lx, ly), cname, font=f_cl, fill=(248, 220, 150, 250))

    f_comp = get_font("sans_b", 15)
    for lbl, dx, dy in [("北 N", 0, -R - 25), ("南 S", 0, R + 8), ("東 E", -R - 42, -9), ("西 W", R + 12, -9)]:
        tw = f_comp.getlength(lbl)
        x_pos = cx + dx - (tw / 2 if dx == 0 else 0)
        y_pos = cy + dy
        draw.text((x_pos, y_pos), lbl, font=f_comp, fill=COL_GOLD if "南" in lbl or "北" in lbl else COL_TEXT_SEC)


# ==========================================================================
# Original Ambient Observatory Audio Synthesizer (Vectorized NumPy -> WAV)
# ==========================================================================
CHORD_PROGRESSIONS = {
    "winter": [[261.63, 329.63, 392.00, 493.88], [220.00, 261.63, 329.63, 392.00], [174.61, 220.00, 261.63, 329.63]],
    "spring": [[293.66, 369.99, 440.00, 554.37], [246.94, 293.66, 369.99, 440.00], [196.00, 246.94, 293.66, 369.99]],
    "summer": [[220.00, 277.18, 329.63, 415.30], [196.00, 246.94, 329.63, 392.00], [164.81, 207.65, 246.94, 329.63]],
    "autumn": [[246.94, 293.66, 369.99, 440.00], [196.00, 246.94, 293.66, 369.99], [164.81, 196.00, 246.94, 293.66]],
    "circumpolar": [[233.08, 293.66, 349.23, 440.00], [196.00, 233.08, 293.66, 349.23], [174.61, 220.00, 261.63, 349.23]],
    "solar": [[261.63, 311.13, 392.00, 466.16], [233.08, 293.66, 349.23, 440.00], [196.00, 261.63, 311.13, 392.00]],
    "dso": [[207.65, 261.63, 311.13, 392.00], [174.61, 207.65, 261.63, 311.13], [155.56, 196.00, 233.08, 311.13]],
    "quiz": [[261.63, 329.63, 392.00, 523.25], [293.66, 349.23, 440.00, 523.25], [196.00, 246.94, 329.63, 392.00]],
}


def synthesize_audio_wav(out_wav: str, duration: float, ad_start: float, mood: str, seed_int: int, sr: int = 44100):
    n = int(duration * sr)
    t = np.linspace(0.0, duration, n, endpoint=False, dtype=np.float32)
    left = np.zeros(n, dtype=np.float32)
    right = np.zeros(n, dtype=np.float32)

    chords = CHORD_PROGRESSIONS.get(mood, CHORD_PROGRESSIONS["winter"])
    seg_dur = ad_start / len(chords)

    for ci, freqs in enumerate(chords):
        t0 = ci * seg_dur
        t1 = (ci + 1) * seg_dur + 0.6
        mask = (t >= t0) & (t < min(duration, t1))
        if not np.any(mask):
            continue
        lt = t[mask] - t0
        env = np.minimum(lt / 0.75, 1.0) * np.minimum(np.maximum((t1 - t0 - lt) / 0.85, 0.0), 1.0)
        pad_l = np.zeros_like(lt)
        pad_r = np.zeros_like(lt)
        for fi, f in enumerate(freqs):
            f_sub = f * 0.5 if fi == 0 else f
            pad_l += 0.22 * np.sin(math.tau * f_sub * lt) + 0.05 * np.sin(math.tau * f_sub * 2.0 * lt)
            pad_r += 0.22 * np.sin(math.tau * (f_sub * 1.003) * lt + 0.4) + 0.05 * np.sin(math.tau * f_sub * 2.0 * lt + 0.2)
        left[mask] += pad_l * env * 0.24
        right[mask] += pad_r * env * 0.24

    rng = np.random.default_rng(seed_int & 0xFFFFFFFF)
    note_times = np.arange(0.35, ad_start - 0.6, 0.95)
    pent = chords[0] + [f * 2.0 for f in chords[0][:3]]
    for nt in note_times:
        f = float(pent[int(rng.integers(0, len(pent)))]) * (2.0 if rng.random() > 0.45 else 1.0)
        idx0 = int(nt * sr)
        nd = min(int(1.6 * sr), n - idx0)
        if nd <= 10:
            continue
        lt = np.linspace(0.0, nd / sr, nd, endpoint=False, dtype=np.float32)
        env = np.minimum(lt / 0.015, 1.0) * np.exp(-lt * 2.6)
        tone = (np.sin(math.tau * f * lt) + 0.25 * np.sin(math.tau * f * 2.0 * lt)) * env * 0.075
        pan = float(rng.uniform(0.32, 0.68))
        left[idx0 : idx0 + nd] += tone * (1.0 - pan)
        right[idx0 : idx0 + nd] += tone * pan

    ad_chord = [523.25, 659.25, 783.99, 1046.50]
    for idx_n, f in enumerate(ad_chord):
        start_s = ad_start + 0.08 + idx_n * 0.09
        idx0 = int(start_s * sr)
        nd = min(int(3.2 * sr), n - idx0)
        if nd <= 10:
            continue
        lt = np.linspace(0.0, nd / sr, nd, endpoint=False, dtype=np.float32)
        env = np.minimum(lt / 0.02, 1.0) * np.exp(-lt * 1.45)
        tone = (np.sin(math.tau * f * lt) + 0.18 * np.sin(math.tau * f * 2.0 * lt)) * env * 0.085
        pan = 0.35 + 0.1 * idx_n
        left[idx0 : idx0 + nd] += tone * (1.0 - pan)
        right[idx0 : idx0 + nd] += tone * pan

    ad_mask = t >= ad_start - 0.1
    if np.any(ad_mask):
        lt = t[ad_mask] - (ad_start - 0.1)
        ad_len = duration - (ad_start - 0.1)
        env = np.minimum(lt / 0.4, 1.0) * np.minimum(np.maximum((ad_len - lt) / 0.7, 0.0), 1.0)
        bed = (
            0.35 * np.sin(math.tau * 130.81 * lt)
            + 0.28 * np.sin(math.tau * 261.63 * lt)
            + 0.22 * np.sin(math.tau * 329.63 * lt)
            + 0.20 * np.sin(math.tau * 392.00 * lt)
        ) * env * 0.14
        left[ad_mask] += bed
        right[ad_mask] += bed

    fade_in = np.minimum(t / 0.4, 1.0)
    fade_out = np.minimum(np.maximum((duration - t) / 0.55, 0.0), 1.0)
    left = np.tanh(left * fade_in * fade_out * 1.15) * 0.78
    right = np.tanh(right * fade_in * fade_out * 1.15) * 0.78

    stereo = np.stack([left, right], axis=1)
    pcm = np.clip(stereo * 32767.0, -32768, 32767).astype(np.int16)
    with wave.open(out_wav, "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(sr)
        wf.writeframes(pcm.tobytes())


# ==========================================================================
# Scene Renderers for All 9 Video Categories (114 Videos Total!)
# ==========================================================================

def render_title_scene(
    canvas: Image.Image,
    kicker: str,
    title: str,
    subtitle: str,
    highlight: str,
    badges: list[str],
    lt: float,
    dur: float,
    const_silhouette: dict | None = None,
):
    draw = ImageDraw.Draw(canvas, "RGBA")
    e1 = ease_out_cubic(lt / 0.45)
    e2 = ease_out_cubic(clamp((lt - 0.18) / 0.45))
    fade_out = 1.0 - ease_in_out_cubic(clamp((lt - (dur - 0.35)) / 0.35))
    a = e1 * fade_out

    cx, cy = W // 2, H // 2
    for rr, op in [(230, 40), (310, 26), (390, 16)]:
        rr_s = rr * (0.94 + 0.06 * e1)
        draw.ellipse([cx - rr_s, cy - rr_s, cx + rr_s, cy + rr_s], outline=(226, 184, 107, int(op * a)), width=1)

    if const_silhouette is not None:
        pts, *_ = project_tangent_plane(const_silhouette["stars"], (W // 2 - 260, H // 2 - 210, 520, 420), pad_x=40, pad_y=40)
        for a_id, b_id in const_silhouette.get("lines", []):
            if a_id in pts and b_id in pts:
                draw.line([(pts[a_id][0], pts[a_id][1]), (pts[b_id][0], pts[b_id][1])], fill=(126, 200, 242, int(52 * a)), width=2)
        for sid, (sx, sy, s) in pts.items():
            stamp_star(canvas, sx, sy, spec_rgb(s[4]), mag_to_radius(s[3], 0.8), opacity=0.45 * a)

    dy1 = int((1.0 - e1) * 18)
    draw_centered_text(draw, cx, 196 + dy1, kicker, get_font("mono_b", 16), (226, 184, 107, int(245 * a)))

    t_clean = sanitize_text(title)
    t_size = 56 if len(t_clean) <= 13 else (46 if len(t_clean) <= 20 else 38)
    f_title = get_font("serif_b", t_size)
    t_lines = wrap_jp(t_clean, f_title, 1040, max_lines=2)
    ty = 238 + dy1
    for ln in t_lines:
        draw_centered_text(draw, cx, ty, ln, f_title, (246, 249, 255, int(255 * a)))
        ty += t_size + 14

    if subtitle:
        draw_centered_text(draw, cx, ty + 4, subtitle, get_font("mono", 20), (142, 208, 246, int(235 * e2 * fade_out)))
        ty += 42

    lw = int(180 * e2)
    draw.line([(cx - lw, ty + 10), (cx + lw, ty + 10)], fill=(226, 184, 107, int(125 * e2 * fade_out)), width=1)

    if highlight:
        draw_text_block(
            draw,
            160,
            ty + 28,
            highlight,
            get_font("sans", 22),
            (204, 218, 238, int(240 * e2 * fade_out)),
            max_w=W - 320,
            line_gap=10,
            max_lines=2,
            align="center",
        )

    if badges:
        f_b = get_font("sans_b", 15)
        clean_badges = [sanitize_text(b) for b in badges]
        widths = [int(math.ceil(f_b.getlength(b))) + 28 for b in clean_badges]
        total_w = sum(widths) + 12 * (len(widths) - 1)
        bx = (W - total_w) // 2
        by = 532 + int((1.0 - e2) * 12)
        for b, bw_item in zip(clean_badges, widths):
            draw_pill(
                draw,
                bx,
                by,
                b,
                f_b,
                bg=(22, 35, 58, int(210 * e2 * fade_out)),
                border=(226, 184, 107, int(135 * e2 * fade_out)),
                fg=(244, 224, 178, int(245 * e2 * fade_out)),
                pad_x=14,
                pad_y=6,
            )
            bx += bw_item + 12


def draw_info_card(draw: ImageDraw.ImageDraw, x: int, y: int, w: int, h: int, title: str, body: str, accent=COL_GOLD, alpha: float = 1.0, max_lines: int = 3):
    if alpha <= 0.02:
        return
    draw.rounded_rectangle([x, y, x + w, y + h], radius=12, fill=(16, 26, 45, int(220 * alpha)), outline=(218, 198, 158, int(74 * alpha)), width=1)
    draw.rectangle([x, y + 10, x + 4, y + h - 10], fill=(accent[0], accent[1], accent[2], int(235 * alpha)))
    draw.text((x + 18, y + 11), sanitize_text(title), font=get_font("sans_b", 14), fill=(accent[0], accent[1], accent[2], int(248 * alpha)))
    draw_text_block(
        draw,
        x + 18,
        y + 34,
        body,
        get_font("sans", 16),
        (228, 236, 248, int(245 * alpha)),
        max_w=w - 34,
        line_gap=6,
        max_lines=max_lines,
    )


# --- 1. CONSTELLATION VIDEO (46 videos) ---
def make_constellation_renderer(const: dict, data: dict):
    t1 = 2.4
    t2 = 8.4
    t3 = 12.7
    total = t3 + AD_DURATION  # 16.5s
    bg_stars = make_bg_stars("const-" + const["id"], 105)

    sorted_stars = [s for s in sorted(const["stars"], key=lambda x: x[3]) if "共有" not in s[5]]
    top_stars = sorted_stars[:3]
    best_set = set(const.get("bestMonths", []))
    diff_stars = "★" * (4 - int(const.get("difficulty", 2)))

    def render(frame_idx: int) -> Image.Image:
        t = frame_idx / FPS
        if t >= t3:
            return render_hisator_ad_frame(bg_stars, t - t3, t)

        canvas = render_starfield_frame(bg_stars, t)
        draw = ImageDraw.Draw(canvas, "RGBA")

        if t < t1:
            badges = [const["seasonLabel"], f"見頃：{const['bestMonthsText']}", f"見つけやすさ {diff_stars}"]
            if const.get("zodiac"):
                badges.insert(1, "黄道12星座")
            render_title_scene(
                canvas,
                kicker=f"CONSTELLATION GUIDE · {const['abbr'].upper()}",
                title=const["nameJa"],
                subtitle=f"{const['nameEn']} ({const['abbr']})",
                highlight=const["highlight"],
                badges=badges,
                lt=t,
                dur=t1,
                const_silhouette=const,
            )
            draw_header_and_progress(canvas, "星座図鑑", f"{const['abbr']} · J2000", t / t3, alpha=ease_out_cubic(t / 0.4))
            return canvas

        if t < t2:
            lt = t - t1
            dur = t2 - t1
            fade = ease_out_cubic(lt / 0.35) * (1.0 - ease_in_out_cubic(clamp((lt - (dur - 0.30)) / 0.30)))
            star_p = clamp(lt / 1.8)
            line_p = clamp((lt - 1.1) / 2.4)
            lbl_p = clamp((lt - 2.6) / 1.0)

            draw_constellation_chart_animated(canvas, const, (40, 82, 660, 588), star_p, line_p, lbl_p, t)

            rx, rw = 724, 516
            draw.text((rx, 82), sanitize_text(const["nameJa"]), font=get_font("serif_b", 32 if len(const["nameJa"]) <= 12 else 26), fill=(244, 248, 255, int(255 * fade)))
            draw.text((rx, 126), f"{const['nameEn']} ({const['abbr']})  ·  {const['seasonLabel']}", font=get_font("mono", 15), fill=(126, 200, 242, int(235 * fade)))

            cy = 160
            draw.rounded_rectangle([rx, cy, rx + rw, cy + 108], radius=12, fill=(16, 26, 45, int(222 * fade)), outline=(218, 198, 158, int(74 * fade)), width=1)
            draw.text((rx + 16, cy + 10), sanitize_text(f"いつ見られる？  {const['bestMonthsText']}"), font=get_font("sans_b", 15), fill=(226, 184, 107, int(248 * fade)))
            draw.text((rx + 16, cy + 34), sanitize_text(f"南中ピーク：{const['transitPeak']}"), font=get_font("sans", 14), fill=(195, 210, 232, int(235 * fade)))
            mw = 36
            gap = 4
            mx0 = rx + 16
            for m in range(1, 13):
                mx = mx0 + (m - 1) * (mw + gap)
                active = m in best_set
                bg_m = (226, 184, 107, int(228 * fade)) if active else (26, 40, 66, int(195 * fade))
                fg_m = (18, 24, 36, int(255 * fade)) if active else (132, 149, 176, int(215 * fade))
                draw.rounded_rectangle([mx, cy + 66, mx + mw, cy + 94], radius=6, fill=bg_m)
                ft_m = get_font("mono_b", 12)
                mt = f"{m}月"
                draw.text((mx + (mw - ft_m.getlength(mt)) / 2, cy + 72), mt, font=ft_m, fill=fg_m)

            a_c2 = fade * ease_out_cubic(clamp((lt - 0.35) / 0.45))
            draw_info_card(
                draw, rx, 282, rw, 134,
                "どこを見ればいい？（方角・高さ）",
                f"方角：{const['directionSummary']}\n高さ：{const['altitudeGuide']}",
                accent=COL_SKY,
                alpha=a_c2,
                max_lines=4,
            )

            a_c3 = fade * ease_out_cubic(clamp((lt - 0.70) / 0.45))
            sy_card = 430
            sh_card = 240
            draw.rounded_rectangle([rx, sy_card, rx + rw, sy_card + sh_card], radius=12, fill=(16, 26, 45, int(222 * a_c3)), outline=(218, 198, 158, int(74 * a_c3)), width=1)
            draw.text((rx + 18, sy_card + 12), "主な星（等級・スペクトル色・距離）", font=get_font("sans_b", 15), fill=(226, 184, 107, int(248 * a_c3)))
            row_y = sy_card + 48
            for st in top_stars:
                srgb = spec_rgb(st[4])
                draw.rounded_rectangle([rx + 16, row_y, rx + rw - 16, row_y + 52], radius=8, fill=(22, 35, 58, int(215 * a_c3)))
                stamp_star(canvas, rx + 36, row_y + 26, srgb, 4.2, opacity=a_c3)
                draw.text((rx + 56, row_y + 8), sanitize_text(st[5]), font=get_font("sans_b", 16), fill=(242, 246, 255, int(250 * a_c3)))
                meta = f"{st[6]}  ·  {st[3]:.2f}等  ·  {st[4]}型  ·  約{st[7]:,}光年"
                draw.text((rx + 56, row_y + 30), sanitize_text(meta), font=get_font("mono", 13), fill=(165, 184, 212, int(235 * a_c3)))
                row_y += 60

            draw_header_and_progress(canvas, f"星座図鑑 · {const['seasonLabel']}", f"STAR CHART · {const['abbr']}", t / t3)
            return canvas

        lt = t - t2
        dur = t3 - t2
        fade = ease_out_cubic(lt / 0.35) * (1.0 - ease_in_out_cubic(clamp((lt - (dur - 0.32)) / 0.32)))

        hl_sid = top_stars[0][0] if top_stars else None
        draw_constellation_chart_animated(canvas, const, (40, 82, 430, 390), 1.0, 1.0, 1.0, t, highlight_star_id=hl_sid, compact=True)
        draw_info_card(draw, 40, 488, 430, 182, "双眼鏡・望遠鏡の見どころ", const["dsoText"], accent=COL_LIVE, alpha=fade, max_lines=5)

        rx, rw = 494, 746
        draw.rounded_rectangle([rx, 82, rx + rw, 444], radius=14, fill=(16, 26, 45, int(224 * fade)), outline=COL_BORDER_STRONG, width=1)
        draw.text((rx + 22, 98), sanitize_text(f"{const['nameJa']} — 夜空での見つけ方ステップ"), font=get_font("serif_b", 22), fill=(244, 214, 148, int(255 * fade)))

        sy = 144
        steps = const.get("howToFind", [])[:4]
        for idx, step_txt in enumerate(steps):
            sa = fade * ease_out_cubic(clamp((lt - idx * 0.35) / 0.45))
            if sa <= 0.02:
                continue
            draw.rounded_rectangle([rx + 22, sy + 2, rx + 62, sy + 32], radius=8, fill=(226, 184, 107, int(42 * sa)), outline=(226, 184, 107, int(170 * sa)), width=1)
            f_n = get_font("mono_b", 14)
            nt = f"0{idx+1}"
            draw.text((rx + 42 - f_n.getlength(nt) / 2, sy + 8), nt, font=f_n, fill=(244, 214, 148, int(255 * sa)))
            next_y = draw_text_block(draw, rx + 78, sy + 2, step_txt, get_font("sans", 17), (232, 240, 252, int(250 * sa)), max_w=rw - 102, line_gap=6, max_lines=3)
            sy = max(sy + 58, next_y + 12)
            if sy > 410:
                break

        a_m = fade * ease_out_cubic(clamp((lt - 0.85) / 0.45))
        draw_info_card(draw, rx, 464, rw, 206, "ギリシャ神話・豆知識", const["myth"], accent=COL_GOLD, alpha=a_m, max_lines=5)

        draw_header_and_progress(canvas, f"星座図鑑 · {const['seasonLabel']}", f"FINDING GUIDE · {const['abbr']}", t / t3)
        return canvas

    return {
        "id": f"const-{const['id']}",
        "category": "constellation",
        "categoryLabel": f"星座図鑑 · {const['seasonLabel']}",
        "title": f"{const['nameJa']}の見つけ方・見頃ガイド",
        "subtitle": f"{const['nameEn']} · {const['bestMonthsText']}",
        "durationSec": round(total, 1),
        "posterFrame": int(6.8 * FPS),
        "mood": const["season"],
        "targetType": "constellation",
        "targetId": const["id"],
        "tags": [const["nameJa"], const["nameEn"], const["abbr"], const["seasonLabel"], "黄道12星座" if const.get("zodiac") else ""],
        "render": render,
        "totalFrames": int(round(total * FPS)),
        "adStart": t3,
    }


# --- 2. ASTERISM VIDEO (6 videos) ---
def make_asterism_renderer(ast: dict, data: dict):
    t1 = 2.3
    t2 = 8.6
    t3 = 12.7
    total = t3 + AD_DURATION
    bg_stars = make_bg_stars("ast-" + ast["id"], 105)
    star_map = data["starById"]
    ast_stars = [star_map[sid] for sid in ast["starIds"] if sid in star_map]
    host_const_ids = list(dict.fromkeys([s["constId"] for s in ast_stars]))
    host_consts = [c for c in data["constellations"] if c["id"] in host_const_ids]

    proj_stars = []
    seen_s = set()
    for s in ast_stars:
        if s["id"] not in seen_s:
            proj_stars.append([s["id"], s["ra"], s["dec"], s["mag"], s["spec"], s["nameJa"], s["bayer"], s["distLy"]])
            seen_s.add(s["id"])
    for c in host_consts:
        for s in c["stars"]:
            if s[0] not in seen_s:
                proj_stars.append(s)
                seen_s.add(s[0])

    ast_col = hex_to_rgb(ast.get("color", "#e2b86b"))

    def draw_wide_asterism_chart(canvas: Image.Image, box: tuple[int, int, int, int], star_p: float, edge_p: float, t: float):
        x0, y0, bw, bh = box
        draw = ImageDraw.Draw(canvas, "RGBA")
        draw.rounded_rectangle([x0, y0, x0 + bw, y0 + bh], radius=16, fill=(10, 17, 32, 224), outline=COL_BORDER_STRONG, width=1)
        pts, *_ = project_tangent_plane(proj_stars, box, pad_x=66, pad_y=56)

        for c in host_consts:
            for a_id, b_id in c["lines"]:
                if a_id in pts and b_id in pts:
                    draw.line([(pts[a_id][0], pts[a_id][1]), (pts[b_id][0], pts[b_id][1])], fill=(110, 170, 215, 76), width=1)
            for s in c["stars"]:
                if s[0] in pts and s[0] not in ast["starIds"]:
                    sx, sy, _ = pts[s[0]]
                    r = mag_to_radius(s[3], 0.65)
                    rgb = spec_rgb(s[4])
                    draw.ellipse([sx - r, sy - r, sx + r, sy + r], fill=(rgb[0], rgb[1], rgb[2], 165))

        edges = ast["edges"]
        if edge_p > 0.001:
            f_idx = edge_p * len(edges)
            for i, (a_id, b_id) in enumerate(edges):
                if a_id not in pts or b_id not in pts:
                    continue
                sp = clamp(f_idx - i)
                if sp <= 0:
                    continue
                ax, ay, _ = pts[a_id]
                bx, by, _ = pts[b_id]
                ex = ax + (bx - ax) * sp
                ey = ay + (by - ay) * sp
                draw.line([(ax, ay), (ex, ey)], fill=(ast_col[0], ast_col[1], ast_col[2], 80), width=7)
                draw.line([(ax, ay), (ex, ey)], fill=(ast_col[0], ast_col[1], ast_col[2], 235), width=3)
                if 0.04 < sp < 0.96:
                    stamp_star(canvas, ex, ey, ast_col, 4.2, opacity=0.95)

        placed = []
        f_lbl = get_font("sans_b", 15)
        for idx, s in enumerate(ast_stars):
            sid = s["id"]
            if sid not in pts:
                continue
            sx, sy, _ = pts[sid]
            ap = ease_out_back(clamp((star_p * (len(ast_stars) + 1) - idx * 0.7) / 1.8))
            if ap <= 0.02:
                continue
            rgb = spec_rgb(s["spec"])
            r = mag_to_radius(s["mag"], 1.38) * (0.4 + 0.6 * ap)
            stamp_star(canvas, sx, sy, rgb, r, opacity=clamp(ap), spikes=True)
            pr = 12 + 4 * math.sin(t * 3.5 + idx)
            draw.ellipse([sx - pr, sy - pr, sx + pr, sy + pr], outline=(ast_col[0], ast_col[1], ast_col[2], int(155 * ap)), width=2)

            if edge_p > 0.25:
                la = int(250 * clamp((edge_p - 0.25) / 0.45))
                lbl = s["nameJa"].split("（")[0]
                tw = f_lbl.getlength(lbl)
                lx = clamp(sx + 16 if sx < x0 + bw * 0.65 else sx - tw - 16, x0 + 12, x0 + bw - tw - 12)
                ly = clamp(sy - 10, y0 + 14, y0 + bh - 38)
                for _ in range(4):
                    if not any(not (lx + tw + 4 < bx1 or lx - 4 > bx2 or ly + 20 < by1 or ly - 2 > by2) for bx1, by1, bx2, by2 in placed):
                        break
                    ly += 22
                placed.append((lx, ly, lx + tw, ly + 20))
                for ox, oy in [(-1, 0), (1, 0), (0, -1), (0, 1)]:
                    draw.text((lx + ox, ly + oy), lbl, font=f_lbl, fill=(7, 13, 25, la))
                draw.text((lx, ly), lbl, font=f_lbl, fill=(248, 224, 158, la))

        f_ft = get_font("mono", 12)
        draw.text((x0 + 16, y0 + bh - 26), "N ↑   E ←   WIDE-FIELD J2000", font=f_ft, fill=(140, 160, 190, 195))

    def render(frame_idx: int) -> Image.Image:
        t = frame_idx / FPS
        if t >= t3:
            return render_hisator_ad_frame(bg_stars, t - t3, t)
        canvas = render_starfield_frame(bg_stars, t)
        draw = ImageDraw.Draw(canvas, "RGBA")

        if t < t1:
            render_title_scene(
                canvas,
                kicker="SEASONAL ASTERISM · 星空の目印ガイド",
                title=ast["nameJa"],
                subtitle=f"{ast['seasonLabel']}  ·  方角：{ast['direction']}",
                highlight=ast["summary"],
                badges=[ast["seasonLabel"], f"方角：{ast['direction']}", f"構成星 {len(ast_stars)}個"],
                lt=t,
                dur=t1,
            )
            draw_header_and_progress(canvas, "季節の目印", "ASTERISM GUIDE", t / t3, alpha=ease_out_cubic(t / 0.4))
            return canvas

        if t < t2:
            lt = t - t1
            dur = t2 - t1
            fade = ease_out_cubic(lt / 0.35) * (1.0 - ease_in_out_cubic(clamp((lt - (dur - 0.3)) / 0.3)))
            draw_wide_asterism_chart(canvas, (40, 82, 680, 588), clamp(lt / 1.8), clamp((lt - 1.2) / 3.0), t)

            rx, rw = 744, 496
            draw.text((rx, 82), sanitize_text(ast["nameJa"]), font=get_font("serif_b", 26 if len(ast["nameJa"]) > 13 else 32), fill=(244, 248, 255, int(255 * fade)))
            draw.text((rx, 128), sanitize_text(f"{ast['seasonLabel']}  ·  方角：{ast['direction']}"), font=get_font("sans_b", 15), fill=(ast_col[0], ast_col[1], ast_col[2], int(245 * fade)))

            draw.rounded_rectangle([rx, 164, rx + rw, 670], radius=14, fill=(16, 26, 45, int(222 * fade)), outline=COL_BORDER, width=1)
            draw.text((rx + 18, 178), "目印を形づくる星", font=get_font("sans_b", 15), fill=(226, 184, 107, int(248 * fade)))
            ry = 212
            row_h = min(68, max(54, int(430 / max(1, len(ast_stars)))))
            for idx, st in enumerate(ast_stars):
                sa = fade * ease_out_cubic(clamp((lt - 0.3 - idx * 0.25) / 0.45))
                if sa <= 0.02:
                    continue
                draw.rounded_rectangle([rx + 16, ry, rx + rw - 16, ry + row_h - 8], radius=8, fill=(22, 35, 58, int(220 * sa)))
                stamp_star(canvas, rx + 36, ry + (row_h - 8) / 2, spec_rgb(st["spec"]), 4.0, opacity=sa)
                draw.text((rx + 56, ry + 7), sanitize_text(st["nameJa"]), font=get_font("sans_b", 16), fill=(242, 246, 255, int(250 * sa)))
                c_short = st["constNameJa"].split("（")[0]
                draw.text((rx + 56, ry + 29), f"{c_short} · {st['mag']:.2f}等 · 約{st['distLy']:,}光年", font=get_font("mono", 12), fill=(165, 184, 212, int(235 * sa)))
                ry += row_h

            draw_header_and_progress(canvas, "季節の目印", f"STAR-HOPPING · {ast['seasonLabel']}", t / t3)
            return canvas

        lt = t - t2
        dur = t3 - t2
        fade = ease_out_cubic(lt / 0.35) * (1.0 - ease_in_out_cubic(clamp((lt - (dur - 0.3)) / 0.3)))
        draw_wide_asterism_chart(canvas, (40, 82, 540, 588), 1.0, 1.0, t)
        rx, rw = 604, 636
        draw_info_card(draw, rx, 82, rw, 210, "この目印の特長", ast["summary"], accent=ast_col, alpha=fade, max_lines=5)
        draw_info_card(draw, rx, 312, rw, 230, "夜空での見つけ方", ast["howTo"], accent=COL_GOLD, alpha=fade * ease_out_cubic(clamp((lt - 0.3) / 0.45)), max_lines=6)
        draw_info_card(draw, rx, 562, rw, 108, "観察のベスト条件", f"時期：{ast['seasonLabel']} ／ 方角：{ast['direction']}（21時頃が見頃の目安）", accent=COL_LIVE, alpha=fade * ease_out_cubic(clamp((lt - 0.55) / 0.45)), max_lines=2)
        draw_header_and_progress(canvas, "季節の目印", "OBSERVATION GUIDE", t / t3)
        return canvas

    return {
        "id": f"ast-{ast['id']}",
        "category": "asterism",
        "categoryLabel": "季節の大三角・目印",
        "title": f"{ast['nameJa']}の見つけ方",
        "subtitle": f"{ast['seasonLabel']} · {ast['direction']}",
        "durationSec": round(total, 1),
        "posterFrame": int(6.8 * FPS),
        "mood": ast["season"],
        "targetType": "asterism",
        "targetId": ast["id"],
        "tags": [ast["nameJa"], ast["seasonLabel"], ast["direction"]],
        "render": render,
        "totalFrames": int(round(total * FPS)),
        "adStart": t3,
    }


# --- 3. 12-MONTH OBSERVATION CALENDAR (12 videos) ---
def make_month_renderer(mobj: dict, data: dict):
    t1 = 2.2
    t2 = 8.9
    t3 = 12.7
    total = t3 + AD_DURATION
    mnum = mobj["month"]
    bg_stars = make_bg_stars(f"month-{mnum:02d}", 100)
    const_map = {c["id"]: c for c in data["constellations"]}
    prime_consts = [const_map[cid] for cid in mobj["primeConstellations"] if cid in const_map]

    def render(frame_idx: int) -> Image.Image:
        t = frame_idx / FPS
        if t >= t3:
            return render_hisator_ad_frame(bg_stars, t - t3, t)
        canvas = render_starfield_frame(bg_stars, t)
        draw = ImageDraw.Draw(canvas, "RGBA")

        if t < t1:
            render_title_scene(
                canvas,
                kicker=f"MONTHLY STARGAZING CALENDAR · {mnum:02d} / 12",
                title=f"{mnum}月の日本の星空",
                subtitle=mobj["title"].split("—")[-1].strip() if "—" in mobj["title"] else mobj["title"],
                highlight=mobj["directionNote"],
                badges=[f"{mnum}月15日 19:00〜23:00 JST", f"主役星座 {len(prime_consts)}選"],
                lt=t,
                dur=t1,
            )
            draw_header_and_progress(canvas, "12ヶ月観察暦", f"TOKYO · {mnum}月", t / t3, alpha=ease_out_cubic(t / 0.4))
            return canvas

        if t < t2:
            lt = t - t1
            dur = t2 - t1
            fade = ease_out_cubic(lt / 0.35) * (1.0 - ease_in_out_cubic(clamp((lt - (dur - 0.3)) / 0.3)))
            frac = ease_in_out_cubic(clamp(lt / (dur - 0.5)))
            hour_jst = 19.0 + 4.0 * frac
            hh = int(hour_jst)
            mm = int((hour_jst - hh) * 60)

            draw_all_sky_dome(canvas, data, cx=340, cy=404, R=240, month=mnum, hour_jst=hour_jst, highlight_const_ids=mobj["primeConstellations"], t=t)

            draw_pill(
                draw,
                40,
                74,
                f"東京 {mnum}月15日  {hh:02d}:{mm:02d} JST  (日周運動タイムラプス)",
                get_font("mono_b", 13),
                bg=(16, 26, 45, 225),
                border=(226, 184, 107, 155),
                fg=(244, 214, 148, 255),
                pad_x=12,
                pad_y=5,
            )

            rx, rw = 656, 584
            draw.text((rx, 80), f"{mnum}月の星空（東京・21時頃）", font=get_font("serif_b", 30), fill=(244, 248, 255, int(255 * fade)))
            sub_t = mobj["title"].split("—")[-1].strip() if "—" in mobj["title"] else mobj["title"]
            draw.text((rx, 124), sanitize_text(sub_t), font=get_font("sans_b", 16), fill=(226, 184, 107, int(248 * fade)))

            draw.rounded_rectangle([rx, 162, rx + rw, 358], radius=12, fill=(16, 26, 45, int(222 * fade)), outline=COL_BORDER, width=1)
            draw.text((rx + 18, 174), f"{mnum}月の見頃・主役星座（金色ハイライト）", font=get_font("sans_b", 15), fill=(226, 184, 107, int(248 * fade)))
            cx_chip, cy_chip = rx + 18, 208
            for c in prime_consts:
                lbl = f"★ {c['nameJa'].split('（')[0]}"
                f_c = get_font("sans_b", 15)
                cw = int(math.ceil(f_c.getlength(lbl))) + 26
                if cx_chip + cw > rx + rw - 16:
                    cx_chip = rx + 18
                    cy_chip += 42
                draw_pill(draw, cx_chip, cy_chip, lbl, f_c, bg=(226, 184, 107, int(36 * fade)), border=(226, 184, 107, int(150 * fade)), fg=(248, 224, 158, int(250 * fade)), pad_x=13, pad_y=6)
                cx_chip += cw + 10
            draw.text((rx + 18, 304), sanitize_text(f"主な目印：{mobj['asterisms']}"), font=get_font("sans", 15), fill=(142, 208, 246, int(240 * fade)))

            draw_info_card(draw, rx, 376, rw, 146, "見る方角・配置（21時頃）", mobj["directionNote"], accent=COL_SKY, alpha=fade, max_lines=4)
            draw_info_card(draw, rx, 536, rw, 134, f"{mnum}月の注目天文トピック", mobj["event"], accent=COL_LIVE, alpha=fade, max_lines=4)

            draw_header_and_progress(canvas, "12ヶ月観察暦", f"ALL-SKY DOME · {mnum}月", t / t3)
            return canvas

        lt = t - t2
        dur = t3 - t2
        fade = ease_out_cubic(lt / 0.35) * (1.0 - ease_in_out_cubic(clamp((lt - (dur - 0.3)) / 0.3)))
        draw_all_sky_dome(canvas, data, cx=340, cy=404, R=240, month=mnum, hour_jst=21.0, highlight_const_ids=mobj["primeConstellations"], t=t)
        draw_pill(draw, 40, 74, f"{mnum}月15日 21:00 JST（ベスト観望時刻）", get_font("mono_b", 13), bg=(20, 52, 42, 225), border=(78, 201, 149, 175), fg=(140, 235, 195, 255), pad_x=12, pad_y=5)

        rx, rw = 656, 584
        draw_info_card(draw, rx, 110, rw, 170, f"{mnum}月のハイライト", mobj["event"], accent=COL_GOLD, alpha=fade, max_lines=5)
        draw_info_card(draw, rx, 300, rw, 170, "まず探したい目印", f"「{mobj['asterisms']}」を最初に空で見つけ、そこから周囲の星座へ星をたどると迷わない。", accent=COL_SKY, alpha=fade, max_lines=5)
        draw_info_card(draw, rx, 490, rw, 150, "ライブ星空マップで再現", f"本サイトの12ヶ月カレンダーから「{mnum}月15日 21時の星空をマップで再現」を押すと、現在地からの方角と高度を詳しく確認できる。", accent=COL_LIVE, alpha=fade, max_lines=4)
        draw_header_and_progress(canvas, "12ヶ月観察暦", f"MONTHLY HIGHLIGHTS · {mnum}月", t / t3)
        return canvas

    return {
        "id": f"month-{mnum:02d}",
        "category": "calendar",
        "categoryLabel": "12ヶ月観察カレンダー",
        "title": f"{mnum}月の日本の星空（全天タイムラプス）",
        "subtitle": mobj["title"].split("—")[-1].strip() if "—" in mobj["title"] else mobj["title"],
        "durationSec": round(total, 1),
        "posterFrame": int(6.2 * FPS),
        "mood": mobj["season"],
        "targetType": "month",
        "targetId": str(mnum),
        "tags": [f"{mnum}月", mobj["asterisms"], mobj["event"]],
        "render": render,
        "totalFrames": int(round(total * FPS)),
        "adStart": t3,
    }


# --- 4. SOLAR SYSTEM: MOON + 5 PLANETS (6 videos) ---
PLANET_SPECS = {
    "mercury": {"orbit_r": 0.42, "speed": 4.15, "radius_px": 76, "dist": "0.39 AU", "period": "約88日", "detail": "太陽に最も近い最小の惑星。日没直後の西低空か日の出前の東低空で、最大離角の時期が狙い目。"},
    "venus":   {"orbit_r": 0.64, "speed": 1.62, "radius_px": 92, "dist": "0.72 AU", "period": "約225日", "detail": "厚い硫酸の雲が太陽光を強く反射し、最大−4等級を超える圧倒的な白さで輝く「宵の明星・明けの明星」。"},
    "mars":    {"orbit_r": 1.32, "speed": 0.53, "radius_px": 84, "dist": "1.52 AU", "period": "約687日", "detail": "地表の酸化鉄による赤橙色の輝きが特徴。約2年2ヶ月ごとの接近期には−2等級まで明るく輝く。"},
    "jupiter": {"orbit_r": 1.72, "speed": 0.24, "radius_px": 112, "dist": "5.20 AU", "period": "約11.9年", "detail": "太陽系最大のガス惑星。クリーム色の強い光で、双眼鏡でも木星の両脇に並ぶ4つのガリレオ衛星が見える。"},
    "saturn":  {"orbit_r": 2.08, "speed": 0.14, "radius_px": 94, "dist": "9.54 AU", "period": "約29.5年", "detail": "氷と岩石の粒子からなる美しい環を持つ惑星。落ち着いた黄金色で輝き、小型望遠鏡でも環を確認できる。"},
}


def build_moon_static_maps(R: int):
    size = R * 2 + 4
    half = size // 2
    yy, xx = np.mgrid[-half:half, -half:half].astype(np.float32)
    nx = xx / R
    ny = yy / R
    r2 = nx * nx + ny * ny
    nz = np.sqrt(np.maximum(0.0, 1.0 - r2))
    edge_a = np.clip((1.0 - np.sqrt(r2)) * R * 1.4, 0.0, 1.0)

    # Organic lunar maria + multi-scale soft craters (zero grid artifacts!)
    maria = np.full_like(nx, 0.93)
    patches = [
        (-0.26, -0.18, 0.34, 0.28, 0.16),
        (0.24, -0.06, 0.28, 0.24, 0.15),
        (-0.04, -0.34, 0.26, 0.18, 0.12),
        (0.14, 0.24, 0.22, 0.18, 0.10),
        (-0.42, 0.12, 0.20, 0.22, 0.11),
        (0.42, -0.18, 0.16, 0.16, 0.13),
    ]
    for px, py, sx, sy, dep in patches:
        maria -= dep * np.exp(-(((nx - px) / sx) ** 2 + ((ny - py) / sy) ** 2))
    rng = np.random.default_rng(1969)
    for _ in range(36):
        cx_c = float(rng.uniform(-0.8, 0.8))
        cy_c = float(rng.uniform(-0.8, 0.8))
        cr = float(rng.uniform(0.035, 0.11))
        d_c = np.sqrt((nx - cx_c) ** 2 + (ny - cy_c) ** 2)
        rim = 0.045 * np.exp(-((d_c - cr) / (cr * 0.28)) ** 2)
        pit = 0.055 * np.exp(-(d_c / (cr * 0.72)) ** 2)
        maria += rim - pit
    maria = np.clip(maria, 0.56, 1.02)
    return size, half, nx, nz, maria, edge_a


def make_moon_renderer():
    t1 = 2.2
    t2 = 8.8
    t3 = 12.7
    total = t3 + AD_DURATION
    bg_stars = make_bg_stars("solar-moon", 105)
    map_155 = build_moon_static_maps(155)
    map_145 = build_moon_static_maps(145)

    def draw_moon_phase(canvas: Image.Image, cx: int, cy: int, maps, phase_frac: float):
        size, half, nx, nz, maria, edge_a = maps
        ang = phase_frac * math.tau
        sx = math.sin(ang)
        sz = -math.cos(ang)
        lit = np.clip((nx * sx + nz * sz) * 2.3, 0.0, 1.0)
        bright = np.clip((0.085 + 0.915 * lit) * maria, 0.0, 1.0)
        arr = np.zeros((size, size, 4), dtype=np.uint8)
        arr[:, :, 0] = (246 * bright).astype(np.uint8)
        arr[:, :, 1] = (238 * bright).astype(np.uint8)
        arr[:, :, 2] = (208 * bright).astype(np.uint8)
        arr[:, :, 3] = (edge_a * 255).astype(np.uint8)
        paste_rgba(canvas, Image.fromarray(arr, mode="RGBA"), (cx - half, cy - half))

    def phase_name_ja(age: float) -> str:
        if age < 1.5 or age >= 28.0: return "新月"
        if age < 6.0: return "三日月・細い月"
        if age < 9.0: return "上弦の月"
        if age < 13.5: return "十三夜・満ちゆく月"
        if age < 16.5: return "満月"
        if age < 21.0: return "十六夜〜更待月"
        if age < 24.0: return "下弦の月"
        return "有明の月"

    def render(frame_idx: int) -> Image.Image:
        t = frame_idx / FPS
        if t >= t3:
            return render_hisator_ad_frame(bg_stars, t - t3, t)
        canvas = render_starfield_frame(bg_stars, t)
        draw = ImageDraw.Draw(canvas, "RGBA")

        if t < t1:
            render_title_scene(
                canvas,
                kicker="SOLAR SYSTEM GUIDE · MOON",
                title="月の満ち欠けと月齢観察ガイド",
                subtitle="Moon  ·  朔望周期 約29.53日",
                highlight="新月・三日月・上弦・満月・下弦の移り変わりと、クレーター観察の好機を知る",
                badges=["太陽系ガイド", "最大 −12.6等", "双眼鏡でクレーター観察"],
                lt=t,
                dur=t1,
            )
            draw_header_and_progress(canvas, "惑星・月ガイド", "LUNAR PHASES", t / t3, alpha=ease_out_cubic(t / 0.4))
            return canvas

        if t < t2:
            lt = t - t1
            dur = t2 - t1
            fade = ease_out_cubic(lt / 0.35) * (1.0 - ease_in_out_cubic(clamp((lt - (dur - 0.3)) / 0.3)))
            phase_frac = (lt / (dur - 0.4)) % 1.0
            age = phase_frac * 29.53
            illum = int(round((1.0 - math.cos(phase_frac * math.tau)) * 50))
            pname = phase_name_ja(age)

            draw.rounded_rectangle([40, 82, 590, 670], radius=16, fill=(10, 17, 32, 224), outline=COL_BORDER_STRONG, width=1)
            draw_moon_phase(canvas, 315, 324, map_155, phase_frac)
            draw_centered_text(draw, 315, 512, pname, get_font("serif_b", 32), (246, 236, 198, int(255 * fade)))
            draw_centered_text(draw, 315, 560, f"月齢 {age:4.1f} 日   ·   輝面比 {illum:3d}%", get_font("mono_b", 19), (142, 208, 246, int(240 * fade)))
            gx0, gy0, gw = 95, 608, 440
            draw.rounded_rectangle([gx0, gy0, gx0 + gw, gy0 + 10], radius=5, fill=(30, 44, 72, 220))
            draw.rounded_rectangle([gx0, gy0, gx0 + max(10, int(gw * phase_frac)), gy0 + 10], radius=5, fill=(244, 214, 148, 240))
            for lbl_m, pos_m in [("新月", 0.0), ("上弦", 0.25), ("満月", 0.5), ("下弦", 0.75), ("新月", 1.0)]:
                f_sm = get_font("sans", 12)
                draw.text((gx0 + gw * pos_m - f_sm.getlength(lbl_m) / 2, gy0 + 18), lbl_m, font=f_sm, fill=COL_TEXT_MUTED)

            rx, rw = 618, 622
            draw_info_card(draw, rx, 82, rw, 134, "なぜ満ち欠けするのか？", "月は自ら光らず太陽の光を反射している。地球の周りを約29.5日かけて公転することで、太陽に照らされる面の見え方が変化する。", accent=COL_GOLD, alpha=fade, max_lines=4)
            draw_info_card(draw, rx, 232, rw, 134, "クレーター観察のベストタイミング", "満月より「上弦・下弦の頃」がおすすめ。光と影の境界（欠け際）に長い影が伸び、双眼鏡でもクレーターの凹凸が立体的に浮かぶ。", accent=COL_SKY, alpha=fade, max_lines=4)
            draw_info_card(draw, rx, 382, rw, 134, "月の出は毎日 約50分 遅くなる", "三日月は夕方すぐ西の空に沈み、上弦は夕方に南中、満月は日没とともに東から昇り一晩中輝く。", accent=COL_LIVE, alpha=fade, max_lines=4)
            draw_info_card(draw, rx, 532, rw, 138, "星空観察と月明かりの関係", "満月の夜は空が明るく淡い天の川は見えにくい。星雲・天の川・流星群を狙うなら「新月前後」や月の沈んだ時間帯を選ぶ。", accent=COL_CORAL, alpha=fade, max_lines=4)

            draw_header_and_progress(canvas, "惑星・月ガイド", "MOON · 29.53 DAYS CYCLE", t / t3)
            return canvas

        lt = t - t2
        dur = t3 - t2
        fade = ease_out_cubic(lt / 0.35) * (1.0 - ease_in_out_cubic(clamp((lt - (dur - 0.3)) / 0.3)))
        draw.rounded_rectangle([40, 82, 480, 670], radius=16, fill=(10, 17, 32, 224), outline=COL_BORDER_STRONG, width=1)
        draw_moon_phase(canvas, 260, 340, map_145, 0.25)
        draw_centered_text(draw, 260, 520, "上弦の月（月齢 約7.4）", get_font("serif_b", 24), (244, 214, 148, int(250 * fade)))
        draw_centered_text(draw, 260, 560, "クレーターの陰影が最も美しい時期", get_font("sans", 15), (186, 201, 222, int(235 * fade)))

        rx, rw = 508, 732
        draw_info_card(draw, rx, 110, rw, 164, "今夜の月齢をリアルタイム確認", "ライブ星空マップ右側の「月の状態」と「惑星・月」タブで、今夜の月齢・輝面比・月の出／月の入り時刻・現在の方角と高度を即座にチェックできる。", accent=COL_GOLD, alpha=fade, max_lines=5)
        draw_info_card(draw, rx, 300, rw, 164, "肉眼＆双眼鏡の観察ポイント", "肉眼では「うさぎの餅つき」に見える暗い海（玄武岩の平原）を観察。7〜10倍の双眼鏡があれば、ティコやコペルニクスなど大きなクレーターも捉えられる。", accent=COL_SKY, alpha=fade, max_lines=5)
        draw_info_card(draw, rx, 490, rw, 150, "まとめ", "月齢を意識して空を見上げるだけで、月そのものの観察も、暗い天の川や流星群の遠征計画も格段に楽しくなる。", accent=COL_LIVE, alpha=fade, max_lines=4)
        draw_header_and_progress(canvas, "惑星・月ガイド", "MOON OBSERVING TIPS", t / t3)
        return canvas

    return {
        "id": "solar-moon",
        "category": "solar",
        "categoryLabel": "惑星・月ガイド",
        "title": "月の満ち欠け・月齢観察ガイド",
        "subtitle": "Moon · 29.53日の周期とクレーター観察",
        "durationSec": round(total, 1),
        "posterFrame": int(4.1 * FPS),
        "mood": "solar",
        "targetType": "solar",
        "targetId": "moon",
        "tags": ["月", "Moon", "月齢", "満月", "三日月", "上弦"],
        "render": render,
        "totalFrames": int(round(total * FPS)),
        "adStart": t3,
    }


def make_planet_globe_sprite(pid: str, R: int) -> Image.Image:
    """Pre-compute shaded astronomical planet globe sprite once (super fast & crisp)."""
    size = R * 2 + 4
    half = size // 2
    yy, xx = np.mgrid[-half:half, -half:half].astype(np.float32)
    nx = xx / R
    ny = yy / R
    r2 = nx * nx + ny * ny
    inside = r2 <= 1.0
    nz = np.sqrt(np.maximum(0.0, 1.0 - r2))
    light = np.clip(0.22 + 0.86 * (nx * (-0.52) + ny * (-0.32) + nz * 0.79), 0.08, 1.15)
    lon = np.arctan2(nx, np.maximum(0.05, nz))

    arr = np.zeros((size, size, 4), dtype=np.uint8)
    if pid == "mercury":
        base_r, base_g, base_b = 186, 192, 202
        tex = 0.90 + 0.10 * np.sin(lon * 5.0) * np.cos(ny * 7.0) + 0.06 * np.sin(lon * 10.0 + ny * 8.0)
    elif pid == "venus":
        base_r, base_g, base_b = 248, 228, 178
        tex = 0.95 + 0.06 * np.sin(ny * 7.0 + np.sin(lon * 2.0))
    elif pid == "mars":
        base_r, base_g, base_b = 224, 114, 78
        tex = 0.88 + 0.14 * np.sin(lon * 3.0 + ny * 3.0) * np.cos(ny * 4.5)
    elif pid == "jupiter":
        base_r, base_g, base_b = 232, 206, 166
        tex = 0.86 + 0.14 * np.sin(ny * 14.0) + 0.06 * np.cos(ny * 26.0 + lon * 0.5)
    else:
        base_r, base_g, base_b = 232, 208, 152
        tex = 0.92 + 0.08 * np.sin(ny * 11.0)

    r_ch = np.clip(base_r * tex * light, 0, 255)
    g_ch = np.clip(base_g * tex * light, 0, 255)
    b_ch = np.clip(base_b * tex * light, 0, 255)

    if pid == "mars":
        cap = (ny < -0.78) & inside
        r_ch = np.where(cap, 244 * light, r_ch)
        g_ch = np.where(cap, 240 * light, g_ch)
        b_ch = np.where(cap, 236 * light, b_ch)
    if pid == "jupiter":
        grs = (((nx - 0.16) / 0.22) ** 2 + ((ny - 0.28) / 0.12) ** 2) < 1.0
        r_ch = np.where(grs, np.clip(226 * light, 0, 255), r_ch)
        g_ch = np.where(grs, np.clip(118 * light, 0, 255), g_ch)
        b_ch = np.where(grs, np.clip(82 * light, 0, 255), b_ch)

    edge_a = np.clip((1.0 - np.sqrt(r2)) * R * 1.4, 0.0, 1.0)
    arr[:, :, 0] = r_ch.astype(np.uint8)
    arr[:, :, 1] = g_ch.astype(np.uint8)
    arr[:, :, 2] = b_ch.astype(np.uint8)
    arr[:, :, 3] = (edge_a * 255).astype(np.uint8)
    return Image.fromarray(arr, mode="RGBA")


def make_planet_renderer(planet: dict):
    pid = planet["id"]
    ps = PLANET_SPECS[pid]
    t1 = 2.2
    t2 = 8.8
    t3 = 12.7
    total = t3 + AD_DURATION
    bg_stars = make_bg_stars("solar-" + pid, 105)
    pcol = hex_to_rgb(planet["color"])
    globe_big = make_planet_globe_sprite(pid, ps["radius_px"])
    globe_sm = make_planet_globe_sprite(pid, int(ps["radius_px"] * 0.90))

    def draw_planet_with_extras(canvas: Image.Image, globe: Image.Image, R: int, cx: int, cy: int, t: float):
        draw = ImageDraw.Draw(canvas, "RGBA")
        # Gentle floating bob
        cy_f = int(round(cy + math.sin(t * 1.4) * 4))
        if pid == "saturn":
            for rr_w, rr_h, col in [(R * 2.25, R * 0.62, (226, 198, 145, 195)), (R * 1.92, R * 0.52, (186, 160, 114, 145)), (R * 1.62, R * 0.44, (240, 215, 165, 205))]:
                draw.arc([cx - rr_w, cy_f - rr_h, cx + rr_w, cy_f + rr_h], start=180, end=360, fill=col, width=9)
        paste_rgba(canvas, globe, (cx - globe.width // 2, cy_f - globe.height // 2))
        if pid == "saturn":
            for rr_w, rr_h, col in [(R * 2.25, R * 0.62, (236, 210, 158, 225)), (R * 1.92, R * 0.52, (192, 166, 120, 175)), (R * 1.62, R * 0.44, (246, 224, 176, 230))]:
                draw.arc([cx - rr_w, cy_f - rr_h, cx + rr_w, cy_f + rr_h], start=0, end=180, fill=col, width=9)
        if pid == "jupiter":
            for dist_m, spd, ph in [(1.52, 1.8, 0.2), (1.84, 1.1, 2.1), (2.16, 0.72, 4.0), (2.48, 0.45, 5.2)]:
                mx = cx + math.cos(t * spd + ph) * R * dist_m
                my = cy_f + math.sin(t * spd + ph) * R * 0.16
                stamp_star(canvas, mx, my, (248, 238, 206), 2.8, opacity=0.95)

    def draw_orbit_diagram(canvas: Image.Image, box: tuple[int, int, int, int], t: float):
        x0, y0, bw, bh = box
        draw = ImageDraw.Draw(canvas, "RGBA")
        draw.rounded_rectangle([x0, y0, x0 + bw, y0 + bh], radius=14, fill=(10, 17, 32, 224), outline=COL_BORDER, width=1)
        cx, cy = x0 + bw / 2.0, y0 + bh / 2.0 + 10
        max_r = min(bw, bh) * 0.40
        scale_u = max_r / max(1.15, ps["orbit_r"])

        stamp_star(canvas, cx, cy, (255, 224, 130), 7.5, opacity=1.0, spikes=True)
        r_e = 1.0 * scale_u
        draw.ellipse([cx - r_e, cy - r_e, cx + r_e, cy + r_e], outline=(126, 200, 242, 135), width=2)
        r_p = ps["orbit_r"] * scale_u
        draw.ellipse([cx - r_p, cy - r_p, cx + r_p, cy + r_p], outline=(pcol[0], pcol[1], pcol[2], 195), width=2)

        ang_e = -0.6 + t * 0.65
        ang_p = 0.4 + t * 0.65 * ps["speed"]
        ex, ey = cx + math.cos(ang_e) * r_e, cy + math.sin(ang_e) * r_e
        px, py = cx + math.cos(ang_p) * r_p, cy + math.sin(ang_p) * r_p

        draw.line([(ex, ey), (px, py)], fill=(226, 184, 107, 145), width=1)
        draw.ellipse([ex - 6, ey - 6, ex + 6, ey + 6], fill=(95, 185, 255, 255), outline=(255, 255, 255, 230), width=1)
        draw.ellipse([px - 8, py - 8, px + 8, py + 8], fill=(pcol[0], pcol[1], pcol[2], 255), outline=(255, 255, 255, 235), width=1)

        draw.text((x0 + 16, y0 + 12), f"太陽・地球・{planet['nameJa']}の軌道イメージ（太陽距離 {ps['dist']}）", font=get_font("sans_b", 13), fill=COL_GOLD)
        draw.text((ex + 10, ey - 8), "地球", font=get_font("sans", 12), fill=COL_SKY)
        draw.text((px + 11, py - 8), planet["nameJa"], font=get_font("sans_b", 13), fill=pcol)

    def render(frame_idx: int) -> Image.Image:
        t = frame_idx / FPS
        if t >= t3:
            return render_hisator_ad_frame(bg_stars, t - t3, t)
        canvas = render_starfield_frame(bg_stars, t)
        draw = ImageDraw.Draw(canvas, "RGBA")

        if t < t1:
            zone = "内惑星（地球より内側）" if ps["orbit_r"] < 1.0 else "外惑星（地球より外側）"
            render_title_scene(
                canvas,
                kicker=f"SOLAR SYSTEM PLANET · {planet['nameEn'].upper()}",
                title=f"{planet['nameJa']}の観察ガイド",
                subtitle=f"{planet['nameEn']}  ·  公転周期 {ps['period']}  ·  平均距離 {ps['dist']}",
                highlight=planet["tip"],
                badges=[zone, f"明るさ目安 約{planet['mag']}等", "肉眼5大惑星"],
                lt=t,
                dur=t1,
            )
            draw_header_and_progress(canvas, "惑星・月ガイド", planet["nameEn"].upper(), t / t3, alpha=ease_out_cubic(t / 0.4))
            return canvas

        if t < t2:
            lt = t - t1
            dur = t2 - t1
            fade = ease_out_cubic(lt / 0.35) * (1.0 - ease_in_out_cubic(clamp((lt - (dur - 0.3)) / 0.3)))

            draw.rounded_rectangle([40, 82, 540, 670], radius=16, fill=(10, 17, 32, 224), outline=COL_BORDER_STRONG, width=1)
            draw_planet_with_extras(canvas, globe_big, ps["radius_px"], 290, 324, t)
            draw_centered_text(draw, 290, 496, planet["nameJa"], get_font("serif_b", 36), (244, 248, 255, int(255 * fade)))
            draw_centered_text(draw, 290, 548, f"{planet['nameEn']}  ·  太陽から {ps['dist']}", get_font("mono", 17), (pcol[0], pcol[1], pcol[2], int(245 * fade)))
            draw_centered_text(draw, 290, 584, f"公転周期：{ps['period']}  ／  明るさ目安：{planet['mag']}等", get_font("sans", 15), (186, 201, 222, int(235 * fade)))

            draw_orbit_diagram(canvas, (566, 82, 674, 336), t)
            draw_info_card(draw, 566, 434, 674, 110, "夜空での見つけ方", planet["tip"], accent=COL_GOLD, alpha=fade, max_lines=3)
            draw_info_card(draw, 566, 558, 674, 112, "惑星の特徴・観察ポイント", ps["detail"], accent=COL_SKY, alpha=fade, max_lines=3)

            draw_header_and_progress(canvas, "惑星・月ガイド", f"ORBIT & APPEARANCE · {planet['nameEn'].upper()}", t / t3)
            return canvas

        lt = t - t2
        dur = t3 - t2
        fade = ease_out_cubic(lt / 0.35) * (1.0 - ease_in_out_cubic(clamp((lt - (dur - 0.3)) / 0.3)))
        draw.rounded_rectangle([40, 82, 460, 670], radius=16, fill=(10, 17, 32, 224), outline=COL_BORDER_STRONG, width=1)
        draw_planet_with_extras(canvas, globe_sm, int(ps["radius_px"] * 0.90), 250, 330, t)
        draw_centered_text(draw, 250, 500, f"{planet['nameJa']} ({planet['nameEn']})", get_font("serif_b", 26), (244, 248, 255, int(255 * fade)))
        draw_centered_text(draw, 250, 544, "黄道（太陽の通り道）付近を移動", get_font("sans", 15), (226, 184, 107, int(240 * fade)))

        rx, rw = 486, 754
        draw_info_card(draw, rx, 106, rw, 166, "恒星との見分け方", "惑星は恒星に比べて見かけの大きさがわずかに広いため、大気の揺らぎによる「チカチカとした瞬き」が少ない。落ち着いた強い光が黄道沿いに見えたら惑星のサイン。", accent=COL_GOLD, alpha=fade, max_lines=5)
        draw_info_card(draw, rx, 294, rw, 174, f"{planet['nameJa']}の観望ハイライト", ps["detail"], accent=COL_SKY, alpha=fade, max_lines=5)
        draw_info_card(draw, rx, 490, rw, 152, "今夜の位置をライブ確認", "星空マップの「惑星・月」タブを選ぶと、今日の現在地から見た出／南中／入り時刻と正確な方角・高度を確認できる。", accent=COL_LIVE, alpha=fade, max_lines=4)
        draw_header_and_progress(canvas, "惑星・月ガイド", f"OBSERVING · {planet['nameEn'].upper()}", t / t3)
        return canvas

    return {
        "id": f"solar-{pid}",
        "category": "solar",
        "categoryLabel": "惑星・月ガイド",
        "title": f"{planet['nameJa']}（{planet['nameEn']}）観察ガイド",
        "subtitle": f"公転周期 {ps['period']} · {planet['tip'][:28]}…",
        "durationSec": round(total, 1),
        "posterFrame": int(5.4 * FPS),
        "mood": "solar",
        "targetType": "solar",
        "targetId": pid,
        "tags": [planet["nameJa"], planet["nameEn"], "惑星", "太陽系"],
        "render": render,
        "totalFrames": int(round(total * FPS)),
        "adStart": t3,
    }


# --- 5. DEEP SKY OBJECTS (8 videos) ---
def build_dso_eyepiece_base(dso: dict, size: int) -> Image.Image:
    """Pre-render crisp optical eyepiece visualization ONCE per DSO video."""
    half = size // 2
    yy, xx = np.mgrid[-half:half, -half:half].astype(np.float32)
    r_norm = np.sqrt(xx * xx + yy * yy) / half
    img_arr = np.zeros((size, size, 4), dtype=np.float32)
    img_arr[:, :, 0] = 7.0
    img_arr[:, :, 1] = 12.0
    img_arr[:, :, 2] = 24.0
    img_arr[:, :, 3] = 255.0

    did = dso["id"]
    rng = np.random.default_rng(abs(hash(did)) & 0xFFFFFFFF)

    if did == "m31":
        ang = -0.58
        ux = (xx * math.cos(ang) - yy * math.sin(ang)) / (half * 0.72)
        uy = (xx * math.sin(ang) + yy * math.cos(ang)) / (half * 0.24)
        d = np.sqrt(ux * ux + uy * uy)
        core = np.exp(-(d * 3.8) ** 1.5)
        disk = np.exp(-(d * 1.45) ** 1.25) * 0.68
        dust = 1.0 - 0.38 * np.exp(-((uy - 0.18) / 0.12) ** 2) * np.exp(-(ux / 0.65) ** 2)
        val = core + disk * dust
        img_arr[:, :, 0] += val * 245
        img_arr[:, :, 1] += val * 224
        img_arr[:, :, 2] += val * 195 + disk * 42
        for sx, sy, sr_g in [(half * 0.18, half * 0.22, 16), (-half * 0.28, -half * 0.34, 24)]:
            g = np.exp(-((xx - sx) ** 2 + (yy - sy) ** 2) / (sr_g * sr_g)) * 0.65
            img_arr[:, :, 0] += g * 220
            img_arr[:, :, 1] += g * 210
            img_arr[:, :, 2] += g * 200
    elif did in ("m42", "m8"):
        sx = xx / (half * 0.55)
        sy = yy / (half * 0.50)
        d = np.sqrt(sx * sx + sy * sy)
        swirl = np.sin(sx * 3.2 + sy * 2.1) * np.cos(sy * 3.6 - sx * 1.5)
        cloud = np.exp(-(d * 1.4) ** 1.5) * (0.65 + 0.35 * swirl)
        core = np.exp(-(d * 4.5) ** 1.8)
        if did == "m42":
            img_arr[:, :, 0] += cloud * 185 + core * 160
            img_arr[:, :, 1] += cloud * 125 + core * 235
            img_arr[:, :, 2] += cloud * 210 + core * 245
        else:
            img_arr[:, :, 0] += cloud * 225 + core * 185
            img_arr[:, :, 1] += cloud * 105 + core * 165
            img_arr[:, :, 2] += cloud * 145 + core * 190
    elif did == "m13":
        d = np.sqrt(xx * xx + yy * yy) / (half * 0.45)
        glow = np.exp(-(d * 2.2) ** 1.4) * 0.85
        img_arr[:, :, 0] += glow * 240
        img_arr[:, :, 1] += glow * 226
        img_arr[:, :, 2] += glow * 195
    elif did == "m45":
        pts = [(-0.22, -0.10), (-0.08, -0.18), (0.04, 0.02), (0.18, -0.06), (0.28, 0.08), (-0.16, 0.14), (0.06, 0.22)]
        for px, py in pts:
            gx = xx - px * half * 0.85
            gy = yy - py * half * 0.85
            neb = np.exp(-(gx * gx + gy * gy) / (38.0 ** 2)) * 0.36
            img_arr[:, :, 0] += neb * 110
            img_arr[:, :, 1] += neb * 175
            img_arr[:, :, 2] += neb * 255
    else:
        d = np.sqrt(xx * xx + yy * yy) / (half * 0.65)
        glow = np.exp(-(d * 1.8) ** 2) * 0.22
        img_arr[:, :, 0] += glow * 150
        img_arr[:, :, 1] += glow * 190
        img_arr[:, :, 2] += glow * 240

    vig = np.clip(1.0 - (r_norm ** 3.2) * 0.55, 0.2, 1.0)
    for c in range(3):
        img_arr[:, :, c] = np.clip(img_arr[:, :, c] * vig, 0, 255)
    clip_a = np.clip((1.0 - r_norm) * half * 1.2, 0.0, 1.0)
    img_arr[:, :, 3] = (clip_a * 255).astype(np.uint8)
    img_rgb = Image.fromarray(img_arr[:, :, :3].astype(np.uint8), mode="RGB")

    # Stamp cluster stars directly onto RGB eyepiece
    if did == "m45":
        sisters = [(-0.22, -0.10, 4.6), (-0.08, -0.18, 4.0), (0.04, 0.02, 5.2), (0.18, -0.06, 4.2), (0.28, 0.08, 3.8), (-0.16, 0.14, 3.7), (0.06, 0.22, 3.5)]
        for px, py, rad in sisters:
            stamp_star(img_rgb, half + px * half * 0.85, half + py * half * 0.85, (175, 220, 255), rad, spikes=True)
        for _ in range(35):
            ang_s, dist_s = rng.uniform(0, math.tau), rng.uniform(0.05, 0.85) * half
            stamp_star(img_rgb, half + math.cos(ang_s) * dist_s, half + math.sin(ang_s) * dist_s, (200, 225, 255), float(rng.uniform(1.0, 2.0)), opacity=0.75)
    elif did == "ngc869":
        for cx_o in (-half * 0.26, half * 0.26):
            for _ in range(48):
                ang_s = rng.uniform(0, math.tau)
                dist_s = abs(rng.normal(0, half * 0.16))
                sx, sy = half + cx_o + math.cos(ang_s) * dist_s, half + math.sin(ang_s) * dist_s
                if (sx - half) ** 2 + (sy - half) ** 2 < (half - 10) ** 2:
                    col = (255, 200, 145) if rng.random() < 0.15 else (188, 222, 255)
                    stamp_star(img_rgb, sx, sy, col, float(rng.uniform(1.1, 2.7)), opacity=0.9)
    elif did == "m13":
        for _ in range(180):
            ang_s = rng.uniform(0, math.tau)
            dist_s = abs(rng.normal(0, half * 0.22))
            sx, sy = half + math.cos(ang_s) * dist_s, half + math.sin(ang_s) * dist_s
            if (sx - half) ** 2 + (sy - half) ** 2 < (half - 8) ** 2:
                col = (255, 232, 182) if rng.random() < 0.4 else (228, 238, 255)
                stamp_star(img_rgb, sx, sy, col, float(rng.uniform(0.9, 2.0)), opacity=0.88)
    elif did == "m42":
        for dx_t, dy_t in [(-5, -4), (6, -3), (-3, 6), (5, 5)]:
            stamp_star(img_rgb, half + dx_t, half + dy_t, (210, 242, 255), 2.8, opacity=1.0)
        for _ in range(30):
            ang_s, dist_s = rng.uniform(0, math.tau), rng.uniform(0.12, 0.85) * half
            stamp_star(img_rgb, half + math.cos(ang_s) * dist_s, half + math.sin(ang_s) * dist_s, (220, 234, 255), float(rng.uniform(1.0, 2.1)), opacity=0.72)
    else:
        for _ in range(65):
            ang_s = rng.uniform(0, math.tau)
            dist_s = abs(rng.normal(0, half * 0.34))
            sx, sy = half + math.cos(ang_s) * dist_s, half + math.sin(ang_s) * dist_s
            if (sx - half) ** 2 + (sy - half) ** 2 < (half - 10) ** 2:
                col = (255, 224, 168) if rng.random() < 0.25 else (190, 222, 255)
                stamp_star(img_rgb, sx, sy, col, float(rng.uniform(1.1, 2.8)), opacity=0.88)

    # Apply circular alpha mask and reticle
    img_rgba = img_rgb.convert("RGBA")
    img_rgba.putalpha(Image.fromarray((clip_a * 255).astype(np.uint8), mode="L"))
    return img_rgba


def make_dso_renderer(dso: dict, data: dict):
    t1 = 2.2
    t2 = 8.4
    t3 = 12.2
    total = t3 + AD_DURATION
    bg_stars = make_bg_stars("dso-" + dso["id"], 105)
    host = next((c for c in data["constellations"] if c["id"] == dso["constId"]), data["constellations"][0])
    eye_390 = build_dso_eyepiece_base(dso, 390)
    eye_340 = eye_390.resize((340, 340), Image.Resampling.LANCZOS)

    def draw_eyepiece_with_reticle(canvas: Image.Image, eye: Image.Image, cx: int, cy: int, t: float):
        sz = eye.width
        paste_rgba(canvas, eye, (cx - sz // 2, cy - sz // 2))
        draw = ImageDraw.Draw(canvas, "RGBA")
        r = sz // 2 - 2
        draw.ellipse([cx - r, cy - r, cx + r, cy + r], outline=(226, 184, 107, 175), width=2)
        pr = 44 + 4 * math.sin(t * 2.5)
        draw.ellipse([cx - pr, cy - pr, cx + pr, cy + pr], outline=(78, 201, 149, 105), width=1)
        draw.line([(cx - pr - 16, cy), (cx - pr - 4, cy)], fill=(78, 201, 149, 130), width=1)
        draw.line([(cx + pr + 4, cy), (cx + pr + 16, cy)], fill=(78, 201, 149, 130), width=1)
        draw.line([(cx, cy - pr - 16), (cx, cy - pr - 4)], fill=(78, 201, 149, 130), width=1)
        draw.line([(cx, cy + pr + 4), (cx, cy + pr + 16)], fill=(78, 201, 149, 130), width=1)

    def render(frame_idx: int) -> Image.Image:
        t = frame_idx / FPS
        if t >= t3:
            return render_hisator_ad_frame(bg_stars, t - t3, t)
        canvas = render_starfield_frame(bg_stars, t)
        draw = ImageDraw.Draw(canvas, "RGBA")

        if t < t1:
            render_title_scene(
                canvas,
                kicker=f"DEEP-SKY OBJECT · {dso['code']}",
                title=dso["nameJa"],
                subtitle=f"{dso['code']}  ·  {dso['type']}  ·  約{dso['mag']:.1f}等",
                highlight=dso["desc"],
                badges=[dso["type"], f"所属：{host['nameJa'].split('（')[0]}", f"見頃：{host['bestMonthsText']}"],
                lt=t,
                dur=t1,
            )
            draw_header_and_progress(canvas, "星雲・星団・銀河", dso["code"], t / t3, alpha=ease_out_cubic(t / 0.4))
            return canvas

        if t < t2:
            lt = t - t1
            dur = t2 - t1
            fade = ease_out_cubic(lt / 0.35) * (1.0 - ease_in_out_cubic(clamp((lt - (dur - 0.3)) / 0.3)))

            draw.rounded_rectangle([40, 82, 560, 670], radius=16, fill=(10, 17, 32, 224), outline=COL_BORDER_STRONG, width=1)
            draw_eyepiece_with_reticle(canvas, eye_390, 300, 309, t)
            draw_centered_text(draw, 300, 524, f"{dso['nameJa']} ({dso['code']})", get_font("serif_b", 24), (244, 248, 255, int(255 * fade)))
            draw_centered_text(draw, 300, 562, f"{dso['type']}  ·  等級 {dso['mag']:.1f}等  ·  双眼鏡・望遠鏡イメージ", get_font("sans", 15), (140, 232, 192, int(240 * fade)))
            draw_centered_text(draw, 300, 594, f"赤経 {dso['ra']:.2f}h   赤緯 {dso['dec']:+.2f}° (J2000)", get_font("mono", 14), (132, 149, 176, int(225 * fade)))

            draw_constellation_chart_animated(
                canvas, host, (584, 82, 656, 366),
                star_prog=clamp(lt / 1.4), line_prog=clamp((lt - 0.6) / 1.6), label_prog=clamp((lt - 1.4) / 0.8),
                t=t, target_radec=(dso["ra"], dso["dec"]), compact=True,
            )
            draw_pill(draw, 600, 96, f"位置：{host['nameJa'].split('（')[0]} 内の緑の照準", get_font("sans_b", 13), bg=(18, 52, 40, 225), border=(78, 201, 149, 175), fg=(140, 235, 195, 255), pad_x=11, pad_y=4)

            draw_info_card(draw, 584, 464, 656, 206, "見え方・観察のポイント", f"{dso['desc']}\n\n見頃：{host['bestMonthsText']} ／ 方角：{host['directionSummary']}", accent=COL_LIVE, alpha=fade, max_lines=5)
            draw_header_and_progress(canvas, "星雲・星団・銀河", f"EYEPIECE & FINDER · {dso['code']}", t / t3)
            return canvas

        lt = t - t2
        dur = t3 - t2
        fade = ease_out_cubic(lt / 0.35) * (1.0 - ease_in_out_cubic(clamp((lt - (dur - 0.3)) / 0.3)))
        draw.rounded_rectangle([40, 82, 440, 670], radius=16, fill=(10, 17, 32, 224), outline=COL_BORDER_STRONG, width=1)
        draw_eyepiece_with_reticle(canvas, eye_340, 240, 300, t)
        draw_centered_text(draw, 240, 504, dso["code"], get_font("mono_b", 26), (78, 201, 149, int(250 * fade)))
        draw_centered_text(draw, 240, 544, dso["nameJa"], get_font("serif_b", 22), (244, 248, 255, int(250 * fade)))

        rx, rw = 466, 774
        draw_info_card(draw, rx, 102, rw, 168, "探し方の手順", f"まず{host['nameJa'].split('（')[0]}の明るい星を目印に方角を定める。{host['howToFind'][0]}", accent=COL_GOLD, alpha=fade, max_lines=5)
        draw_info_card(draw, rx, 290, rw, 168, "おすすめの観察機材・環境", "街明かりの少ない郊外や新月前後の夜が最適。7×50 などの低倍率・広視野双眼鏡があると淡い広がりや星の粒立ちが格段に見やすい。", accent=COL_SKY, alpha=fade, max_lines=5)
        draw_info_card(draw, rx, 478, rw, 166, "ライブ星空マップで「星雲・星団」をON", "トップの星空マップで「星雲・星団」レイヤーにチェックを入れると、今夜この天体が地平線の上にあるかと正確な方角・高度を確認できる。", accent=COL_LIVE, alpha=fade, max_lines=5)
        draw_header_and_progress(canvas, "星雲・星団・銀河", f"OBSERVATION TIPS · {dso['code']}", t / t3)
        return canvas

    return {
        "id": f"dso-{dso['id']}",
        "category": "dso",
        "categoryLabel": "星雲・星団・銀河",
        "title": f"{dso['nameJa']}（{dso['code']}）観望ガイド",
        "subtitle": f"{dso['type']} · {dso['mag']:.1f}等 · {host['nameJa'].split('（')[0]}",
        "durationSec": round(total, 1),
        "posterFrame": int(5.4 * FPS),
        "mood": "dso",
        "targetType": "dso",
        "targetId": dso["id"],
        "tags": [dso["nameJa"], dso["code"], dso["type"], host["nameJa"]],
        "render": render,
        "totalFrames": int(round(total * FPS)),
        "adStart": t3,
    }


# --- 6. 1ST-MAGNITUDE & BRIGHTEST STARS (19 videos) ---
def make_bright_star_renderer(star: dict, data: dict):
    t1 = 2.1
    t2 = 7.9
    t3 = 11.7
    total = t3 + AD_DURATION
    bg_stars = make_bg_stars("star-" + star["id"], 105)
    host = next((c for c in data["constellations"] if c["id"] == star["constId"]), data["constellations"][0])
    srgb = spec_rgb(star["spec"])
    sp_letter = (star["spec"] or "A")[0].upper()
    sp_order = ["O", "B", "A", "F", "G", "K", "M"]
    sp_idx = sp_order.index(sp_letter) if sp_letter in sp_order else 2

    def render(frame_idx: int) -> Image.Image:
        t = frame_idx / FPS
        if t >= t3:
            return render_hisator_ad_frame(bg_stars, t - t3, t)
        canvas = render_starfield_frame(bg_stars, t)
        draw = ImageDraw.Draw(canvas, "RGBA")

        if t < t1:
            render_title_scene(
                canvas,
                kicker=f"BRIGHTEST STAR #{star['rank']:02d}  ·  {star['bayer']}",
                title=star["nameJa"],
                subtitle=f"{host['nameJa']}  ·  実視等級 {star['mag']:.2f}等  ·  距離 約{star['distLy']:,}光年",
                highlight=f"スペクトル型 {SPEC_LABELS.get(sp_letter, sp_letter + '型')}",
                badges=[f"明るさ {star['mag']:.2f}等", f"{sp_letter}型星", f"見頃：{host['bestMonthsText']}"],
                lt=t,
                dur=t1,
            )
            draw_header_and_progress(canvas, "一等星図鑑", f"STAR #{star['rank']:02d}", t / t3, alpha=ease_out_cubic(t / 0.4))
            return canvas

        if t < t2:
            lt = t - t1
            dur = t2 - t1
            fade = ease_out_cubic(lt / 0.35) * (1.0 - ease_in_out_cubic(clamp((lt - (dur - 0.3)) / 0.3)))

            draw.rounded_rectangle([40, 82, 540, 670], radius=16, fill=(10, 17, 32, 224), outline=COL_BORDER_STRONG, width=1)
            pulse = 1.0 + 0.06 * math.sin(t * 3.2)
            stamp_star(canvas, 290, 286, srgb, 26.0 * pulse, opacity=0.95, spikes=True)
            stamp_star(canvas, 290, 286, (255, 255, 255), 10.5 * pulse, opacity=0.95, spikes=False)

            draw_centered_text(draw, 290, 444, star["nameJa"], get_font("serif_b", 28 if len(star["nameJa"]) > 8 else 36), (246, 249, 255, int(255 * fade)))
            draw_centered_text(draw, 290, 492, f"{star['bayer']}  ·  {star['mag']:.2f}等星  ·  約{star['distLy']:,}光年", get_font("mono_b", 16), (srgb[0], srgb[1], srgb[2], int(245 * fade)))

            draw.text((76, 540), "スペクトル型と表面温度（高温 青白 ← → 低温 赤）", font=get_font("sans", 13), fill=COL_TEXT_MUTED)
            bx0 = 76
            bw_cell = 58
            for i, sp_k in enumerate(sp_order):
                cx_b = bx0 + i * (bw_cell + 4)
                c_sp = SPEC_RGB[sp_k]
                is_cur = (i == sp_idx)
                draw.rounded_rectangle([cx_b, 568, cx_b + bw_cell, 602], radius=6, fill=(c_sp[0], c_sp[1], c_sp[2], 235 if is_cur else 95), outline=(255, 255, 255, 255) if is_cur else None, width=2 if is_cur else 0)
                ft_sp = get_font("mono_b", 16)
                draw.text((cx_b + (bw_cell - ft_sp.getlength(sp_k)) / 2, 574), sp_k, font=ft_sp, fill=(14, 20, 34, 255))
                if is_cur:
                    draw.polygon([(cx_b + bw_cell / 2, 606), (cx_b + bw_cell / 2 - 7, 618), (cx_b + bw_cell / 2 + 7, 618)], fill=COL_GOLD)
            draw_centered_text(draw, 290, 626, SPEC_LABELS.get(sp_letter, sp_letter), get_font("sans", 13), (220, 232, 248, int(235 * fade)))

            draw_constellation_chart_animated(
                canvas, host, (566, 82, 674, 376),
                star_prog=clamp(lt / 1.4), line_prog=clamp((lt - 0.6) / 1.6), label_prog=clamp((lt - 1.3) / 0.8),
                t=t, highlight_star_id=star["id"], compact=True,
            )
            draw_info_card(
                draw, 566, 474, 674, 196,
                f"所属：{host['nameJa']}  （{host['seasonLabel']}）",
                f"見頃：{host['bestMonthsText']}（南中：{host['transitPeak']}）\n方角：{host['directionSummary']}\n高さ：{host['altitudeGuide']}",
                accent=COL_GOLD,
                alpha=fade,
                max_lines=5,
            )

            draw_header_and_progress(canvas, "一等星図鑑", f"{star['bayer']} · {star['mag']:.2f} MAG", t / t3)
            return canvas

        lt = t - t2
        dur = t3 - t2
        fade = ease_out_cubic(lt / 0.35) * (1.0 - ease_in_out_cubic(clamp((lt - (dur - 0.3)) / 0.3)))

        draw.rounded_rectangle([40, 82, 460, 670], radius=16, fill=(10, 17, 32, 224), outline=COL_BORDER_STRONG, width=1)
        stamp_star(canvas, 250, 256, srgb, 23.0, opacity=0.95, spikes=True)
        draw_centered_text(draw, 250, 384, star["nameJa"], get_font("serif_b", 26 if len(star["nameJa"]) > 8 else 32), (246, 249, 255, int(255 * fade)))
        draw_centered_text(draw, 250, 430, f"全天ランキング #{star['rank']}（本図鑑収録）", get_font("mono_b", 15), (226, 184, 107, int(245 * fade)))

        draw.text((76, 488), "明るさスケール（数値が小さいほど明るい）", font=get_font("sans", 13), fill=COL_TEXT_MUTED)
        bar_w = 348
        draw.rounded_rectangle([76, 514, 76 + bar_w, 530], radius=8, fill=(28, 42, 68, 220))
        norm_b = clamp((2.0 - star["mag"]) / 3.6, 0.08, 1.0)
        draw.rounded_rectangle([76, 514, 76 + int(bar_w * norm_b), 530], radius=8, fill=(srgb[0], srgb[1], srgb[2], 235))
        draw.text((76, 540), "2等星", font=get_font("mono", 12), fill=COL_TEXT_MUTED)
        draw.text((346, 540), "シリウス -1.5等", font=get_font("mono", 12), fill=COL_TEXT_MUTED)
        draw_centered_text(draw, 250, 586, f"光が地球に届くまで 約{star['distLy']:,}年", get_font("sans_b", 16), (142, 208, 246, int(240 * fade)))

        rx, rw = 486, 754
        steps_txt = "\n".join(f"• {st}" for st in host.get("howToFind", [])[:3])
        draw_info_card(draw, rx, 102, rw, 270, f"{star['nameJa'].split('（')[0]}の見つけ方", steps_txt, accent=COL_GOLD, alpha=fade, max_lines=8)
        draw_info_card(draw, rx, 392, rw, 250, "星座のハイライト・豆知識", f"{host['highlight']}\n\n{host['myth']}", accent=COL_SKY, alpha=fade, max_lines=7)
        draw_header_and_progress(canvas, "一等星図鑑", f"HOW TO FIND · {star['bayer']}", t / t3)
        return canvas

    return {
        "id": f"star-{star['id']}",
        "category": "star",
        "categoryLabel": "一等星・明るい星",
        "title": f"{star['nameJa']}（{star['mag']:.2f}等星）完全ガイド",
        "subtitle": f"{host['nameJa'].split('（')[0]} · {sp_letter}型 · 約{star['distLy']:,}光年",
        "durationSec": round(total, 1),
        "posterFrame": int(5.2 * FPS),
        "mood": host["season"],
        "targetType": "star",
        "targetId": star["id"],
        "tags": [star["nameJa"], star["bayer"], host["nameJa"], f"{sp_letter}型"],
        "render": render,
        "totalFrames": int(round(total * FPS)),
        "adStart": t3,
    }


# --- 7. BEGINNER FIELD GUIDES (4 videos) ---
BEGINNER_GUIDES = [
    {
        "id": "guide-01-angle",
        "num": "GUIDE 01",
        "title": "腕を伸ばした「こぶし1個 ≈ 10°」",
        "sub": "夜空の角度と高度を道具なしで測る方法",
        "summary": "肘を伸ばしたときの握りこぶし1個分の幅が約10°、親指と小指を開いたパーが約20°。高度35°なら地平線からこぶし3個半ほど上。",
        "tips": [
            "握りこぶし1個 ≈ 10°（親指の幅は 約2°）",
            "親指と小指をいっぱいに広げた「パー」 ≈ 20°",
            "東京の北極星（高度36°）は北の地平線からこぶし約3.5個分",
            "地平線(0°)から真上の天頂(90°)までは、こぶし9個分",
        ],
    },
    {
        "id": "guide-02-direction",
        "num": "GUIDE 02",
        "title": "まず「真北の北極星」か「南の目印」へ",
        "sub": "夜空で方角をつかみ、星の回転を知るコツ",
        "summary": "北の空は北極星を中心に星が反時計回りに回転する。コンパスや目印の星で方角を掴めば、どの季節も迷わず星座を特定できる。",
        "tips": [
            "北極星は真北にあり、高度はその土地の北緯とほぼ同じ（東京36°）",
            "春・夏は北斗七星、秋・冬はカシオペヤ座から北極星を探す",
            "北の空の星は北極星を中心に反時計回りに回る",
            "南の空は東(左)から昇り、真南で最高高度になり、西(右)へ沈む",
        ],
    },
    {
        "id": "guide-03-dark-adapt",
        "num": "GUIDE 03",
        "title": "15分目を暗さに慣らす＆暗順応のコツ",
        "sub": "都会でも郊外でも星がぐっと増える目の仕組み",
        "summary": "網膜が暗闇に順応する「暗順応」には約15〜20分かかる。明るいスマホ画面を避け、街灯の影で空を見上げると見える星が劇的に増える。",
        "tips": [
            "0〜2分：1〜2等星と明るい惑星のみが見える状態",
            "5〜10分：3等星や星座の基本の形がはっきり見えてくる",
            "15〜20分：暗順応が完了し、5等星や淡い天の川まで視認可能に",
            "白い光を見ると暗順応がリセットされるため、画面輝度は最低限に",
        ],
    },
    {
        "id": "guide-04-motion",
        "num": "GUIDE 04",
        "title": "星は1時間で15°、1ヶ月で30°西へ進む",
        "sub": "日周運動と年周運動で季節の星座が移り変わる仕組み",
        "summary": "地球の自転により星は1時間に15°西へ動き、公転により毎日約4分早く昇る。同じ時刻なら1ヶ月で2時間分（約30°）西へ進む。",
        "tips": [
            "地球の自転（24時間で360°）→ 星は1時間に15°東から西へ移動",
            "地球の公転 → 毎日約4分ずつ早く星が昇る",
            "1ヶ月（30日）×4分 ＝ 約2時間分（30°）同じ時刻に西へ進む",
            "12ヶ月 × 30° ＝ 360°で一周し、翌年同じ季節の空に戻る",
        ],
    },
]


def make_guide_renderer(g: dict, data: dict):
    t1 = 2.2
    t2 = 8.8
    t3 = 12.7
    total = t3 + AD_DURATION
    bg_stars = make_bg_stars(g["id"], 105)

    def draw_guide_visual(canvas: Image.Image, box: tuple[int, int, int, int], lt: float, t: float):
        x0, y0, bw, bh = box
        draw = ImageDraw.Draw(canvas, "RGBA")
        draw.rounded_rectangle([x0, y0, x0 + bw, y0 + bh], radius=16, fill=(10, 17, 32, 224), outline=COL_BORDER_STRONG, width=1)
        prog = ease_in_out_cubic(clamp(lt / 4.2))

        if g["id"] == "guide-01-angle":
            ox, oy = x0 + 95, y0 + bh - 86
            R = 390
            draw.line([(x0 + 30, oy), (x0 + bw - 30, oy)], fill=(126, 200, 242, 185), width=2)
            draw.text((x0 + bw - 120, oy + 10), "地平線 0°", font=get_font("sans_b", 14), fill=COL_SKY)
            draw.arc([ox - R, oy - R, ox + R, oy + R], start=270, end=360, fill=(226, 184, 107, 130), width=2)
            draw.text((ox - 20, oy - R - 26), "天頂 90°", font=get_font("sans_b", 14), fill=COL_GOLD)

            cur_deg = 36.0 * min(1.0, prog * 1.3)
            rad_c = cur_deg * DEG
            ex = ox + math.cos(rad_c) * R
            ey = oy - math.sin(rad_c) * R
            draw.line([(ox, oy), (ex, ey)], fill=(244, 214, 148, 225), width=2)
            stamp_star(canvas, ex, ey, (255, 245, 210), 6.0, spikes=True)

            n_fists = int(cur_deg / 10.0) + 1
            for fi in range(min(4, n_fists)):
                ang_m = (fi * 10.0 + 5.0) * DEG
                fx = ox + math.cos(ang_m) * (R * 0.62)
                fy = oy - math.sin(ang_m) * (R * 0.62)
                draw.rounded_rectangle([fx - 34, fy - 16, fx + 34, fy + 16], radius=10, fill=(226, 184, 107, 220), outline=(255, 240, 200, 245), width=1)
                f_b = get_font("sans_b", 13)
                txt = f"こぶし{fi+1}" if fi < 3 else "約3.5個"
                draw.text((fx - f_b.getlength(txt) / 2, fy - 8), txt, font=f_b, fill=(18, 24, 36, 255))

            draw.text((x0 + 36, y0 + 28), f"測定高度：{cur_deg:.0f}°（こぶし約 {cur_deg/10:.1f} 個分）", font=get_font("mono_b", 18), fill=COL_GOLD_BRIGHT)
            draw.text((x0 + 36, y0 + 58), "1こぶし ≈ 10°   ／   パー（親指〜小指） ≈ 20°", font=get_font("sans", 15), fill=COL_TEXT_SEC)

        elif g["id"] == "guide-02-direction":
            cx, cy = x0 + bw // 2, y0 + bh // 2 + 12
            R = 215
            draw.ellipse([cx - R, cy - R, cx + R, cy + R], outline=(126, 200, 242, 85), width=1)
            for rr in (75, 145):
                draw.ellipse([cx - rr, cy - rr, cx + rr, cy + rr], outline=(226, 184, 107, 50), width=1)
            stamp_star(canvas, cx, cy, (255, 248, 224), 7.5, spikes=True)
            draw.text((cx + 14, cy - 10), "北極星（不動）", font=get_font("sans_b", 15), fill=COL_GOLD_BRIGHT)

            rot = -lt * 0.55
            dipper = [(130, -0.4), (165, -0.42), (175, -0.68), (140, -0.75), (142, -1.05), (156, -1.35), (184, -1.58)]
            d_pts = [(cx + rr * math.cos(a + rot), cy + rr * math.sin(a + rot)) for rr, a in dipper]
            for i in range(len(d_pts) - 1):
                draw.line([d_pts[i], d_pts[i + 1]], fill=(126, 200, 242, 215), width=2)
            draw.line([d_pts[0], d_pts[3]], fill=(126, 200, 242, 215), width=2)
            draw.line([d_pts[0], (cx, cy)], fill=(244, 214, 148, 175), width=2)
            for px, py in d_pts:
                stamp_star(canvas, px, py, (220, 238, 255), 3.6)

            cas = [(138, 2.3), (156, 2.55), (132, 2.78), (154, 3.02), (136, 3.25)]
            c_pts = [(cx + rr * math.cos(a + rot), cy + rr * math.sin(a + rot)) for rr, a in cas]
            for i in range(len(c_pts) - 1):
                draw.line([c_pts[i], c_pts[i + 1]], fill=(226, 184, 107, 215), width=2)
            for px, py in c_pts:
                stamp_star(canvas, px, py, (255, 235, 194), 3.4)

            draw.text((x0 + 28, y0 + 22), "北の空：北極星を中心に反時計回りに回転（1時間15°）", font=get_font("sans_b", 16), fill=COL_GOLD)
            draw.text((x0 + 28, y0 + bh - 38), "北斗七星とカシオペヤ座が北極星を挟んで対向して回る", font=get_font("sans", 14), fill=COL_TEXT_SEC)

        elif g["id"] == "guide-03-dark-adapt":
            mins = prog * 20.0
            lim_mag = 1.6 + 4.0 * prog
            rng = np.random.default_rng(777)
            if mins > 6.0:
                mw_a = clamp((mins - 6.0) / 10.0)
                for i in range(18):
                    mx = x0 + 60 + i * ((bw - 120) / 17.0)
                    my = y0 + bh - 120 - i * ((bh - 220) / 17.0) + math.sin(i * 0.6) * 18
                    draw.ellipse([mx - 58, my - 58, mx + 58, my + 58], fill=(135, 178, 240, int(16 * mw_a)))

            for _ in range(165):
                sx = float(rng.uniform(x0 + 26, x0 + bw - 26))
                sy = float(rng.uniform(y0 + 84, y0 + bh - 124))
                smag = float(rng.uniform(0.2, 5.5))
                if smag <= lim_mag:
                    vis = clamp((lim_mag - smag) / 0.8)
                    r = mag_to_radius(smag, 0.72)
                    col = (240, 246, 255) if smag > 1.5 else (255, 224, 156)
                    if smag <= 2.2:
                        stamp_star(canvas, sx, sy, col, r, opacity=vis)
                    else:
                        draw.ellipse([sx - r, sy - r, sx + r, sy + r], fill=(col[0], col[1], col[2], int(225 * vis)))

            draw.text((x0 + 28, y0 + 24), f"暗所経過時間：{mins:4.1f} 分  →  見える限界等級：約 {lim_mag:.1f} 等星", font=get_font("mono_b", 17), fill=COL_GOLD_BRIGHT)
            bx0, by0, gw = x0 + 36, y0 + bh - 76, bw - 72
            draw.rounded_rectangle([bx0, by0, bx0 + gw, by0 + 14], radius=7, fill=(28, 42, 68, 220))
            draw.rounded_rectangle([bx0, by0, bx0 + max(12, int(gw * prog)), by0 + 14], radius=7, fill=(78, 201, 149, 240))
            draw.text((bx0, by0 + 24), "0分（1〜2等星）", font=get_font("sans", 13), fill=COL_TEXT_MUTED)
            draw.text((bx0 + gw // 2 - 48, by0 + 24), "10分（3〜4等星）", font=get_font("sans", 13), fill=COL_TEXT_MUTED)
            draw.text((bx0 + gw - 128, by0 + 24), "20分（5等星＋天の川）", font=get_font("sans_b", 13), fill=COL_LIVE)

        else:
            hy = y0 + bh - 92
            draw.line([(x0 + 30, hy), (x0 + bw - 30, hy)], fill=(126, 200, 242, 185), width=2)
            for lbl, lx in [("東 (昇る)", x0 + 48), ("南 (南中・最高)", x0 + bw // 2 - 58), ("西 (沈む)", x0 + bw - 122)]:
                draw.text((lx, hy + 14), lbl, font=get_font("sans_b", 14), fill=COL_TEXT_SEC)

            arc_pts = []
            for k in range(41):
                u = k / 40.0
                ax = x0 + 70 + u * (bw - 140)
                ay = hy - 28 - math.sin(u * math.pi) * 290
                arc_pts.append((ax, ay))
            draw.line(arc_pts, fill=(226, 184, 107, 105), width=2)

            u_cur = 0.14 + 0.72 * prog
            mx = x0 + 70 + u_cur * (bw - 140)
            my = hy - 28 - math.sin(u_cur * math.pi) * 290
            offs = [(-22, -26), (20, -24), (-10, 0), (0, 2), (10, 4), (-20, 28), (22, 26)]
            for dx_o, dy_o in offs:
                stamp_star(canvas, mx + dx_o, my + dy_o, (210, 234, 255), 3.0)
            draw.ellipse([mx - 42, my - 42, mx + 42, my + 42], outline=(244, 214, 148, 180), width=2)

            hrs = 19.0 + prog * 4.0
            deg_shift = prog * 60.0
            draw.text((x0 + 28, y0 + 24), f"時刻 {int(hrs):02d}:{int((hrs%1)*60):02d} JST  （西へ {deg_shift:.0f}° 移動）", font=get_font("mono_b", 17), fill=COL_GOLD_BRIGHT)
            draw.text((x0 + 28, y0 + 54), "日周運動：1時間＝15° 西へ   ／   年周運動：1ヶ月＝30° 西へ", font=get_font("sans", 15), fill=COL_SKY)

    def render(frame_idx: int) -> Image.Image:
        t = frame_idx / FPS
        if t >= t3:
            return render_hisator_ad_frame(bg_stars, t - t3, t)
        canvas = render_starfield_frame(bg_stars, t)
        draw = ImageDraw.Draw(canvas, "RGBA")

        if t < t1:
            render_title_scene(
                canvas,
                kicker=f"BEGINNER'S FIELD GUIDE · {g['num']}",
                title=g["title"],
                subtitle=g["sub"],
                highlight=g["summary"],
                badges=[g["num"], "初心者向け観察ガイド", "望遠鏡不要"],
                lt=t,
                dur=t1,
            )
            draw_header_and_progress(canvas, "観察のコツ", g["num"], t / t3, alpha=ease_out_cubic(t / 0.4))
            return canvas

        if t < t2:
            lt = t - t1
            dur = t2 - t1
            fade = ease_out_cubic(lt / 0.35) * (1.0 - ease_in_out_cubic(clamp((lt - (dur - 0.3)) / 0.3)))
            draw_guide_visual(canvas, (40, 82, 680, 588), lt, t)

            rx, rw = 744, 496
            draw.text((rx, 82), g["num"], font=get_font("mono_b", 15), fill=COL_GOLD)
            draw_text_block(draw, rx, 108, g["title"], get_font("serif_b", 26), (244, 248, 255, int(255 * fade)), max_w=rw, line_gap=8, max_lines=2)
            draw_info_card(draw, rx, 192, rw, 152, "ポイント概要", g["summary"], accent=COL_SKY, alpha=fade, max_lines=4)

            draw.rounded_rectangle([rx, 360, rx + rw, 670], radius=12, fill=(16, 26, 45, int(222 * fade)), outline=COL_BORDER, width=1)
            draw.text((rx + 18, 374), "実践チェックリスト", font=get_font("sans_b", 15), fill=COL_GOLD)
            ty = 410
            for idx, tip in enumerate(g["tips"]):
                ta = fade * ease_out_cubic(clamp((lt - 0.4 - idx * 0.4) / 0.45))
                if ta <= 0.02:
                    continue
                draw.text((rx + 18, ty), "★", font=get_font("sans_b", 14), fill=(226, 184, 107, int(245 * ta)))
                ty = draw_text_block(draw, rx + 40, ty, tip, get_font("sans", 15), (228, 236, 248, int(245 * ta)), max_w=rw - 56, line_gap=5, max_lines=2) + 10

            draw_header_and_progress(canvas, "観察のコツ", f"ANIMATED DIAGRAM · {g['num']}", t / t3)
            return canvas

        lt = t - t2
        dur = t3 - t2
        fade = ease_out_cubic(lt / 0.35) * (1.0 - ease_in_out_cubic(clamp((lt - (dur - 0.3)) / 0.3)))
        draw_guide_visual(canvas, (40, 82, 540, 588), 5.0, t)
        rx, rw = 604, 636
        draw_info_card(draw, rx, 120, rw, 230, f"{g['num']} まとめ", g["summary"], accent=COL_GOLD, alpha=fade, max_lines=6)
        draw_info_card(draw, rx, 374, rw, 230, "今夜の空で試してみよう", "ライブ星空マップの「地平線ビュー」や「空の明るさ設定（都心・郊外・暗い空）」と組み合わせると、初めてでも本物の星を確実に見つけられる。", accent=COL_LIVE, alpha=fade, max_lines=6)
        draw_header_and_progress(canvas, "観察のコツ", f"SUMMARY · {g['num']}", t / t3)
        return canvas

    return {
        "id": g["id"],
        "category": "guide",
        "categoryLabel": "観察のコツ（初心者）",
        "title": f"{g['num']}：{g['title']}",
        "subtitle": g["sub"],
        "durationSec": round(total, 1),
        "posterFrame": int(6.2 * FPS),
        "mood": "circumpolar",
        "targetType": "guide",
        "targetId": g["id"],
        "tags": [g["num"], g["title"], "初心者", "観察ガイド"],
        "render": render,
        "totalFrames": int(round(total * FPS)),
        "adStart": t3,
    }


# --- 8. MINI QUIZ EXPLAINERS (12 videos) ---
QUIZ_RELATED_CONST = {
    0: "umi", 1: "umi", 2: "cma", 3: "lyr", 4: "boo", 5: "psa",
    6: "ori", 7: "sco", 8: "and", 9: "car", 10: "leo", 11: "cyg",
}


def make_quiz_renderer(q_idx: int, qobj: dict, data: dict):
    t1 = 1.9
    t2 = 7.4
    t3 = 12.2
    total = t3 + AD_DURATION
    qid = f"quiz-{q_idx+1:02d}"
    bg_stars = make_bg_stars(qid, 95)
    ans = int(qobj["answer"])
    rel_c = next((c for c in data["constellations"] if c["id"] == QUIZ_RELATED_CONST.get(q_idx, "ori")), data["constellations"][0])

    def render(frame_idx: int) -> Image.Image:
        t = frame_idx / FPS
        if t >= t3:
            return render_hisator_ad_frame(bg_stars, t - t3, t)
        canvas = render_starfield_frame(bg_stars, t)
        draw = ImageDraw.Draw(canvas, "RGBA")

        if t < t1:
            render_title_scene(
                canvas,
                kicker=f"STARGAZING QUIZ · QUESTION {q_idx+1:02d} / 12",
                title=f"星空・星座ミニ検定 第{q_idx+1}問",
                subtitle="4択クイズ ＆ ビジュアル解説",
                highlight=qobj["q"],
                badges=[f"Q{q_idx+1:02d}", "正解＆星図解説付き"],
                lt=t,
                dur=t1,
            )
            draw_header_and_progress(canvas, "星空ミニ検定", f"Q{q_idx+1:02d} / 12", t / t3, alpha=ease_out_cubic(t / 0.35))
            return canvas

        if t < t2:
            lt = t - t1
            dur = t2 - t1
            fade = ease_out_cubic(lt / 0.30) * (1.0 - ease_in_out_cubic(clamp((lt - (dur - 0.3)) / 0.3)))
            reveal = lt >= 3.1

            draw.rounded_rectangle([64, 86, W - 64, 248], radius=16, fill=(16, 26, 45, int(230 * fade)), outline=COL_BORDER_STRONG, width=1)
            draw_pill(draw, 92, 104, f"QUESTION {q_idx+1:02d} / 12", get_font("mono_b", 13), bg=(226, 184, 107, 42), border=(226, 184, 107, 155), fg=COL_GOLD_BRIGHT, pad_x=11, pad_y=4)
            draw_text_block(draw, 92, 144, qobj["q"], get_font("serif_b", 23), (246, 249, 255, int(255 * fade)), max_w=W - 184, line_gap=8, max_lines=3)

            bar_x, bar_y, bar_w = 64, 266, W - 128
            draw.rounded_rectangle([bar_x, bar_y, bar_x + bar_w, bar_y + 8], radius=4, fill=(28, 42, 68, 220))
            if not reveal:
                rem = clamp(1.0 - lt / 3.1)
                draw.rounded_rectangle([bar_x, bar_y, bar_x + max(8, int(bar_w * rem)), bar_y + 8], radius=4, fill=(226, 184, 107, 240))
            else:
                draw.rounded_rectangle([bar_x, bar_y, bar_x + bar_w, bar_y + 8], radius=4, fill=(78, 201, 149, 245))

            letters = ["A", "B", "C", "D"]
            ow = (W - 128 - 20) // 2
            oh = 152
            for i, opt in enumerate(qobj["options"]):
                col_i = i % 2
                row_i = i // 2
                ox = 64 + col_i * (ow + 20)
                oy = 296 + row_i * (oh + 20)
                oa = fade * ease_out_cubic(clamp((lt - i * 0.12) / 0.35))
                is_ans = (i == ans)
                if reveal and is_ans:
                    bg_o = (18, 66, 48, int(242 * oa))
                    bd_o = (78, 201, 149, int(255 * oa))
                    bd_w = 3
                    badge_bg = (78, 201, 149, 255)
                    badge_fg = (12, 24, 18, 255)
                elif reveal:
                    bg_o = (14, 22, 38, int(155 * oa))
                    bd_o = (130, 148, 175, int(68 * oa))
                    bd_w = 1
                    badge_bg = (30, 44, 68, 185)
                    badge_fg = (132, 149, 176, 185)
                else:
                    bg_o = (18, 30, 52, int(224 * oa))
                    bd_o = (218, 198, 158, int(92 * oa))
                    bd_w = 1
                    badge_bg = (226, 184, 107, 45)
                    badge_fg = (244, 214, 148, 250)

                draw.rounded_rectangle([ox, oy, ox + ow, oy + oh], radius=14, fill=bg_o, outline=bd_o, width=bd_w)
                draw.rounded_rectangle([ox + 18, oy + 20, ox + 56, oy + 58], radius=9, fill=badge_bg)
                fl = get_font("mono_b", 20)
                draw.text((ox + 37 - fl.getlength(letters[i]) / 2, oy + 26), letters[i], font=fl, fill=badge_fg)
                draw_text_block(draw, ox + 74, oy + 24, opt, get_font("sans_b", 20), (242, 246, 255, int(250 * oa)) if (not reveal or is_ans) else (142, 158, 184, int(190 * oa)), max_w=ow - 96, line_gap=6, max_lines=3)
                if reveal and is_ans:
                    draw_pill(draw, ox + ow - 116, oy + oh - 40, "✓ 正解！", get_font("sans_b", 14), bg=(78, 201, 149, 235), border=(160, 250, 210, 255), fg=(10, 26, 18, 255), pad_x=12, pad_y=4)

            draw_header_and_progress(canvas, "星空ミニ検定", "ANSWER REVEAL" if reveal else "THINKING...", t / t3)
            return canvas

        lt = t - t2
        dur = t3 - t2
        fade = ease_out_cubic(lt / 0.35) * (1.0 - ease_in_out_cubic(clamp((lt - (dur - 0.3)) / 0.3)))
        draw_constellation_chart_animated(canvas, rel_c, (40, 82, 470, 588), 1.0, 1.0, 1.0, t, compact=True)
        draw_pill(draw, 58, 98, f"関連星座：{rel_c['nameJa'].split('（')[0]}", get_font("sans_b", 13), bg=(16, 26, 45, 225), border=(226, 184, 107, 155), fg=COL_GOLD_BRIGHT, pad_x=11, pad_y=4)

        rx, rw = 536, 704
        ans_letter = ["A", "B", "C", "D"][ans]
        draw_info_card(draw, rx, 92, rw, 156, f"第{q_idx+1}問の正解", f"{ans_letter}.  {qobj['options'][ans]}", accent=COL_LIVE, alpha=fade, max_lines=3)
        draw_info_card(draw, rx, 270, rw, 240, "詳しい解説", qobj["explain"], accent=COL_GOLD, alpha=fade, max_lines=6)
        draw_info_card(draw, rx, 530, rw, 134, "関連知識を星空マップで確かめる", f"関連する「{rel_c['nameJa']}」の見頃（{rel_c['bestMonthsText']}）や方角を星座図鑑・ライブマップで実際に確認してみよう。", accent=COL_SKY, alpha=fade, max_lines=3)
        draw_header_and_progress(canvas, "星空ミニ検定", f"EXPLANATION · Q{q_idx+1:02d}", t / t3)
        return canvas

    return {
        "id": qid,
        "category": "quiz",
        "categoryLabel": "星空ミニ検定解説",
        "title": f"検定 Q{q_idx+1:02d}：{qobj['q'][:26]}…",
        "subtitle": f"正解：{qobj['options'][ans]}",
        "durationSec": round(total, 1),
        "posterFrame": int(6.2 * FPS),
        "mood": "quiz",
        "targetType": "quiz",
        "targetId": str(q_idx),
        "tags": [f"Q{q_idx+1}", qobj["options"][ans], rel_c["nameJa"]],
        "render": render,
        "totalFrames": int(round(total * FPS)),
        "adStart": t3,
    }


# --- 9. OVERVIEW DIGEST VIDEO (1 video) ---
def make_overview_renderer(data: dict):
    t1 = 2.6
    t2 = 9.4
    t3 = 14.2
    total = t3 + AD_DURATION  # 18.0s
    bg_stars = make_bg_stars("overview-japan-sky", 120)

    seasons = [
        (5, "春（5月 21時）", "しし座・北斗七星・春の大曲線", ["uma", "leo", "boo", "vir"]),
        (8, "夏（8月 21時）", "夏の大三角・さそり座・天の川", ["lyr", "cyg", "aql", "sco", "sgr"]),
        (10, "秋（10月 21時）", "秋の四辺形・カシオペヤ座・アンドロメダ", ["peg", "and", "cas", "psa"]),
        (2, "冬（2月 21時）", "オリオン座・冬の大三角・冬のダイヤモンド", ["ori", "cma", "cmi", "tau", "aur", "gem"]),
    ]

    def render(frame_idx: int) -> Image.Image:
        t = frame_idx / FPS
        if t >= t3:
            return render_hisator_ad_frame(bg_stars, t - t3, t)
        canvas = render_starfield_frame(bg_stars, t)
        draw = ImageDraw.Draw(canvas, "RGBA")

        if t < t1:
            render_title_scene(
                canvas,
                kicker="JAPAN STAR & CONSTELLATION ATLAS · 総合ガイド",
                title="星空・星座アトラス",
                subtitle="いま日本の空を見上げると、何の星が見える？",
                highlight="現在地のリアルタイム星空マップ・全46星座図鑑・12ヶ月観察暦・全114本の解説動画をひとつに",
                badges=["全46星座", "リアルタイム星空マップ", "解説動画 全114本"],
                lt=t,
                dur=t1,
            )
            draw_header_and_progress(canvas, "総合ガイド", "OVERVIEW", t / t3, alpha=ease_out_cubic(t / 0.4))
            return canvas

        if t < t2:
            lt = t - t1
            dur = t2 - t1
            fade = ease_out_cubic(lt / 0.35) * (1.0 - ease_in_out_cubic(clamp((lt - (dur - 0.35)) / 0.35)))
            seg = min(3, int(lt / (dur / 4.0)))
            m_cur, s_lbl, s_desc, hl_ids = seasons[seg]
            seg_lt = lt - seg * (dur / 4.0)
            hr = 20.5 + 1.0 * clamp(seg_lt / (dur / 4.0))

            draw_all_sky_dome(canvas, data, cx=350, cy=386, R=252, month=m_cur, hour_jst=hr, highlight_const_ids=hl_ids, t=t)

            rx, rw = 668, 572
            draw.text((rx, 88), "日本の四季で巡る夜空", font=get_font("serif_b", 32), fill=(246, 249, 255, int(255 * fade)))
            draw.text((rx, 134), "地球の公転により、季節ごとに主役の星座が移り変わる", font=get_font("sans", 16), fill=COL_TEXT_SEC)

            sy = 186
            for idx, (mm_s, lbl_s, desc_s, _) in enumerate(seasons):
                active = (idx == seg)
                bg_s = (26, 42, 70, 238) if active else (14, 22, 38, 195)
                bd_s = (226, 184, 107, 225) if active else (218, 198, 158, 55)
                draw.rounded_rectangle([rx, sy, rx + rw, sy + 106], radius=12, fill=bg_s, outline=bd_s, width=2 if active else 1)
                draw.text((rx + 20, sy + 14), lbl_s, font=get_font("serif_b", 22), fill=COL_GOLD_BRIGHT if active else COL_TEXT_MUTED)
                draw.text((rx + 20, sy + 52), desc_s, font=get_font("sans", 16), fill=(238, 244, 255, 250) if active else COL_TEXT_MUTED)
                if active:
                    draw_pill(draw, rx + rw - 110, sy + 16, "再生中", get_font("sans_b", 13), bg=(226, 184, 107, 235), border=COL_GOLD_BRIGHT, fg=(16, 22, 34, 255), pad_x=12, pad_y=4)
                sy += 120

            draw_header_and_progress(canvas, "総合ガイド", f"FOUR SEASONS · {s_lbl}", t / t3)
            return canvas

        lt = t - t2
        dur = t3 - t2
        fade = ease_out_cubic(lt / 0.35) * (1.0 - ease_in_out_cubic(clamp((lt - (dur - 0.35)) / 0.35)))
        draw_centered_text(draw, W // 2, 90, "星空・星座アトラスでできること", get_font("serif_b", 34), (246, 249, 255, int(255 * fade)))
        draw_centered_text(draw, W // 2, 140, "今夜の空の観察から、1年を通じた星めぐりまで", get_font("sans", 17), (186, 201, 222, int(240 * fade)))

        feats = [
            ("01 · ライブ星空マップ", "GPS現在地＆全国21都市に対応。全天プラネタリウム図と地平線ビューで、いま頭上の星・惑星・月を即座に表示。", COL_GOLD),
            ("02 · 日本の星座図鑑（全46星座）", "黄道12星座を含む全46星座を、J2000座標の正確な星図・見頃の月・方角・ステップ形式の見つけ方で徹底収録。", COL_SKY),
            ("03 · 12ヶ月暦＆目印ガイド", "季節の大三角や北極星の見つけ方に加え、1月〜12月の見頃星座と三大流星群をワンクリックで再現。", COL_LIVE),
            ("04 · 全114本の解説動画シアター", "全46星座・一等星19選・12ヶ月タイムラプス・惑星＆月・星雲星団・観察のコツ・検定クイズ解説まで動画で網羅。", COL_CORAL),
        ]
        cw, ch = 576, 212
        for idx, (ft, fb, fcol) in enumerate(feats):
            cx_f = 52 + (idx % 2) * (cw + 24)
            cy_f = 196 + (idx // 2) * (ch + 24)
            fa = fade * ease_out_cubic(clamp((lt - idx * 0.25) / 0.45))
            draw_info_card(draw, cx_f, cy_f, cw, ch, ft, fb, accent=fcol, alpha=fa, max_lines=5)

        draw_header_and_progress(canvas, "総合ガイド", "SITE GUIDE · 114 VIDEOS", t / t3)
        return canvas

    return {
        "id": "overview-japan-sky",
        "category": "overview",
        "categoryLabel": "サイト総合ガイド",
        "title": "日本の四季の星空・星座アトラス 総合ガイド",
        "subtitle": "春夏秋冬の夜空の移り変わりとサイト活用法",
        "durationSec": round(total, 1),
        "posterFrame": int(8.2 * FPS),
        "mood": "winter",
        "targetType": "overview",
        "targetId": "overview",
        "tags": ["総合ガイド", "四季の星空", "プラネタリウム", "入門"],
        "render": render,
        "totalFrames": int(round(total * FPS)),
        "adStart": t3,
    }


# ==========================================================================
# Catalog Builder & Encoding Pipeline
# ==========================================================================
def build_all_jobs(data: dict) -> list[dict]:
    jobs = []
    jobs.append(make_overview_renderer(data))
    for c in data["constellations"]:
        jobs.append(make_constellation_renderer(c, data))
    for a in data["asterisms"]:
        jobs.append(make_asterism_renderer(a, data))
    for m in data["monthlyCalendar"]:
        jobs.append(make_month_renderer(m, data))
    jobs.append(make_moon_renderer())
    for p in data["planets"]:
        jobs.append(make_planet_renderer(p))
    for d in data["deepSkyObjects"]:
        jobs.append(make_dso_renderer(d, data))
    for s in data["brightStars"]:
        jobs.append(make_bright_star_renderer(s, data))
    for g in BEGINNER_GUIDES:
        jobs.append(make_guide_renderer(g, data))
    for i, q in enumerate(data["quizQuestions"]):
        jobs.append(make_quiz_renderer(i, q, data))
    return jobs


_WORKER_DATA = None


def _get_worker_data() -> dict:
    global _WORKER_DATA
    if _WORKER_DATA is None:
        with open(DATA_JSON, "r", encoding="utf-8") as f:
            _WORKER_DATA = json.load(f)
    return _WORKER_DATA


def _build_single_job(data: dict, job_id: str) -> dict:
    """Build only the requested job (avoids constructing all 114 closures per call)."""
    if job_id == "overview-japan-sky":
        return make_overview_renderer(data)
    if job_id.startswith("const-"):
        cid = job_id[6:]
        c = next(x for x in data["constellations"] if x["id"] == cid)
        return make_constellation_renderer(c, data)
    if job_id.startswith("ast-"):
        aid = job_id[4:]
        a = next(x for x in data["asterisms"] if x["id"] == aid)
        return make_asterism_renderer(a, data)
    if job_id.startswith("month-"):
        mnum = int(job_id[6:])
        m = next(x for x in data["monthlyCalendar"] if x["month"] == mnum)
        return make_month_renderer(m, data)
    if job_id == "solar-moon":
        return make_moon_renderer()
    if job_id.startswith("solar-"):
        pid = job_id[6:]
        p = next(x for x in data["planets"] if x["id"] == pid)
        return make_planet_renderer(p)
    if job_id.startswith("dso-"):
        did = job_id[4:]
        d = next(x for x in data["deepSkyObjects"] if x["id"] == did)
        return make_dso_renderer(d, data)
    if job_id.startswith("star-"):
        sid = job_id[5:]
        s = next(x for x in data["brightStars"] if x["id"] == sid)
        return make_bright_star_renderer(s, data)
    if job_id.startswith("guide-"):
        g = next(x for x in BEGINNER_GUIDES if x["id"] == job_id)
        return make_guide_renderer(g, data)
    if job_id.startswith("quiz-"):
        qi = int(job_id[5:]) - 1
        return make_quiz_renderer(qi, data["quizQuestions"][qi], data)
    raise KeyError(f"Unknown job_id: {job_id}")


def generate_one_job(job_id: str, skip_existing: bool = False) -> tuple[str, bool, float, int]:
    t0 = time.time()
    mp4_path = VIDEOS_DIR / f"{job_id}.mp4"
    poster_path = POSTERS_DIR / f"{job_id}.webp"
    if skip_existing and mp4_path.exists() and poster_path.exists() and mp4_path.stat().st_size > 20000:
        return (job_id, True, 0.0, mp4_path.stat().st_size)

    data = _get_worker_data()
    job = _build_single_job(data, job_id)

    VIDEOS_DIR.mkdir(parents=True, exist_ok=True)
    POSTERS_DIR.mkdir(parents=True, exist_ok=True)

    total_frames = job["totalFrames"]
    duration = total_frames / FPS
    seed_int = sum((i + 1) * ord(ch) for i, ch in enumerate(job_id))

    with tempfile.NamedTemporaryFile(suffix=".wav", delete=False) as tf:
        wav_path = tf.name

    try:
        synthesize_audio_wav(wav_path, duration=duration, ad_start=job["adStart"], mood=job["mood"], seed_int=seed_int)

        cmd = [
            "ffmpeg", "-y", "-loglevel", "error",
            "-f", "rawvideo", "-vcodec", "rawvideo",
            "-s", f"{W}x{H}", "-pix_fmt", "rgb24", "-r", str(FPS),
            "-i", "-",
            "-i", wav_path,
            "-c:v", "libx264", "-preset", "veryfast", "-crf", "25",
            "-profile:v", "main", "-level", "4.0", "-pix_fmt", "yuv420p",
            "-g", str(FPS * 2),
            "-c:a", "aac", "-b:a", "80k", "-ar", "44100", "-ac", "2",
            "-movflags", "+faststart",
            "-shortest",
            str(mp4_path),
        ]
        proc = subprocess.Popen(cmd, stdin=subprocess.PIPE)
        render_fn = job["render"]
        poster_idx = min(total_frames - 1, max(0, job["posterFrame"]))

        for fi in range(total_frames):
            frame_rgb = render_fn(fi)
            if fi == poster_idx:
                poster_img = frame_rgb.resize((640, 360), Image.Resampling.LANCZOS)
                poster_img.save(poster_path, format="WEBP", quality=84, method=4)
            proc.stdin.write(frame_rgb.tobytes())

        proc.stdin.close()
        ret = proc.wait()
        if ret != 0:
            raise RuntimeError(f"ffmpeg exited with code {ret} for {job_id}")
    finally:
        if os.path.exists(wav_path):
            os.remove(wav_path)

    elapsed = time.time() - t0
    return (job_id, False, elapsed, mp4_path.stat().st_size)


def write_manifest_js(jobs: list[dict]):
    items = []
    for j in jobs:
        items.append({
            "id": j["id"],
            "category": j["category"],
            "categoryLabel": j["categoryLabel"],
            "title": j["title"],
            "subtitle": j["subtitle"],
            "durationSec": j["durationSec"],
            "src": f"./videos/{j['id']}.mp4",
            "poster": f"./videos/posters/{j['id']}.webp",
            "targetType": j["targetType"],
            "targetId": j["targetId"],
            "tags": [t for t in j["tags"] if t],
        })

    categories = [
        {"id": "all", "label": "すべて", "count": len(items)},
        {"id": "overview", "label": "総合ガイド", "count": sum(1 for x in items if x["category"] == "overview")},
        {"id": "constellation", "label": "星座図鑑", "count": sum(1 for x in items if x["category"] == "constellation")},
        {"id": "star", "label": "一等星", "count": sum(1 for x in items if x["category"] == "star")},
        {"id": "calendar", "label": "12ヶ月暦", "count": sum(1 for x in items if x["category"] == "calendar")},
        {"id": "asterism", "label": "季節の目印", "count": sum(1 for x in items if x["category"] == "asterism")},
        {"id": "solar", "label": "惑星・月", "count": sum(1 for x in items if x["category"] == "solar")},
        {"id": "dso", "label": "星雲・星団", "count": sum(1 for x in items if x["category"] == "dso")},
        {"id": "guide", "label": "観察のコツ", "count": sum(1 for x in items if x["category"] == "guide")},
        {"id": "quiz", "label": "検定解説", "count": sum(1 for x in items if x["category"] == "quiz")},
    ]

    js_text = (
        "/* Auto-generated by tools/generate_videos.py — 星空・星座アトラス 全114本解説動画マニフェスト */\n"
        "(function (global) {\n"
        "  \"use strict\";\n"
        f"  const VIDEO_CATEGORIES = {json.dumps(categories, ensure_ascii=False, indent=2)};\n"
        f"  const VIDEOS = {json.dumps(items, ensure_ascii=False, indent=2)};\n"
        "  const VIDEO_BY_ID = {};\n"
        "  const VIDEO_BY_TARGET = {};\n"
        "  for (const v of VIDEOS) {\n"
        "    VIDEO_BY_ID[v.id] = v;\n"
        "    VIDEO_BY_TARGET[v.targetType + ':' + v.targetId] = v;\n"
        "  }\n"
        "  global.SKY_VIDEOS = { CATEGORIES: VIDEO_CATEGORIES, VIDEOS, VIDEO_BY_ID, VIDEO_BY_TARGET };\n"
        "})(window);\n"
    )
    MANIFEST_JS_PATH.write_text(js_text, encoding="utf-8")
    print(f"Wrote {MANIFEST_JS_PATH} ({len(items)} videos across {len(categories)-1} categories).", flush=True)


def main():
    parser = argparse.ArgumentParser(description="Generate HD astronomical explainer videos with HisatorNotebook icon+text ad end-card.")
    parser.add_argument("--workers", type=int, default=2, help="Parallel worker processes")
    parser.add_argument("--ids", type=str, default="", help="Comma-separated video IDs to generate")
    parser.add_argument("--skip-existing", action="store_true", help="Skip already rendered MP4+WebP pairs")
    parser.add_argument("--manifest-only", action="store_true", help="Only write videos-data.js manifest")
    args = parser.parse_args()

    if not DATA_JSON.exists():
        print(f"ERROR: {DATA_JSON} missing. Run `node tools/export_data.mjs` first.", file=sys.stderr)
        sys.exit(1)

    with open(DATA_JSON, "r", encoding="utf-8") as f:
        data = json.load(f)

    all_jobs = build_all_jobs(data)
    write_manifest_js(all_jobs)

    if args.manifest_only:
        return

    if args.ids:
        want = [x.strip() for x in args.ids.split(",") if x.strip()]
        all_ids = {j["id"] for j in all_jobs}
        missing = [x for x in want if x not in all_ids]
        if missing:
            print(f"ERROR: unknown IDs: {missing}", file=sys.stderr)
            sys.exit(1)
        target_ids = want
    else:
        target_ids = [j["id"] for j in all_jobs]

    print(f"Generating {len(target_ids)} HD videos ({W}x{H} @ {FPS}fps) using {args.workers} workers...", flush=True)
    t_start = time.time()
    done = 0
    total_bytes = 0

    with concurrent.futures.ProcessPoolExecutor(max_workers=max(1, args.workers)) as ex:
        futs = {ex.submit(generate_one_job, jid, args.skip_existing): jid for jid in target_ids}
        for fut in concurrent.futures.as_completed(futs):
            jid, skipped, elapsed, fsize = fut.result()
            done += 1
            total_bytes += fsize
            status = "SKIP" if skipped else f"{elapsed:.1f}s"
            if done % 6 == 0 or done == len(target_ids) or len(target_ids) <= 12:
                print(f"[{done:3d}/{len(target_ids)}] {jid:24s} ({fsize/1024:6.1f} KB, {status})", flush=True)

    total_time = time.time() - t_start
    print(f"Done! {done} videos processed in {total_time:.1f}s. Total video size: {total_bytes/1048576:.2f} MB.", flush=True)


if __name__ == "__main__":
    main()

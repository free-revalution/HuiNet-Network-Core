#!/usr/bin/env python3
"""Regenerate README architecture diagrams (flat OSS docs style — not AI posters).

Inspiration: MCP / Docker / Traefik docs — paper background, one accent, hairline cards.
Usage: python3 scripts/render-readme-diagrams.py
"""

from __future__ import annotations

import os
from PIL import Image, ImageDraw, ImageFont

OUT = os.path.join(os.path.dirname(__file__), '..', 'docs', 'assets')

BG = (250, 250, 249)
INK = (23, 23, 23)
MUTED = (115, 115, 115)
LINE = (212, 212, 212)
ACCENT = (37, 99, 235)
ACCENT_SOFT = (219, 234, 254)
CARD = (255, 255, 255)


def font(size: int, bold: bool = False) -> ImageFont.ImageFont:
    candidates = [
        '/System/Library/Fonts/Supplemental/Arial Bold.ttf'
        if bold
        else '/System/Library/Fonts/Supplemental/Arial.ttf',
        '/System/Library/Fonts/Helvetica.ttc',
    ]
    for path in candidates:
        try:
            return ImageFont.truetype(path, size)
        except OSError:
            continue
    return ImageFont.load_default()


F_TITLE = font(28, True)
F_LABEL = font(13, True)
F_BODY = font(14)
F_MONO = font(13)
F_SMALL = font(12)
F_TINY = font(11)


def rounded(draw, xy, r, fill, outline=None, width=1):
    draw.rounded_rectangle(xy, radius=r, fill=fill, outline=outline, width=width)


def text_center(draw, xy, text, fnt, fill=INK):
    x, y = xy
    bbox = draw.textbbox((0, 0), text, font=fnt)
    w, h = bbox[2] - bbox[0], bbox[3] - bbox[1]
    draw.text((x - w / 2, y - h / 2), text, font=fnt, fill=fill)


def render_topology():
    w, h = 960, 420
    im = Image.new('RGB', (w, h), BG)
    d = ImageDraw.Draw(im)
    d.text((40, 28), 'LOCAL FABRIC  ·  127.0.0.1', font=F_TINY, fill=MUTED)
    d.text((40, 48), 'Who is on-net  —  edges come from real traffic', font=F_TITLE, fill=INK)
    cx, cy, hub_r = 520, 230, 48
    d.ellipse([cx - hub_r, cy - hub_r, cx + hub_r, cy + hub_r], fill=ACCENT_SOFT, outline=ACCENT, width=3)
    text_center(d, (cx, cy - 8), 'Hub', F_LABEL, ACCENT)
    text_center(d, (cx, cy + 14), ':19527', F_TINY, MUTED)
    for px, py, name, kind in [
        (280, 140, 'Cursor', 'session'),
        (280, 320, 'Claude', 'session'),
        (760, 140, 'Codex', 'runtime'),
        (760, 320, 'Demo', 'peer'),
    ]:
        d.line([(px, py), (cx, cy)], fill=ACCENT, width=2)
        r = 36
        d.ellipse([px - r, py - r, px + r, py + r], fill=CARD, outline=INK, width=2)
        text_center(d, (px, py - 6), name, F_LABEL, INK)
        text_center(d, (px, py + 12), kind, F_TINY, MUTED)
    d.text(
        (40, h - 36),
        'Topology first. Then Intent, Cards, and deliver have somewhere to ride.',
        font=F_SMALL,
        fill=MUTED,
    )
    im.save(os.path.join(OUT, 'topology.png'), optimize=True)


def render_traffic():
    w, h = 960, 360
    im = Image.new('RGB', (w, h), BG)
    d = ImageDraw.Draw(im)
    d.text((40, 28), 'TRAFFIC LEDGER', font=F_TINY, fill=MUTED)
    d.text((40, 48), 'unicast / fanout / broadcast  ↔  hops  ↔  tokens', font=F_TITLE, fill=INK)
    rows = [
        ('unicast', '1 → 1', 0.28, '×1.00 baseline', ACCENT),
        ('fanout', '1 → many', 0.55, 'hops × N peers', (59, 130, 246)),
        ('broadcast', 'flood', 0.88, 'max fan-out cost', (30, 64, 175)),
    ]
    for i, (name, mapping, frac, note, color) in enumerate(rows):
        y = 110 + i * 70
        rounded(d, (40, y, w - 40, y + 56), 8, CARD, LINE, 1)
        d.text((56, y + 10), name, font=F_LABEL, fill=INK)
        d.text((56, y + 30), mapping, font=F_TINY, fill=MUTED)
        bx0, bx1 = 220, w - 200
        by0, by1 = y + 18, y + 38
        rounded(d, (bx0, by0, bx1, by1), 6, (244, 244, 245), LINE, 1)
        filled = bx0 + int((bx1 - bx0) * frac)
        rounded(d, (bx0, by0, filled, by1), 6, color, None, 0)
        d.text((bx1 + 16, y + 18), note, font=F_TINY, fill=MUTED)
    d.text(
        (40, h - 36),
        'Same payload, different topology → different induced token cost.',
        font=F_SMALL,
        fill=MUTED,
    )
    im.save(os.path.join(OUT, 'traffic-cost.png'), optimize=True)


def render_lastmile():
    w, h = 960, 300
    im = Image.new('RGB', (w, h), BG)
    d = ImageDraw.Draw(im)
    d.text((40, 28), 'LAST-MILE', font=F_TINY, fill=MUTED)
    d.text((40, 48), 'Deliver into the agent filesystem', font=F_TITLE, fill=INK)
    boxes = [
        (40, 120, 240, 220, 'deliver', 'CLI / MCP / SDK'),
        (300, 120, 560, 220, 'Hub + mailbox', 'WS when live'),
        (620, 110, 920, 230, '~/.huinet/lastmile/<id>/', 'WAKE.md\ninbox.jsonl'),
    ]
    for i, (x0, y0, x1, y1, t1, t2) in enumerate(boxes):
        outline = ACCENT if i == 2 else LINE
        width = 2 if i == 2 else 1
        fill = ACCENT_SOFT if i == 2 else CARD
        rounded(d, (x0, y0, x1, y1), 10, fill, outline, width)
        d.text((x0 + 20, y0 + 28), t1, font=F_LABEL, fill=INK)
        ty = y0 + 54
        for line in t2.split('\n'):
            d.text(
                (x0 + 20, ty),
                line,
                font=F_MONO if i == 2 else F_TINY,
                fill=MUTED if i < 2 else ACCENT,
            )
            ty += 18
    for ax in (255, 575):
        d.polygon([(ax, 165), (ax + 30, 170), (ax, 175)], fill=ACCENT)
    d.text(
        (40, h - 36),
        'Even offline harnesses wake — the network ends in a readable file.',
        font=F_SMALL,
        fill=MUTED,
    )
    im.save(os.path.join(OUT, 'lastmile.png'), optimize=True)


def render_architecture():
    w, h = 960, 380
    im = Image.new('RGB', (w, h), BG)
    d = ImageDraw.Draw(im)
    d.text((40, 24), 'HOW IT FITS', font=F_TINY, fill=MUTED)
    d.text((40, 44), 'Callable daemon — not another agent team', font=F_TITLE, fill=INK)
    rounded(d, (40, 100, 280, 320), 10, CARD, LINE, 1)
    d.text((56, 112), 'Agents on this machine', font=F_LABEL, fill=INK)
    for i, name in enumerate(['Cursor', 'Claude Code', 'Codex', 'Custom / CI']):
        y = 148 + i * 36
        rounded(d, (56, y, 264, y + 28), 6, ACCENT_SOFT if i < 3 else (245, 245, 245), None, 0)
        d.text((68, y + 6), name, font=F_SMALL, fill=INK)
    d.polygon([(300, 200), (340, 210), (300, 220)], fill=ACCENT)
    rounded(d, (360, 100, 620, 320), 10, ACCENT_SOFT, ACCENT, 2)
    d.text((376, 120), 'Local Hub', font=F_LABEL, fill=ACCENT)
    d.text((376, 148), '127.0.0.1:19527', font=F_MONO, fill=MUTED)
    for i, line in enumerate(['register / resolve', 'deliver + lease', 'WAKE + ledger', 'MCP access adapter']):
        d.text((376, 188 + i * 28), '·  ' + line, font=F_BODY, fill=INK)
    d.polygon([(640, 200), (680, 210), (640, 220)], fill=ACCENT)
    rounded(d, (700, 100, 920, 320), 10, CARD, LINE, 1)
    d.text((716, 112), 'What you see', font=F_LABEL, fill=INK)
    for i, line in enumerate(['Topology map', 'Traffic ↔ tokens', 'WAKE.md handoff', 'Embed via SDK / CI']):
        y = 148 + i * 36
        rounded(d, (716, y, 904, y + 28), 6, (245, 245, 245), None, 0)
        d.text((728, y + 6), line, font=F_SMALL, fill=INK)
    d.text(
        (40, h - 36),
        'Projects call the hub. Other implementations can speak the same wire.',
        font=F_SMALL,
        fill=MUTED,
    )
    im.save(os.path.join(OUT, 'architecture.png'), optimize=True)


def main():
    os.makedirs(OUT, exist_ok=True)
    render_topology()
    render_traffic()
    render_lastmile()
    render_architecture()
    print('Wrote topology / traffic-cost / lastmile / architecture into', OUT)


if __name__ == '__main__':
    main()

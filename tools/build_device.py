#!/usr/bin/env python3
"""scene-device.svg + scene-decor.svg → ../device.js: детали телефона, разложенные по плоскостям.

Камера сцены поворачивается, поэтому каждая деталь хранится не в координатах картинки, а в координатах своей
плоскости: top — параллельна экрану (оси u, v), long — длинная боковина (u, z), short — торец (v, z).
Корпус (стенки и дно) рисует scene.js сам, здесь только то, что лежит на нём и рядом.
"""
import json, math, os, re
import xml.etree.ElementTree as ET
HERE = os.path.dirname(os.path.abspath(__file__))
C = math.cos(math.pi / 6)
OX, OY = 404.94, 38.55
NS = '{http://www.w3.org/2000/svg}'; HREF = '{http://www.w3.org/1999/xlink}href'

def mul(m, n):
    a, b, c, d, e, f = m; g, h, i, j, k, l = n
    return (a*g + c*h, b*g + d*h, a*i + c*j, b*i + d*j, a*k + c*l + e, b*k + d*l + f)
def inv(m):
    a, b, c, d, e, f = m; t = a*d - b*c
    return (d/t, -b/t, -c/t, a/t, (c*f - d*e)/t, (b*e - a*f)/t)
def parse(s):
    m = (1, 0, 0, 1, 0, 0)
    for kind, args in re.findall(r'(matrix|translate)\(([^)]*)\)', s or ''):
        n = [float(x) for x in re.split(r'[ ,]+', args.strip())]
        m = mul(m, tuple(n) if kind == 'matrix' else (1, 0, 0, 1, n[0], n[1] if len(n) > 1 else 0))
    return m
# изометрия плоскости: (a, b) → картинка
def iso(kind, k):
    if kind == 'top': return (C, -.5, C, .5, 0, -k)          # k — высота z
    if kind == 'long': return (C, -.5, 0, -1, C*k, .5*k)     # k — координата v
    return (C, .5, 0, -1, C*k, -.5*k)                         # short: k — координата u

def points(d, m):
    n = list(map(float, re.findall(r'-?\d+\.?\d*(?:e-?\d+)?', d)))
    return [(m[0]*x + m[2]*y + m[4], m[1]*x + m[3]*y + m[5]) for x, y in zip(n[::2], n[1::2])]

def plane(el, m, P, fill, op, decor):
    """Плоскость детали: у прямоугольников — по осям матрицы, у контуров — по месту."""
    cx = sum(p[0] for p in P)/len(P); cy = sum(p[1] for p in P)/len(P); w = max(p[0] for p in P) - min(p[0] for p in P)
    if el.tag == NS + 'rect':
        ax = []
        for x, y in (m[:2], m[2:4]):
            ax.append('z' if abs(x) < .2 else 'u' if x*y < 0 else 'v')
        s = ''.join(sorted(ax))
        kind = {'uv': 'top', 'uz': 'long', 'vz': 'short'}[s]
    elif decor: return decor_plane(cx, cy, w)
    elif w > 700: kind = 'top'
    elif fill in ('black', '#3A3737', '#e1e5ea'): kind = 'long'
    elif fill == '#716C6C': kind = 'long'
    else: kind = 'top'
    if decor: return decor_plane(cx, cy, w, kind)
    if kind == 'top':
        if w > 700: return kind, -52.5
        return kind, 0
    if kind == 'long' and fill == '#e1e5ea': return kind, 838          # галочки стоят у дальнего угла
    if kind == 'long': return kind, 994.6 if (fill in ('black', '#3A3737') or (cy + cx*.5774 > 960)) else 822
    return kind, 113 if cx < 1000 else 862

def decor_plane(cx, cy, w, kind=None):
    if kind is None: kind = 'top' if cx > 1040 and cy < 185 and w > 40 else 'short' if cx < 930 and cy < 215 else 'long' if cx < 1030 else 'short'
    up = 40                                   # центр карточки над плоскостью экрана
    if kind == 'top': return kind, 0
    if kind == 'long': return kind, (cx/C)/2 + cy + up
    return kind, (cx/C)/2 - cy - up

def r(x): return round(x, 4)
def convert(path, decor):
    root = ET.parse(path).getroot(); defs = {e.get('id'): e for e in root.iter() if e.get('id')}
    out = []
    def walk(el, m, op, clip=None):
        if el.tag in (NS + 'defs', NS + 'mask'): return
        m = mul(m, parse(el.get('transform'))); op *= float(el.get('opacity') or 1)
        if el.tag in (NS + 'svg', NS + 'g'):
            for c in el: walk(c, m, op)
            return
        src = defs[el.get(HREF)[1:]] if el.tag == NS + 'use' else el
        fill, stroke = el.get('fill'), el.get('stroke')
        item = {}
        if src.tag == NS + 'rect':
            w, h = float(src.get('width')), float(src.get('height')); item['r'] = [r(w), r(h), r(float(src.get('rx') or 0))]
            P = [(m[0]*x + m[2]*y + m[4], m[1]*x + m[3]*y + m[5]) for x in (0, w) for y in (0, h)]
        else:
            item['d'] = src.get('d'); P = points(item['d'], m)
        if not decor and src.tag != NS + 'rect' and fill in ('#201E1E', '#373434') and max(p[0] for p in P) - min(p[0] for p in P) > 700: return   # корпус
        if not decor and src.tag == NS + 'rect' and item['r'][0] > 160: return                                                                    # стекло
        W = max(p[0] for p in P) - min(p[0] for p in P)
        if not decor and src.tag != NS + 'rect' and W > 730 and min(p[0] for p in P) > 780: return          # контуры корпуса рисует scene.js
        kind, k = plane(src, m, P, fill, op, decor)
        item.update(p=kind, k=r(k), m=[round(x, 5) for x in mul(inv(iso(kind, k)), m)])
        if fill: item['f'] = {'black': '#000', 'white': '#fff'}.get(fill, fill)
        if stroke: item['s'] = stroke; item['w'] = float(el.get('stroke-width') or 1)
        if op < 1: item['o'] = r(op)
        if el.get('mask'):
            mk = defs[el.get('mask')[5:-1]][0]; mk = defs[mk.get(HREF)[1:]] if mk.tag == NS + 'use' else mk
            item['c'] = mk.get('d')
        out.append(item)
    walk(root, (1, 0, 0, 1, OX, OY), 1)
    return out

device, decor = convert(os.path.join(HERE, '../scene-device.svg'), False), convert(os.path.join(HERE, '../scene-decor.svg'), True)
body = lambda a: '[\n' + ',\n'.join(json.dumps(i, separators=(',', ':')) for i in a) + '\n]'
open(os.path.join(HERE, '../device.js'), 'w').write('// Собрано tools/build_device.py — руками не править.\nexport const DEVICE = ' + body(device) + ';\nexport const DECOR = ' + body(decor) + ';\n')
from collections import Counter
print(Counter((i['p'], i['k']) for i in device)); print([(i['p'], i['k'], i.get('f') or i.get('s')) for i in decor])

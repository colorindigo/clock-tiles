#!/usr/bin/env python3
"""Удлиняет телефон на одну секцию цифр: phone-source.svg → ../bg-long.svg (заставки) и слои сцены с виджетами:
../scene-device.svg — телефон, ../scene-decor.svg — карточки, стоявшие за ним (их двигает раскладка сцены).

Источник — SVG группы 6583:68794 из Figma. Контуры корпуса разрезаются поперёк посередине, всё правее разреза
сдвигается вдоль оси колонок на 11 клеток (секция — две цифры и двоеточие), прямые рёбра между половинами растут сами.
Цифры выброшены: их рисует clock-tiles.js.
"""
import math, os, re
HERE = os.path.dirname(os.path.abspath(__file__))
COS30 = math.cos(math.pi / 6)
PITCH = 21.1
D = 11 * PITCH                          # длина секции вдоль оси колонок
DX, DY = D * COS30, -D / 2              # она же на картинке
OX, OY = 404.94, 38.55                  # начало SVG группы в координатах фрейма
CUT = 162.1 + 9.5 * PITCH               # разрез по середине корпуса: там все контуры прямые (координата u фрейма)
VIEW = (800, 18 - 116, 616 + 201, 536 + 116)   # кадр в координатах фрейма — тот же FRAME, что в модуле

L = open(os.path.join(HERE, 'phone-source.svg')).read().split('\n')

def block(name, start=0):
    """Строки элемента с данным id: группа — вместе с содержимым."""
    i = next(k for k in range(start, len(L)) if f'id="{name}"' in L[k])
    if not L[i].startswith('<g'): return i, i
    depth = 0
    for k in range(i, len(L)):
        if L[k].startswith('<g'): depth += 1
        if L[k].startswith('</g>'):
            depth -= 1
            if depth == 0: return i, k

NUM = re.compile(r'-?\d+\.?\d*(?:e-?\d+)?')
moved = kept = 0
def stretch(line):
    """Путь: точки за разрезом уезжают на секцию."""
    global moved, kept
    d = re.search(r' d="([^"]+)"', line).group(1)
    assert not re.search('[HVhvclsqta]', d), 'ожидались абсолютные M L C Z'
    n = [0]
    pts = list(map(float, NUM.findall(d)))
    out = []
    for x, y in zip(pts[::2], pts[1::2]):
        u = (x + OX) / (2 * COS30) - (y + OY)
        if u > CUT: x, y = x + DX, y + DY; moved += 1
        else: kept += 1
        out += [x, y]
    it = iter(out)
    return line.replace(d, NUM.sub(lambda m: f'{next(it):.3f}'.rstrip('0').rstrip('.'), d))

out = {i: l for i, l in enumerate(L)}
# фон экспорта и цифры не нужны
out.pop(1)
for g in ('12345679', '12345680', '12345681', '12345686'):
    a, b = block(g)
    for k in range(a, b + 1): out.pop(k)

# корпус: контуры тянутся
for name in ('Rectangle 9871', 'Rectangle 161125681', 'Rectangle 161125684', 'Rectangle 161125683', 'Rectangle 161125680', 'Rectangle 161125682'):
    i, _ = block(name); out[i] = stretch(L[i])
a, b = block('Rectangle 161125678')        # экран: чёрный прямоугольник и его край
out[a + 1] = re.sub(r'height="([\d.]+)"', lambda m: f'height="{float(m[1]) + D:.3f}"', L[a + 1])
out[a + 1] = re.sub(r'([\d.]+) ([\d.]+)\)"', lambda m: f'{float(m[1]) + DX:.3f} {float(m[2]) + DY:.3f})"', out[a + 1])
out[a + 2] = stretch(L[a + 2])

def wrap(name, dx, dy, last=None):
    a, b = block(name)
    if last: b = block(last)[1]
    out[a] = f'<g transform="translate({dx:.3f} {dy:.3f})">' + out[a]
    out[b] = out[b] + '</g>'
# дальний край: кнопки, галочки, подписи — на секцию
wrap('Rectangle 49', DX, DY, 'Rectangle 52')
wrap('Vector_3', DX, DY, 'Vector_5')
wrap('Rectangle 9687', DX, DY, 'Rectangle 9712')
wrap('Rectangle 9594_2', DX, DY, 'Rectangle 9666_2')
# динамик на боковине остаётся посередине — на полсекции
wrap('Rectangle 161125669', DX / 2, DY / 2, 'Rectangle 161125677')
wrap('Vector', DX / 2, DY / 2, 'Vector_2')
# двоеточие со стрелками: второе — такое же через секцию
a, _ = block('Vector 2822'); b = block('Rectangle 161125665_3')[1]
out[b] += f'<g transform="translate({DX:.3f} {DY:.3f})">' + ''.join(L[a:b + 1]) + '</g>'

svg = '\n'.join(out[k] for k in sorted(out))
used = set(re.findall(r'#([\w]+)"', svg)) | set(re.findall(r'url\(#([\w]+)\)', svg))
svg = re.sub(r' id="([^"]*)"', lambda m: m[0] if m[1] in used else '', svg)
# определения выброшенных цифр
svg = re.sub(r'<path id="(stroke\d+_\w+)"[^>]*/>\n?', lambda m: m[0] if svg.count('#' + m[1] + '"') + svg.count('#' + m[1] + ')') else '', svg)
x, y, w, h = VIEW
svg = re.sub(r'<svg [^>]*>', f'<svg width="{w}" height="{h}" viewBox="{x - OX:.2f} {y - OY:.2f} {w} {h}" fill="none" xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink">', svg, count=1)
open(os.path.join(HERE, '..', 'bg-long.svg'), 'w').write(svg)
print('точек сдвинуто', moved, 'на месте', kept, 'байт', len(svg))

# --- слои сцены с виджетами: общий кадр шире, карточки за телефоном отдельно
SCENE = (600, -420, 1260, 1210)         # кадр слоёв в координатах фрейма — тот же LAYER, что в scene.js
DECOR = [('Group 244904', None), ('Group 2131329133', None), ('Star 20', 'Star 24'), ('Group_34', None)]
NEIGHBOUR = 'Rectangle 161125685'       # линия соседнего телефона, раньше её отрезал край кадра
decor, device = {}, dict(out)
for name, last in DECOR:
    a, b = block(name)
    if last: b = block(last)[1]
    for k in range(a, b + 1): decor[k] = device.pop(k)
device.pop(block(NEIGHBOUR)[0])

def clean(body):
    used = set(re.findall(r'#(\w+)"', body)) | set(re.findall(r'url\(#(\w+)\)', body))
    body = re.sub(r' id="([^"]*)"', lambda m: m[0] if m[1] in used else '', body)
    return re.sub(r'<path id="(stroke\d+_\w+)"[^>]*/>\n?', lambda m: m[0] if f'#{m[1]}"' in body or f'#{m[1]})' in body else '', body)

def write(name, body):
    x, y, w, h = SCENE
    head = f'<svg width="{w}" height="{h}" viewBox="{x - OX:.2f} {y - OY:.2f} {w} {h}" fill="none" xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink">'
    open(os.path.join(HERE, '..', name), 'w').write(head + '\n' + body + '\n</svg>\n')
    print(name, len(body))

inner = '\n'.join(device[k] for k in sorted(device) if not L[k].startswith(('<svg', '</svg')))
write('scene-device.svg', clean(inner))
inner = '\n'.join(decor[k] for k in sorted(decor)) + '\n' + '\n'.join(L[k] for k in range(len(L)) if L[k].startswith('<path id="stroke') and L[k - 1] is not None and k > block('Group_34')[1])
write('scene-decor.svg', clean(re.sub(r'\n<path id="stroke[^\n]*', '', inner)))

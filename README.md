# Часы из плашек

Телефон-часы с текущим временем, а вокруг — стена виджетов до края окна. Всё собрано из одних и тех же пикселей. Canvas 2D, без зависимостей.

**Посмотреть**

- [Ночь](https://colorindigo.github.io/clock-tiles/) · [День](https://colorindigo.github.io/clock-tiles/#light) · [Фронтально](https://colorindigo.github.io/clock-tiles/#front)
- Тёплый тон: [ночь](https://colorindigo.github.io/clock-tiles/#warm) · [день](https://colorindigo.github.io/clock-tiles/#light-warm)
- [Система плиток](https://colorindigo.github.io/clock-tiles/system.html) — элементы и правила, из которых собрана стена

Настройки — виджеты вокруг часов: View (3D / 2D), Theme (ночь / день), Tone (холодный / тёплый), Background (четыре фона), Digits (рисунок цифр), Wall (вся стена / только часы). Для клавиатуры те же настройки открываются внизу по Tab.

## Главный закон

Один крупный объект из пикселей и небольшой обычный текст. Из пикселей сделан либо рисунок, либо число.

## Файлы

| Файл | Что это |
|---|---|
| `index.html`, `scene.js` | страница и сцена: два вида, переключатели |
| `clock-tiles.js` | сами часы и смена цифр плашками |
| `kit.js`, `builder.js` | дизайн-система: пиксель, сетка, переходы, сборка виджета |
| `controls.js` | виджеты-настройки у часов |
| `tiles.js`, `bands.js`, `rounds.js` | плитки, капсулы браслетов, круглые часы |
| `cards.js`, `widgets.js`, `screens.js` | карточки, виджеты, экраны |
| `wall.js`, `ground.js` | расстановка на стене и фон |
| `camera.js`, `device.js`, `theme.js` | изометрия и сквирклы, корпус телефона, темы: день и ночь, холодный и тёплый тон |
| `system.html`, `system.js` | витрина системы |
| `tools/` | сборка корпуса телефона из макета |

## Запуск

```bash
python3 -m http.server 4184
```

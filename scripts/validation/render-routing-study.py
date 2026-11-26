"""Render the synthetic routing measurements as a standalone comparison figure."""
import json
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[2]
data = json.loads((ROOT/'research/experiments/routing-results.json').read_text())
cases = data['cases']
canvas = Image.new('RGB', (1440, 1670), '#f0f3f6')
draw = ImageDraw.Draw(canvas)
colors = ['#1b65af', '#c24b1e', '#18784f', '#8b45a0', '#76540e', '#157a83', '#4b58a7']
font_title = ImageFont.truetype('segoeuib.ttf', 38)
font_panel = ImageFont.truetype('segoeuib.ttf', 22)
font_body = ImageFont.truetype('segoeui.ttf', 17)
draw.text((38, 26), 'Orthogonal routing on synthetic fixtures', font=font_title, fill='#192735')
draw.text((40, 79), 'Solid rectangles are obstacles. Dashed rectangles show clearance. Open diamonds mark terminals without a route.', font=font_body, fill='#334b61')
draw.text((40, 105), 'Each panel uses its own world bounds. Colors distinguish routes within a panel.', font=font_body, fill='#334b61')

for index, case in enumerate(cases):
    ox = 38 + (index % 2) * 694
    oy = 150 + (index // 2) * 370
    draw.rounded_rectangle((ox,oy,ox+668,oy+350), radius=14, fill='white')
    draw.text((ox+20,oy+12), case['id'].replace('-', '  ', 1), font=font_panel, fill='#192735')
    x0, y0, x1, y1 = case['bounds']
    clear = data['parameters']['clearance']
    scale = min(608/(x1-x0), 246/(y1-y0))
    gx = ox+20+(628-(x1-x0)*scale)/2
    gy = oy+54+(246-(y1-y0)*scale)/2

    def xy(point):
        return (gx+(point[0]-x0)*scale, gy+(point[1]-y0)*scale)

    left, top = xy((x0, y0))
    right, bottom = xy((x1, y1))
    draw.rectangle((left, top, right, bottom), outline='#c3cbd3', fill='#f8fafc')
    for x in range(x0+20, x1, 20):
        draw.line([xy((x,y0)),xy((x,y1))], fill='#e7edf2')
    for y in range(y0+20, y1, 20):
        draw.line([xy((x0,y)),xy((x1,y))], fill='#e7edf2')
    for a,b,c,d in case['obstacles']:
        left_h, top_h = xy((max(a-clear,x0), max(b-clear,y0)))
        right_h, bottom_h = xy((min(c+clear,x1), min(d+clear,y1)))
        for x in range(round(left_h), round(right_h), 10):
            for y in (top_h,bottom_h):
                draw.line((x,y,min(x+5,right_h),y), fill='#9baabb')
        for y in range(round(top_h), round(bottom_h), 10):
            for x in (left_h,right_h):
                draw.line((x,y,x,min(y+5,bottom_h)), fill='#9baabb')
        draw.rectangle([xy((a,b)), xy((c,d))], fill='#ccd8e2', outline='#6d8499')
    for j, (result, link) in enumerate(zip(case['results'],case['links'])):
        route = result['path']
        color = colors[j % len(colors)]
        if route:
            draw.line([xy(p) for p in route], fill=color, width=4, joint='curve')
            for x,y in map(xy, link['points']):
                draw.ellipse((x-4,y-4,x+4,y+4), fill=color, outline='white')
        else:
            for x,y in map(xy, link['points']):
                draw.polygon([(x,y-5),(x+5,y),(x,y+5),(x-5,y)], fill='white', outline=color)
    good = sum(r['path'] is not None for r in case['results'])
    blocked = len(case['results']) - good
    caption = f'{good} routed' + (f'  |  {blocked} unreachable' if blocked else '')
    draw.text((ox+20,oy+312),caption,font=font_body,fill='#334b61')

draw.text((40, 1630),'Grid step 4  |  Clearance 8  |  Bend penalty 16  |   Reference site was not used in these experiments',
          font=font_body,fill='#334b61')
canvas.save(ROOT/'research/routing/geometry-study.png', optimize=True)

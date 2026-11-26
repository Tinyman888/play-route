"""Offline grid-routing benchmark over hand-authored geometry. Standard library only."""
from heapq import heappop, heappush
from itertools import pairwise
from pathlib import Path
import json
from time import perf_counter

ROOT = Path(__file__).resolve().parents[2]
STEP = 4
BEND_COST = 16
CLEARANCE = 8
DIRECTIONS = ((STEP, 0), (0, STEP), (-STEP, 0), (0, -STEP))


def inflated(rectangles):
    return [(x0 - CLEARANCE, y0 - CLEARANCE, x1 + CLEARANCE, y1 + CLEARANCE)
            for x0, y0, x1, y1 in rectangles]


def blocked(point, rectangles):
    x, y = point
    return any(x0 < x < x1 and y0 < y < y1 for x0, y0, x1, y1 in rectangles)


def hits(a, b, boxes):
    for x0, y0, x1, y1 in boxes:
        if a[1] == b[1]:
            if y0 < a[1] < y1 and max(min(a[0], b[0]), x0) < min(max(a[0], b[0]), x1):
                return True
        elif x0 < a[0] < x1 and max(min(a[1], b[1]), y0) < min(max(a[1], b[1]), y1):
            return True
    return False


def route(points, boxes, bounds):
    if any(blocked(p, boxes) for p in points):
        return None, 0
    left, top, right, bottom = bounds
    if any(not (left <= x <= right and top <= y <= bottom) for x, y in points):
        return None, 0

    def estimate(point, target_index):
        remaining = [point, *points[target_index:]]
        return sum(abs(a[0]-b[0])+abs(a[1]-b[1]) for a, b in pairwise(remaining))

    start = (points[0], -1, 1)
    parents = {}
    distances = {start: 0}
    queue = [(estimate(points[0], 1), 0, start)]
    expanded = 0
    while queue:
        _, cost, state = heappop(queue)
        if distances[state] != cost:
            continue
        point, last_dir, next_index = state
        expanded += 1
        if next_index == len(points):
            raw = [point]
            while state in parents:
                state = parents[state]
                raw.append(state[0])
            raw.reverse()
            anchors = set(points)
            compact = [raw[0]]
            for i in range(1, len(raw)-1):
                prev, mid, nxt = raw[i-1:i+2]
                if mid in anchors or not (prev[0] == mid[0] == nxt[0] or prev[1] == mid[1] == nxt[1]):
                    compact.append(mid)
            compact.append(raw[-1])
            return compact, expanded
        for direction, (dx, dy) in enumerate(DIRECTIONS):
            x, y = point[0] + dx, point[1] + dy
            neighbor = (x, y)
            if not (left <= x <= right and top <= y <= bottom) or hits(point, neighbor, boxes):
                continue
            next_step = next_index + (neighbor == points[next_index])
            candidate = (neighbor, direction, next_step)
            price = cost + STEP + (BEND_COST if last_dir not in (-1, direction) else 0)
            if price < distances.get(candidate, float('inf')):
                distances[candidate] = price
                parents[candidate] = state
                heappush(queue, (price + estimate(neighbor, next_step), price, candidate))
    return None, expanded


def verify(polyline, terminals, boxes):
    assert polyline[0] == terminals[0] and polyline[-1] == terminals[-1]
    offset = 0
    for waypoint in terminals[1:-1]:
        offset = polyline.index(waypoint, offset + 1)
    for a, b in pairwise(polyline):
        assert a != b and (a[0] == b[0] or a[1] == b[1])
        assert not hits(a, b, boxes)


def measure(case):
    bounds = tuple(case['bounds'])
    boxes = inflated(case['obstacles'])
    samples = []
    for link in case['links']:
        points = [tuple(p) for p in link['points']]
        start = perf_counter()
        result, expanded = route(points, boxes, bounds)
        ms = (perf_counter() - start)*1000
        assert (result is not None) == link.get('reachable', True), link
        if result:
            verify(result, points, boxes)
            assert route(points, boxes, bounds)[0] == result
        legs = list(pairwise(result or []))
        axes = [0 if a[1] == b[1] else 1 for a, b in legs]
        samples.append({'name':link['name'],'path':result,'ms':round(ms,3),
                        'expanded':expanded,'clearance':CLEARANCE,
                        'length':sum(abs(a[0]-b[0])+abs(a[1]-b[1]) for a,b in legs),
                        'bends':sum(a!=b for a,b in pairwise(axes))})
    return {**case,'results':samples}


def workload(size):
    obstacles = []
    links = []
    for i in range(size):
        x, y = 24 + 112*(i % 10), 24 + 80*(i//10)
        obstacles.append((x,y,x+40,y+24))
        if i % 10 and i % 3:
            links.append({'name':f'link-{i}','points':[(x-64,y+12), (x-8,y+12)]})
    return {'id':f'SPARSE-{size}','bounds':[0,0,1160,80*((size+9)//10)+40],
            'obstacles':obstacles,'links':links}


if __name__ == '__main__':
    source = json.loads((ROOT/'data/test-fixtures/routing-cases.json').read_text())
    cases = [measure(c) for c in source['cases']]
    perf = []
    for size in (10, 25, 50, 100, 200):
        run = measure(workload(size))
        ms = sorted(r['ms'] for r in run['results'])
        perf.append({'rectangles':size,'links':len(ms),'p50_ms':ms[len(ms)//2],
                     'p95_ms':ms[(95*len(ms)+99)//100-1],'total_route_ms':round(sum(ms),3)})
    target = ROOT/'research/experiments/routing-results.json'
    target.write_text(json.dumps({'parameters':{'grid':STEP,'bendPenalty':BEND_COST,'clearance':CLEARANCE},
                                  'cases':cases,'sparse_workloads':perf},indent=2)+'\n')
    print(f'{sum(len(c["links"]) for c in cases)} geometry checks passed')
    print(json.dumps(perf,indent=2))


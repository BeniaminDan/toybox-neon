// Lines are flat lists of numbers: [x0, y0, x1, y1, ...].

// Drops points that barely change the shape (Ramer-Douglas-Peucker), so a shaky hand
// becomes a few clean points and a shared link stays short.
export function simplify(line, tolerance) {
    const count = line.length / 2;
    if (count < 3) return line.slice();
    const keep = new Uint8Array(count);
    keep[0] = keep[count - 1] = 1;
    const stack = [[0, count - 1]];
    while (stack.length) {
        const [first, last] = stack.pop();
        let worst = 0;
        let index = -1;
        for (let i = first + 1; i < last; i++) {
            const d = distanceToSegment(line, i * 2, first * 2, last * 2);
            if (d > worst) {
                worst = d;
                index = i;
            }
        }
        if (worst > tolerance) {
            keep[index] = 1;
            stack.push([first, index], [index, last]);
        }
    }
    const out = [];
    for (let i = 0; i < count; i++) if (keep[i]) out.push(line[i * 2], line[i * 2 + 1]);
    return out;
}

// Rounds the corners off a line (Chaikin), the way glass bends in a flame.
export function smooth(line, rounds = 3) {
    let points = line;
    for (let round = 0; round < rounds && points.length >= 6; round++) {
        const next = [points[0], points[1]];
        for (let i = 0; i < points.length - 2; i += 2) {
            const [ax, ay, bx, by] = [points[i], points[i + 1], points[i + 2], points[i + 3]];
            next.push(ax * 0.75 + bx * 0.25, ay * 0.75 + by * 0.25, ax * 0.25 + bx * 0.75, ay * 0.25 + by * 0.75);
        }
        next.push(points[points.length - 2], points[points.length - 1]);
        points = next;
    }
    return points;
}

export function lengthOf(line) {
    let total = 0;
    for (let i = 2; i < line.length; i += 2) total += Math.hypot(line[i] - line[i - 2], line[i + 1] - line[i - 1]);
    return total;
}

// How far point i of a line is from the segment between points a and b (all as indexes into the list).
function distanceToSegment(line, i, a, b) {
    return pointToSegment(line[i], line[i + 1], line[a], line[a + 1], line[b], line[b + 1]);
}

function pointToSegment(px, py, ax, ay, bx, by) {
    const dx = bx - ax;
    const dy = by - ay;
    const span = dx * dx + dy * dy;
    const t = span ? Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / span)) : 0;
    return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
}

export function distanceToLine(x, y, line) {
    if (line.length === 2) return Math.hypot(x - line[0], y - line[1]);
    let best = Infinity;
    for (let i = 2; i < line.length; i += 2) {
        best = Math.min(best, pointToSegment(x, y, line[i - 2], line[i - 1], line[i], line[i + 1]));
    }
    return best;
}

// The box around some lines: { left, top, right, bottom }.
export function boundsOf(lines) {
    const box = { left: Infinity, top: Infinity, right: -Infinity, bottom: -Infinity };
    for (const line of lines) {
        for (let i = 0; i < line.length; i += 2) {
            box.left = Math.min(box.left, line[i]);
            box.right = Math.max(box.right, line[i]);
            box.top = Math.min(box.top, line[i + 1]);
            box.bottom = Math.max(box.bottom, line[i + 1]);
        }
    }
    return box;
}

// Points spaced along a line, every `step` apart, starting `start` in: where the brackets go.
export function pointsAlong(line, step, start = step / 2) {
    const out = [];
    let next = start;
    let walked = 0;
    for (let i = 2; i < line.length; i += 2) {
        const [ax, ay, bx, by] = [line[i - 2], line[i - 1], line[i], line[i + 1]];
        const length = Math.hypot(bx - ax, by - ay);
        while (length > 0 && next <= walked + length) {
            const t = (next - walked) / length;
            out.push([ax + (bx - ax) * t, ay + (by - ay) * t]);
            next += step;
        }
        walked += length;
    }
    return out;
}

export const moveLine = (line, dx, dy) => line.map((value, i) => value + (i % 2 ? dy : dx));

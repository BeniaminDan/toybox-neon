import { TAU } from "./maths.js";

// Ready-made signs, drawn in a box 100 units across centred on (0, 0). Each part is one tube
// colour: a part with `colour` keeps it, the rest take the colour you picked. Shapes are
// written like SVG paths (M, L, C, Q and Z, absolute) or built from circles and arcs.

const CURVE_STEPS = 14; // points per curve

// Turns a path like "M 0 0 C 10 0 20 10 20 20" into lines of points.
function pathLines(path) {
    const tokens = path.match(/[MLCQZ]|-?[\d.]+/g) ?? [];
    const lines = [];
    let line = null;
    let x = 0;
    let y = 0;
    let at = 0;
    const next = () => Number(tokens[at++]);
    while (at < tokens.length) {
        const command = tokens[at++];
        if (command === "M") {
            x = next();
            y = next();
            line = [x, y];
            lines.push(line);
        } else if (command === "L") {
            x = next();
            y = next();
            line.push(x, y);
        } else if (command === "C" || command === "Q") {
            const points =
                command === "C"
                    ? [x, y, next(), next(), next(), next(), next(), next()]
                    : quadratic(x, y, next(), next(), next(), next());
            for (let i = 1; i <= CURVE_STEPS; i++) line.push(...cubicAt(points, i / CURVE_STEPS));
            [x, y] = points.slice(6);
        } else if (command === "Z") {
            line.push(line[0], line[1]);
        }
    }
    return lines;
}

// A quadratic curve as the same curve in cubic form.
const quadratic = (x0, y0, cx, cy, x, y) => [
    x0,
    y0,
    x0 + (2 / 3) * (cx - x0),
    y0 + (2 / 3) * (cy - y0),
    x + (2 / 3) * (cx - x),
    y + (2 / 3) * (cy - y),
    x,
    y,
];

function cubicAt([x0, y0, x1, y1, x2, y2, x3, y3], t) {
    const s = 1 - t;
    return [
        s * s * s * x0 + 3 * s * s * t * x1 + 3 * s * t * t * x2 + t * t * t * x3,
        s * s * s * y0 + 3 * s * s * t * y1 + 3 * s * t * t * y2 + t * t * t * y3,
    ];
}

// Part of an ellipse from one angle to another, tilted by `tilt`.
function arc(cx, cy, rx, ry, from, to, tilt = 0, steps = 36) {
    const line = [];
    for (let i = 0; i <= steps; i++) {
        const angle = from + ((to - from) * i) / steps;
        const x = Math.cos(angle) * rx;
        const y = Math.sin(angle) * ry;
        line.push(cx + x * Math.cos(tilt) - y * Math.sin(tilt), cy + x * Math.sin(tilt) + y * Math.cos(tilt));
    }
    return line;
}

const ring = (cx, cy, rx, ry = rx, tilt = 0) => arc(cx, cy, rx, ry, -Math.PI / 2, -Math.PI / 2 + TAU, tilt);

// An arrow head at the end of a line, pointing the way the line was going.
function head(line, size) {
    const n = line.length;
    const [x, y] = [line[n - 2], line[n - 1]];
    const angle = Math.atan2(y - line[n - 3], x - line[n - 4]);
    const side = (turn) => [x + Math.cos(angle + turn) * size, y + Math.sin(angle + turn) * size];
    return [...side(2.5), x, y, ...side(-2.5)];
}

function heart() {
    const line = [];
    for (let i = 0; i <= 64; i++) {
        const t = (i / 64) * TAU;
        const x = 16 * Math.sin(t) ** 3;
        const y = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
        line.push(x * 2.8, -y * 2.8 - 4);
    }
    return [{ lines: [line] }];
}

function star(points = 5, outer = 46, inner = 19, y = 4) {
    const line = [];
    for (let i = 0; i <= points * 2; i++) {
        const r = i % 2 ? inner : outer;
        const angle = -Math.PI / 2 + (i * Math.PI) / points;
        line.push(Math.cos(angle) * r, Math.sin(angle) * r + y);
    }
    return line;
}

// A crescent: the outer circle's edge, then back round the edge of a circle that cuts it.
function crescent() {
    const R = 40;
    const [cx, cy, r] = [17, -10, 33]; // the circle that is cut away
    const d = Math.hypot(cx, cy);
    const a = (R * R - r * r + d * d) / (2 * d);
    const h = Math.sqrt(R * R - a * a);
    const [mx, my] = [(a * cx) / d, (a * cy) / d];
    const top = [mx + (h * cy) / d, my - (h * cx) / d];
    const bottom = [mx - (h * cy) / d, my + (h * cx) / d];
    const outerFrom = Math.atan2(top[1], top[0]);
    let outerTo = Math.atan2(bottom[1], bottom[0]);
    if (outerTo > outerFrom) outerTo -= TAU;
    const innerFrom = Math.atan2(bottom[1] - cy, bottom[0] - cx);
    let innerTo = Math.atan2(top[1] - cy, top[0] - cx);
    if (innerTo < innerFrom) innerTo += TAU;
    return [...arc(0, 0, R, R, outerFrom, outerTo, 0, 40), ...arc(cx, cy, r, r, innerFrom, innerTo, 0, 30).slice(2)];
}

function sparkle(x, y, size) {
    const d = size * 0.28;
    return pathLines(
        `M ${x} ${y - size} Q ${x + d} ${y - d} ${x + size} ${y} Q ${x + d} ${y + d} ${x} ${y + size} Q ${x - d} ${y + d} ${x - size} ${y} Q ${x - d} ${y - d} ${x} ${y - size}`,
    )[0];
}

const STAMPS = {
    heart: { name: "Heart", parts: heart },
    star: { name: "Star", parts: () => [{ lines: [star()] }] },
    cross: {
        name: "Cross",
        parts: () => [
            {
                lines: pathLines(
                    "M -6 -48 L 6 -48 L 6 -24 L 26 -24 L 26 -12 L 6 -12 L 6 48 L -6 48 L -6 -12 L -26 -12 L -26 -24 L -6 -24 Z",
                ),
            },
        ],
    },
    dove: {
        name: "Dove",
        parts: () => [
            {
                lines: [
                    ...pathLines(
                        "M -40 -6 L -31 -11 C -28 -22 -14 -23 -10 -12 C -2 -6 12 -4 24 -2 L 47 -12 L 40 4 L 48 13 L 24 9 C 10 18 -14 18 -24 7 C -28 2 -33 -3 -40 -6",
                    ),
                    ...pathLines("M -8 -11 C -6 -32 8 -44 34 -46 C 26 -36 28 -30 20 -24 C 24 -20 20 -12 12 -6"),
                    ring(-23, -11, 1.6),
                ],
            },
            {
                colour: "green",
                lines: [
                    ...pathLines("M -38 -4 C -42 4 -44 10 -48 18"),
                    ring(-46, 4, 6, 2.6, -0.6),
                    ring(-47, 14, 6, 2.6, 0.5),
                ],
            },
        ],
    },
    fish: { name: "Fish", parts: () => [{ lines: pathLines("M 42 -18 C 14 16 -22 22 -44 0 C -22 -22 14 -16 42 18") }] },
    chapel: {
        name: "Chapel",
        parts: () => [
            {
                lines: [
                    ...pathLines("M -30 44 L -30 -8 L -18 -26 L -6 -8 L -6 44"),
                    ...pathLines("M -6 2 L 17 -16 L 40 2 L 40 44"),
                    ...pathLines("M -46 44 L 48 44"),
                    ...pathLines("M 10 44 L 10 30 C 10 21 24 21 24 30 L 24 44"),
                    ring(-18, 2, 4.5),
                ],
            },
            { colour: "yellow", lines: pathLines("M -18 -26 L -18 -46 M -24 -39 L -12 -39") },
        ],
    },
    arrow: {
        name: "Arrow",
        parts: () => {
            const [body] = pathLines("M -44 30 C -34 -16 6 -30 40 -10");
            return [{ lines: [body, head(body, 16)] }];
        },
    },
    moon: {
        name: "Moon",
        parts: () => [{ lines: [crescent()] }, { colour: "yellow", lines: [sparkle(22, -6, 11), sparkle(40, -36, 6)] }],
    },
    bolt: {
        name: "Lightning",
        parts: () => [{ lines: pathLines("M 12 -48 L -22 6 L 0 6 L -12 48 L 24 -10 L 2 -10 Z") }],
    },
    cocktail: {
        name: "Cocktail",
        parts: () => [
            { lines: pathLines("M -38 -36 L 38 -36 L 0 4 Z M 0 4 L 0 40 M -20 44 Q 0 38 20 44") },
            { colour: "ice", lines: pathLines("M -27 -24 L 27 -24") },
            { colour: "green", lines: [ring(-8, -30, 6.5)] },
            { colour: "white", lines: pathLines("M -2 -36 L 16 -50") },
        ],
    },
    coffee: {
        name: "Coffee",
        parts: () => [
            {
                lines: [
                    ...pathLines("M -32 -10 L 24 -10 L 21 22 Q 19 34 6 34 L -14 34 Q -27 34 -29 22 Z"),
                    arc(25, 9, 11, 12, -Math.PI / 2, Math.PI / 2),
                    ...pathLines("M -42 42 Q -4 48 36 42"),
                ],
            },
            { colour: "white", lines: pathLines("M -14 -18 C -22 -28 -6 -32 -14 -46 M 4 -18 C -4 -28 12 -32 4 -46") },
        ],
    },
    note: {
        name: "Music",
        parts: () => [
            {
                lines: [
                    ring(-24, 32, 11, 8, -0.35),
                    ring(22, 24, 11, 8, -0.35),
                    ...pathLines("M -14 29 L -14 -32 L 32 -42 L 32 21 M -14 -20 L 32 -30"),
                ],
            },
        ],
    },
    open: {
        name: "Open",
        parts: () => [
            { colour: "blue", lines: pathLines("M -50 -24 L 50 -24 L 50 24 L -50 24 Z") },
            {
                lines: [
                    ring(-33, 0, 10, 13),
                    ...pathLines("M -16 13 L -16 -13 L -8 -13 Q 0 -13 0 -6 Q 0 1 -8 1 L -16 1"),
                    ...pathLines("M 16 -13 L 6 -13 L 6 13 L 16 13 M 6 0 L 14 0"),
                    ...pathLines("M 24 13 L 24 -13 L 40 13 L 40 -13"),
                ],
            },
        ],
    },
    smile: {
        name: "Smile",
        parts: () => [
            { lines: [ring(0, 0, 44)] },
            {
                colour: "yellow",
                lines: [
                    ...pathLines("M -15 -16 L -15 -6 M 15 -16 L 15 -6"),
                    arc(0, 2, 26, 26, Math.PI * 0.2, Math.PI * 0.8, 0, 16),
                ],
            },
        ],
    },
    cat: {
        name: "Cat",
        parts: () => [
            {
                lines: pathLines(
                    "M -38 -2 L -36 -44 L -14 -26 Q 0 -30 14 -26 L 36 -44 L 38 -2 C 38 26 20 36 0 36 C -20 36 -38 26 -38 -2",
                ),
            },
            { colour: "green", lines: [ring(-14, -4, 5, 6), ring(14, -4, 5, 6)] },
            {
                colour: "white",
                lines: pathLines(
                    "M -4 8 L 0 12 L 4 8 M -48 6 L -22 10 M -46 20 L -22 15 M 48 6 L 22 10 M 46 20 L 22 15",
                ),
            },
        ],
    },
    planet: {
        name: "Planet",
        parts: () => [{ lines: [ring(0, 0, 27)] }, { colour: "ice", lines: [ring(0, 2, 50, 13, -0.22)] }],
    },
    palm: {
        name: "Palm",
        parts: () => [
            { colour: "orange", lines: pathLines("M 4 46 C 8 22 4 2 -2 -20") },
            {
                colour: "green",
                lines: pathLines(
                    "M -2 -20 C -14 -40 -36 -38 -46 -20 M -2 -20 C 10 -40 32 -40 44 -24 M -2 -20 C -20 -26 -32 -14 -34 4 M -2 -20 C 16 -26 30 -14 30 4 M -2 -20 C -6 -36 -2 -46 8 -48",
                ),
            },
            { colour: "yellow", lines: pathLines("M -40 46 Q 4 36 44 46") },
        ],
    },
};

export const STAMP_IDS = Object.keys(STAMPS);
export const isStamp = (id) => Object.hasOwn(STAMPS, id);
export const stampName = (id) => STAMPS[id]?.name ?? "";

// The parts of a ready-made sign, scaled so the box is `size` units across.
export function stampParts(id, size) {
    if (!isStamp(id)) return [];
    const scale = size / 100;
    return STAMPS[id].parts().map((part) => ({
        colour: part.colour ?? null,
        lines: part.lines.map((line) => line.map((value) => value * scale)),
    }));
}

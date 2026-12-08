import { offscreen } from "./canvas.js";
import { colourById, rgba } from "./colours.js";
import { pointsAlong } from "./paths.js";

// Drawing one piece of the sign: its glass, the brackets that hold it, and its light.
// Widths are in sign units and grow with the Tube setting.

export const GLOW_SHARPNESS = 0.5; // glow pictures are painted at half size: they're soft anyway
const REACH = 64; // sign units the glow spreads past the tube
const GLASS = 9;
const BRACKET_GAP = 70;
const SHIFT = 20000; // px; the tube itself is drawn this far off the picture so only its glow lands

export function piecePaths(piece) {
    return piece.lines.map((line) => {
        const path = new Path2D();
        path.moveTo(line[0], line[1]);
        for (let i = 2; i < line.length; i += 2) path.lineTo(line[i], line[i + 1]);
        return path;
    });
}

// The glow of a lit piece, painted once: a wide soft wash that lights the wall and a tight
// bright halo round the tube. Drawn later at any brightness.
export function glowPicture(piece, box, scale, { width, glow, wet }) {
    const k = scale * GLOW_SHARPNESS;
    const left = box.left - REACH;
    const top = box.top - REACH;
    const w = (box.right - box.left + REACH * 2) * k;
    const h = (box.bottom - box.top + REACH * 2) * k;
    const { canvas, ctx } = offscreen(w, h, 1);
    const { glow: rgb } = colourById(piece.colour);
    const strength = glow * (wet ? 1.2 : 1);
    ctx.setTransform(k, 0, 0, k, -left * k - SHIFT, -top * k);
    ctx.lineCap = ctx.lineJoin = "round";
    ctx.strokeStyle = "#000";
    ctx.shadowOffsetX = SHIFT;
    const layers = [
        [28 * width, 48, 0.55],
        [10 * width, 13, 0.95],
    ];
    for (const [lineWidth, blur, alpha] of layers) {
        ctx.lineWidth = lineWidth;
        ctx.shadowBlur = blur * k;
        ctx.shadowColor = rgba(rgb, Math.min(1, alpha * strength));
        for (const path of piece.paths) ctx.stroke(path);
    }
    return { canvas, x: left, y: top, w: w / k, h: h / k };
}

// The lit tube itself: coloured glass with a near-white core. ctx is in sign units.
export function drawLight(ctx, piece, level, width) {
    if (level <= 0.01) return;
    const { glow, core } = colourById(piece.colour);
    ctx.lineCap = ctx.lineJoin = "round";
    ctx.strokeStyle = rgba(glow, 0.9 * level);
    ctx.lineWidth = 5.5 * width;
    for (const path of piece.paths) ctx.stroke(path);
    ctx.strokeStyle = rgba(core, 0.95 * level);
    ctx.lineWidth = 2.2 * width;
    for (const path of piece.paths) ctx.stroke(path);
}

// The tube when it's dark: its shadow on the wall, clear glass with a glint, and the brackets
// and the black caps at each end that hold the wires.
export function drawGlass(ctx, piece, width) {
    ctx.lineCap = ctx.lineJoin = "round";
    ctx.save();
    ctx.translate(2.5, 4);
    ctx.strokeStyle = "rgba(0,0,0,.35)";
    ctx.lineWidth = GLASS * width;
    for (const path of piece.paths) ctx.stroke(path);
    ctx.restore();

    ctx.strokeStyle = "rgba(255,255,255,.08)";
    ctx.lineWidth = GLASS * width;
    for (const path of piece.paths) ctx.stroke(path);
    ctx.save();
    ctx.translate(-1.2 * width, -1.2 * width);
    ctx.strokeStyle = "rgba(255,255,255,.24)";
    ctx.lineWidth = 1.3 * width;
    for (const path of piece.paths) ctx.stroke(path);
    ctx.restore();

    for (const line of piece.lines) {
        for (const [x, y] of pointsAlong(line, BRACKET_GAP)) dot(ctx, x, y, 3.4, "#3b3337", 0.25);
        const last = line.length - 2;
        dot(ctx, line[0], line[1], 4.6, "#151112", 0.2);
        dot(ctx, line[last], line[last + 1], 4.6, "#151112", 0.2);
    }
}

function dot(ctx, x, y, r, colour, shine) {
    ctx.fillStyle = "rgba(0,0,0,.5)";
    ctx.beginPath();
    ctx.arc(x + 2, y + 3, r * 1.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = colour;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = `rgba(255,255,255,${shine})`;
    ctx.beginPath();
    ctx.arc(x - r * 0.3, y - r * 0.3, r * 0.35, 0, Math.PI * 2);
    ctx.fill();
}

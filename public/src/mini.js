import { colourById, rgba } from "./colours.js";
import { boundsOf } from "./paths.js";

// A small lit picture of some pieces, for the font and sign pickers.
export function drawMini(canvas, pieces) {
    const ctx = canvas.getContext("2d");
    const { width, height } = canvas;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, width, height);
    const box = boundsOf(pieces.flatMap((piece) => piece.lines));
    if (!Number.isFinite(box.left)) return;
    const pad = height * 0.18;
    const scale = Math.min(
        (width - pad * 2) / (box.right - box.left || 1),
        (height - pad * 2) / (box.bottom - box.top || 1),
    );
    ctx.translate(width / 2 - ((box.left + box.right) / 2) * scale, height / 2 - ((box.top + box.bottom) / 2) * scale);
    ctx.lineCap = ctx.lineJoin = "round";
    for (const piece of pieces) {
        const { glow, core } = colourById(piece.colour);
        for (const [style, lineWidth, blur] of [
            [rgba(glow, 0.9), height * 0.05, height * 0.1],
            [rgba(core, 1), height * 0.02, 0],
        ]) {
            ctx.strokeStyle = style;
            ctx.lineWidth = lineWidth;
            ctx.shadowColor = rgba(glow, 1);
            ctx.shadowBlur = blur;
            for (const line of piece.lines) {
                ctx.beginPath();
                for (let i = 0; i < line.length; i += 2) {
                    ctx.lineTo(line[i] * scale, line[i + 1] * scale);
                }
                ctx.stroke();
            }
        }
    }
    ctx.shadowBlur = 0;
}

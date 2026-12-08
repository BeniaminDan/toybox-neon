import { clamp } from "./maths.js";

// The walls the sign hangs on, and the pavement under them. Painted once per size.

export const WALLS = [
    { id: "brick", name: "Brick" },
    { id: "tiles", name: "Tiles" },
    { id: "concrete", name: "Concrete" },
    { id: "wood", name: "Wood" },
    { id: "plain", name: "Plain" },
];

export const floorHeight = (H) => clamp(H * 0.14, 56, 130);

const WET = 0.78; // wet walls look darker
const tone = (r, g, b, wet) => {
    const k = wet ? WET : 1;
    return `rgb(${(r * k) | 0},${(g * k) | 0},${(b * k) | 0})`;
};

export function paintWall(ctx, W, H, id, wet, rng) {
    const floor = H - floorHeight(H);
    const painters = { brick, tiles, concrete, wood, plain };
    (painters[id] ?? brick)(ctx, W, floor, wet, rng);
    if (wet) runs(ctx, W, floor, rng);
    paintFloor(ctx, W, H, floor, wet, rng);
    vignette(ctx, W, H);
}

function brick(ctx, W, H, wet, rng) {
    ctx.fillStyle = tone(26, 16, 19, wet);
    ctx.fillRect(0, 0, W, H);
    const bw = clamp(W / 16, 46, 80);
    const bh = bw * 0.42;
    for (let row = 0, y = -bh * 0.3; y < H; row++, y += bh) {
        for (let x = -(row % 2) * (bw / 2); x < W; x += bw) {
            const v = rng.next();
            ctx.fillStyle = tone(54 + v * 18, 30 + v * 9, 32 + v * 8, wet);
            ctx.beginPath();
            ctx.roundRect(x + 2, y + 2, bw - 4, bh - 4, 2);
            ctx.fill();
            ctx.fillStyle = `rgba(255,255,255,${wet ? 0.07 : 0.035})`;
            ctx.fillRect(x + 3, y + 2, bw - 6, 1.5);
            ctx.fillStyle = "rgba(0,0,0,.25)";
            ctx.fillRect(x + 3, y + bh - 4, bw - 6, 1.5);
            specks(ctx, rng, x + 3, y + 3, bw - 8, bh - 8, 6);
        }
    }
}

function tiles(ctx, W, H, wet, rng) {
    ctx.fillStyle = tone(12, 22, 22, wet);
    ctx.fillRect(0, 0, W, H);
    const tw = clamp(W / 20, 34, 60);
    const th = tw / 2;
    for (let row = 0, y = H - th; y > -th; row++, y -= th) {
        for (let x = -(row % 2) * (tw / 2); x < W; x += tw) {
            const v = rng.next();
            ctx.fillStyle = tone(30 + v * 8, 58 + v * 10, 56 + v * 10, wet);
            ctx.beginPath();
            ctx.roundRect(x + 1.5, y + 1.5, tw - 3, th - 3, 3);
            ctx.fill();
            ctx.fillStyle = `rgba(255,255,255,${wet ? 0.1 : 0.06})`;
            ctx.fillRect(x + 4, y + 3, tw * 0.5, 1.5);
        }
    }
}

function concrete(ctx, W, H, wet, rng) {
    ctx.fillStyle = tone(50, 50, 54, wet);
    ctx.fillRect(0, 0, W, H);
    for (let i = 0; i < (W * H) / 40; i++) {
        ctx.fillStyle = `rgba(${rng.chance(0.5) ? "0,0,0" : "255,255,255"},${0.03 + rng.next() * 0.05})`;
        ctx.fillRect(rng.next() * W, rng.next() * H, 1.5, 1.5);
    }
    const panel = clamp(W / 4, 180, 300);
    const tall = panel * 0.62;
    ctx.fillStyle = "rgba(0,0,0,.35)";
    for (let x = panel; x < W; x += panel) ctx.fillRect(x, 0, 2, H);
    for (let y = H - tall; y > 0; y -= tall) ctx.fillRect(0, y, W, 2);
    for (let x = panel / 4; x < W; x += panel / 2) {
        for (let y = H - tall * 0.25; y > 0; y -= tall / 2) {
            ctx.fillStyle = "rgba(0,0,0,.45)";
            ctx.beginPath();
            ctx.arc(x, y, 3.5, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = "rgba(255,255,255,.06)";
            ctx.fillRect(x - 3, y + 3.5, 6, 1);
        }
    }
}

function wood(ctx, W, H, wet, rng) {
    ctx.fillStyle = "#0c0806";
    ctx.fillRect(0, 0, W, H);
    const plank = clamp(W / 12, 48, 86);
    for (let x = 0; x < W; x += plank) {
        const v = rng.next();
        ctx.fillStyle = tone(48 + v * 16, 31 + v * 9, 22 + v * 6, wet);
        ctx.fillRect(x + 1.5, 0, plank - 3, H);
        ctx.strokeStyle = "rgba(0,0,0,.16)";
        ctx.lineWidth = 1.2;
        for (let k = 0; k < 4; k++) {
            const base = x + 6 + rng.next() * (plank - 12);
            const wave = 2 + rng.next() * 4;
            ctx.beginPath();
            for (let y = 0; y <= H; y += 12) ctx.lineTo(base + Math.sin(y / 70 + k) * wave, y);
            ctx.stroke();
        }
        const knotY = rng.next() * H;
        ctx.fillStyle = "rgba(0,0,0,.18)";
        ctx.beginPath();
        ctx.ellipse(x + plank / 2, knotY, 5, 9, 0, 0, Math.PI * 2);
        ctx.fill();
    }
}

function plain(ctx, W, H, wet) {
    ctx.fillStyle = tone(30, 33, 64, wet);
    ctx.fillRect(0, 0, W, H);
}

function paintFloor(ctx, W, H, top, wet, rng) {
    ctx.fillStyle = wet ? "#0e0d12" : "#18171c";
    ctx.fillRect(0, top, W, H - top);
    ctx.fillStyle = "rgba(0,0,0,.45)";
    ctx.fillRect(0, top - 6, W, 6); // the shadow where wall meets pavement
    ctx.fillStyle = wet ? "rgba(255,255,255,.12)" : "rgba(255,255,255,.07)";
    ctx.fillRect(0, top, W, 2);
    // Slab joints, leaning out from a point far above the middle.
    ctx.strokeStyle = "rgba(0,0,0,.4)";
    ctx.lineWidth = 1.5;
    const slab = clamp(W / 7, 90, 160);
    for (let x = -W; x < W * 2; x += slab) {
        ctx.beginPath();
        ctx.moveTo(W / 2 + (x - W / 2) * 0.8, top);
        ctx.lineTo(W / 2 + (x - W / 2) * 1.3, H);
        ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(0, top + (H - top) * 0.42);
    ctx.lineTo(W, top + (H - top) * 0.42);
    ctx.stroke();
    if (wet) {
        // Puddles: darker, smoother patches.
        for (let i = 0; i < W / 120; i++) {
            ctx.fillStyle = "rgba(0,0,0,.28)";
            ctx.beginPath();
            ctx.ellipse(
                rng.next() * W,
                top + (0.3 + rng.next() * 0.6) * (H - top),
                30 + rng.next() * 70,
                5 + rng.next() * 7,
                0,
                0,
                Math.PI * 2,
            );
            ctx.fill();
        }
    }
}

// Wet trails where water has run down the wall.
function runs(ctx, W, H, rng) {
    ctx.lineCap = "round";
    for (let i = 0; i < W / 9; i++) {
        const x = rng.next() * W;
        const top = rng.next() * H;
        ctx.strokeStyle = `rgba(200,215,255,${0.025 + rng.next() * 0.04})`;
        ctx.lineWidth = 1 + rng.next() * 2;
        ctx.beginPath();
        ctx.moveTo(x, top);
        ctx.lineTo(x + rng.range(-3, 3), top + 30 + rng.next() * (H - top));
        ctx.stroke();
    }
}

function specks(ctx, rng, x, y, w, h, count) {
    for (let k = 0; k < count; k++) {
        ctx.fillStyle = `rgba(${rng.chance(0.5) ? "0,0,0" : "255,230,220"},${0.06 + rng.next() * 0.08})`;
        ctx.fillRect(x + rng.next() * w, y + rng.next() * h, 1.5, 1.5);
    }
}

function vignette(ctx, W, H) {
    const shade = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.35, W / 2, H / 2, Math.hypot(W, H) * 0.6);
    shade.addColorStop(0, "rgba(0,0,0,0)");
    shade.addColorStop(1, "rgba(0,0,0,.7)");
    ctx.fillStyle = shade;
    ctx.fillRect(0, 0, W, H);
}

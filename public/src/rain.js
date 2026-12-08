import { offscreen } from "./canvas.js";
import { clamp } from "./maths.js";

const SPEED = [700, 1100]; // px per second
const LENGTH = [14, 26]; // px
const SLANT = 0.12; // sideways px per px of fall
const SPLASH_LIFE = 0.25; // seconds
const MOST_SPLASHES = 60;
const MAP = 0.5; // the light map is half the screen's size
const DRIPS = 14; // drops running down the wall
const DRIP_SPEED = [12, 45]; // px per second

// Rain falling in front of the sign. Drops near a lit tube catch its colour: the streaks are
// drawn white on their own canvas, then tinted by the sign's light map.
export class Rain {
    #drops = [];
    #drips = [];
    #splashes = [];
    #lit = null;
    W = 1;
    H = 1;
    floor = 1;

    constructor(rng) {
        this.rng = rng;
    }

    resize(W, H, floor) {
        Object.assign(this, { W, H, floor });
        this.#lit = offscreen(W, H, MAP);
        const count = Math.round(clamp((W * H) / 4500, 60, 360));
        this.#drops = Array.from({ length: count }, () => this.#drop(this.rng.next() * H));
        this.#drips = Array.from({ length: DRIPS }, () => this.#drip(this.rng.next() * floor));
    }

    #drip(y) {
        return { x: this.rng.next() * this.W, y, speed: this.rng.range(...DRIP_SPEED) };
    }

    #drop(y) {
        const { rng } = this;
        return {
            x: rng.next() * (this.W + 60) - 30,
            y,
            speed: rng.range(...SPEED),
            length: rng.range(...LENGTH),
            land: this.floor + rng.next() * (this.H - this.floor),
        };
    }

    update(seconds) {
        for (const drop of this.#drops) {
            drop.y += drop.speed * seconds;
            drop.x -= drop.speed * seconds * SLANT;
            if (drop.y < drop.land) continue;
            if (this.#splashes.length < MOST_SPLASHES) this.#splashes.push({ x: drop.x, y: drop.land, age: 0 });
            Object.assign(drop, this.#drop(-drop.length - this.rng.next() * 80));
        }
        for (const drip of this.#drips) {
            drip.y += drip.speed * seconds * (0.4 + Math.abs(Math.sin(drip.y * 0.05))); // drips stop and start
            if (drip.y > this.floor) Object.assign(drip, this.#drip(-10));
        }
        for (const splash of this.#splashes) splash.age += seconds;
        this.#splashes = this.#splashes.filter((splash) => splash.age < SPLASH_LIFE);
    }

    draw(ctx, light) {
        const streaks = new Path2D();
        for (const drop of this.#drops) {
            streaks.moveTo(drop.x, drop.y);
            streaks.lineTo(drop.x + drop.length * SLANT, drop.y - drop.length);
        }
        for (const drip of this.#drips) {
            streaks.moveTo(drip.x, drip.y - 7);
            streaks.lineTo(drip.x, drip.y);
        }
        ctx.lineCap = "round";
        ctx.strokeStyle = "rgba(170,190,225,.22)";
        ctx.lineWidth = 1;
        ctx.stroke(streaks);

        const lit = this.#lit.ctx;
        lit.globalCompositeOperation = "source-over";
        lit.clearRect(0, 0, this.W, this.H);
        lit.strokeStyle = "#fff";
        lit.lineWidth = 2;
        lit.lineCap = "round";
        lit.stroke(streaks);
        lit.globalCompositeOperation = "source-in";
        lit.drawImage(light, 0, 0, this.W, this.H);
        ctx.globalCompositeOperation = "lighter";
        ctx.drawImage(this.#lit.canvas, 0, 0, this.W, this.H);
        ctx.globalCompositeOperation = "source-over";

        ctx.strokeStyle = "rgba(190,205,235,.3)";
        ctx.lineWidth = 1;
        for (const splash of this.#splashes) {
            const t = splash.age / SPLASH_LIFE;
            ctx.globalAlpha = 1 - t;
            ctx.beginPath();
            ctx.ellipse(splash.x, splash.y, 2 + t * 9, 0.6 + t * 2, 0, 0, Math.PI * 2);
            ctx.stroke();
        }
        ctx.globalAlpha = 1;
    }
}

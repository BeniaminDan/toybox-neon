import { FLICKER, WHOLE_SIGN, flashLeft, showLevel, stutter, warmUp } from "./lights.js";

const BUZZ = 10; // ms of phone buzz when a tube strikes

// Works out how bright every tube is from moment to moment (striking on, the light show,
// a tired tube stuttering) and makes the sounds that go with it.
export class Switches {
    #nextStutter = 0;
    #hum = 0;

    constructor(toy) {
        this.toy = toy;
    }

    // Steady pieces (at full brightness, or all at the show's brightness) are drawn from one
    // picture; the rest come back in `live` to be drawn one by one.
    levels() {
        const { toy } = this;
        const show = toy.calm ? "steady" : toy.bar.get("show");
        const wholeSign = WHOLE_SIGN.includes(show);
        const whole = wholeSign ? showLevel(show, 0, 1, toy.time) : 1;
        const lit = toy.items.filter((item) => !item.off);
        const count = lit.reduce((sum, item) => sum + toy.pieces(item).length, 0);
        const live = [];
        let clicked = false;
        let index = 0;
        for (const item of toy.items) {
            const dragged = toy.dragging?.item === item;
            for (const piece of toy.pieces(item)) {
                let level = 0;
                let settled = true;
                if (!item.off) {
                    const warming = warmUp(toy.time - piece.since);
                    settled = warming === null;
                    level = settled ? showLevel(show, index++, count, toy.time) : warming;
                    if (level > 0.5 && !piece.bright) {
                        if (!settled) this.#strike(item, piece);
                        else if (!clicked) toy.sound.tick(toy.pan(item)); // relays switching in a light show
                        clicked ||= settled;
                    }
                    piece.bright = level > 0.5;
                }
                const stuttering = piece.stutterUntil > toy.time;
                if (stuttering) level *= stutter(toy.time);
                const steady = !item.off && settled && !stuttering && !dragged && (wholeSign || level === 1);
                if (steady !== piece.steady) toy.painter.lightsChanged();
                piece.steady = steady;
                if (!steady && !item.off && level > 0.01) live.push([piece, level, dragged ? toy.dragging : null]);
            }
        }
        return { live, whole };
    }

    #strike(item, piece) {
        const { toy } = this;
        toy.sound.strike(toy.pan(item), flashLeft(toy.time - piece.since));
        if (toy.fingers.used && piece === toy.pieces(item)[0]) navigator.vibrate?.(BUZZ);
    }

    // Now and then a tired tube stutters, as often as the Old tubes setting says.
    maybeStutter() {
        const { toy } = this;
        if (toy.calm || toy.time < this.#nextStutter) return;
        const gap = FLICKER[toy.bar.get("flicker")] ?? FLICKER.some;
        if (gap === Infinity) {
            this.#nextStutter = toy.time + 1;
            return;
        }
        this.#nextStutter = toy.time + toy.rng.range(...gap);
        const lit = toy.items.filter((item) => !item.off);
        if (!lit.length) return;
        const item = toy.rng.pick(lit);
        const piece = toy.rng.pick(toy.pieces(item));
        if (!piece?.steady) return;
        const seconds = toy.rng.range(0.25, 0.7);
        piece.stutterUntil = toy.time + seconds;
        toy.sound.stutter(toy.pan(item), seconds);
    }

    // The transformers hum louder with more light on the wall.
    hum(live, whole) {
        const { toy } = this;
        let light = live.reduce((sum, [, level]) => sum + level, 0);
        for (const item of toy.items) for (const piece of toy.pieces(item)) if (piece.steady) light += whole;
        if (Math.abs(light - this.#hum) < 0.05) return;
        this.#hum = light;
        toy.sound.hum(light);
    }
}

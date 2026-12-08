import { smoothstep } from "./maths.js";

// How bright each piece of the sign is from moment to moment, from 0 (dark) to 1.

// When a tube is switched on it stutters a few times before it settles: [from, to] seconds lit.
const STRIKES = [
    [0.05, 0.12],
    [0.2, 0.26],
    [0.38, 0.42],
    [0.55, 0.95],
];
export const WARM_UP = 0.95; // seconds from switch on to steady

// null once the tube has settled.
export function warmUp(age) {
    if (age >= WARM_UP) return null;
    if (age < 0) return 0;
    const strike = STRIKES.find(([from, to]) => age > from && age < to);
    if (!strike) return 0.04;
    return strike === STRIKES[STRIKES.length - 1] ? 0.55 + 0.45 * smoothstep(0.55, 0.9, age) : 0.7;
}

// Seconds left of the flash a warming tube is in, so its sound can last as long.
export function flashLeft(age) {
    const strike = STRIKES.find(([from, to]) => age >= from && age < to);
    return strike ? strike[1] - age : 0;
}

// A tired tube stutters: fast uneven blinks for as long as the stutter lasts.
export const stutter = (time) => (Math.sin(time * 90) + Math.sin(time * 37) > 0.3 ? 1 : 0.25);

export const SHOWS = [
    { id: "steady", name: "Steady" },
    { id: "spell", name: "One by one" },
    { id: "chase", name: "Chase" },
    { id: "blink", name: "Blink" },
    { id: "breathe", name: "Breathe" },
    { id: "sparkle", name: "Sparkle" },
];

const STEP = 0.32; // seconds per piece in One by one and Chase
const HOLD = 1.6; // seconds the whole sign stays lit at the end of One by one
const DARK = 0.6; // seconds it stays dark before starting again
const BAND = 3; // pieces lit at once in Chase

// Shows where the whole sign is always equally bright.
export const WHOLE_SIGN = ["blink", "breathe"];

// The light show's brightness for piece `index` of `count` at `time` seconds.
export function showLevel(show, index, count, time) {
    switch (show) {
        case "spell": {
            const cycle = count * STEP + HOLD + DARK;
            const at = time % cycle;
            return at < count * STEP + HOLD && at >= index * STEP ? 1 : 0;
        }
        case "chase": {
            const head = Math.floor(time / STEP) % Math.max(1, count);
            return (head - index + count) % count < Math.min(BAND, count - 1 || 1) ? 1 : 0;
        }
        case "blink":
            return time % 1.4 < 0.9 ? 1 : 0;
        case "breathe":
            return 0.55 + 0.45 * Math.cos(time * 2.2);
        case "sparkle": {
            const seed = Math.sin(index * 12.9898 + Math.floor(time * 3) * 78.233) * 43758.5453;
            return seed - Math.floor(seed) < 0.15 ? 0.15 : 1;
        }
        default:
            return 1;
    }
}

// Seconds until the next tired tube stutters, by how worn the sign is.
export const FLICKER = { none: Infinity, some: [5, 13], lots: [0.8, 3] };

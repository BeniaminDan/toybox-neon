import { smooth } from "./paths.js";

// Typed words as neon: each letter of a single-line font becomes its own tube, so a sign can
// light up one letter at a time.

export const FONTS = [
    { id: "script", name: "Script" },
    { id: "clean", name: "Clean" },
    { id: "retro", name: "Retro" },
    { id: "space", name: "Space" },
    { id: "pen", name: "Pen" },
    { id: "doodle", name: "Doodle" },
];
export const MOST_LETTERS = 24;

const EM = 1000; // font units to the em
const MIDDLE = 0.28; // ems above the baseline that sit on the line the words are centred on
const SPACING = { script: 0, pen: 0.02, clean: 0.04, retro: 0.04, space: 0.06, doodle: 0.03 }; // extra ems between letters

const loaded = new Map();

export const isFont = (id) => FONTS.some((font) => font.id === id);

// Fonts are big, so each one is fetched the first time it's needed.
export async function loadFont(id) {
    if (!isFont(id)) id = FONTS[0].id;
    if (!loaded.has(id)) loaded.set(id, (await import(`./fonts/${id}.js`)).default.glyphs);
    return loaded.get(id);
}

// Keeps only letters the font has, squeezes spaces, and cuts to length.
export function cleanWords(text, glyphs) {
    const kept = [...String(text ?? "")].filter((letter) => letter === " " || glyphs?.[letter]);
    return kept.join("").replace(/\s+/g, " ").trim().slice(0, MOST_LETTERS);
}

// Lines for each letter of the words, `size` units to the em, centred on (0, 0).
export function letterLines(text, fontId, size) {
    const glyphs = loaded.get(fontId);
    if (!glyphs) return [];
    const scale = size / EM;
    const gap = (SPACING[fontId] ?? 0) * EM;
    const letters = [];
    let pen = 0;
    for (const letter of cleanWords(text, glyphs)) {
        const [advance, ...strokes] = glyphs[letter] ?? glyphs[" "];
        if (strokes.length) letters.push(strokes.map((stroke) => toLine(stroke, pen)));
        pen += advance + gap;
    }
    const width = pen - gap;
    return letters.map((lines) =>
        lines.map((line) =>
            smooth(
                line.map((value, i) => (i % 2 ? value + MIDDLE * EM : value - width / 2) * scale),
                2,
            ),
        ),
    );
}

const toLine = (stroke, pen) => stroke.split(" ").map((value, i) => (i % 2 ? Number(value) : Number(value) + pen));

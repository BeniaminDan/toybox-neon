// The gases and coated glass a neon tube can glow in. glow = the light it throws, core = the
// hot middle of the tube, which looks almost white.
export const COLOURS = [
    { id: "pink", name: "Pink", glow: [255, 60, 170], core: [255, 222, 242] },
    { id: "red", name: "Red", glow: [255, 52, 40], core: [255, 214, 200] },
    { id: "orange", name: "Orange", glow: [255, 120, 30], core: [255, 226, 190] },
    { id: "yellow", name: "Yellow", glow: [255, 206, 40], core: [255, 246, 206] },
    { id: "green", name: "Green", glow: [70, 255, 120], core: [220, 255, 228] },
    { id: "ice", name: "Ice blue", glow: [70, 230, 255], core: [222, 252, 255] },
    { id: "blue", name: "Blue", glow: [60, 110, 255], core: [210, 224, 255] },
    { id: "purple", name: "Purple", glow: [170, 70, 255], core: [236, 216, 255] },
    { id: "white", name: "Warm white", glow: [255, 226, 190], core: [255, 250, 240] },
];

export const MIXED = "mixed"; // every new tube, or letter, in the next colour along

const byId = new Map(COLOURS.map((colour) => [colour.id, colour]));
export const colourById = (id) => byId.get(id) ?? COLOURS[0];
export const isColour = (id) => byId.has(id);

export const rgba = ([r, g, b], alpha) => `rgba(${r},${g},${b},${alpha})`;

// For Mixed: the colour after this one, skipping white.
export function nextColour(id) {
    const list = COLOURS.filter((colour) => colour.id !== "white");
    const at = list.findIndex((colour) => colour.id === id);
    return list[(at + 1) % list.length].id;
}

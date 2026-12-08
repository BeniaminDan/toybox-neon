import { COLOURS, MIXED, rgba } from "./colours.js";
import { FONTS } from "./lettering.js";
import { SHOWS } from "./lights.js";
import { encodeSign } from "./sign-code.js";
import { STARTER } from "./starter.js";
import { WALLS } from "./walls.js";

export const HELP = [
    "Draw on the wall with your finger or the mouse. Let go and it turns into a neon tube.",
    "Tap a tube to switch it off or on. Drag a tube to move it.",
    "Write puts your words up in one of six neon fonts. Signs has ready-made ones.",
    "Light show makes the sign spell itself out, chase, blink or breathe.",
    "Rain wets the wall and the pavement shines. Wall changes what the sign hangs on.",
    "Your sign is kept for next time. Copy a link (top right) to share it.",
    "A few words and signs light up a little more than the wall.",
];

// Settings and their usual values, which "Reset settings" puts back.
export const SETTINGS = { width: 100, glow: 100, flicker: "some" };

const MIXED_PAINT = `conic-gradient(${COLOURS.slice(0, 8)
    .map((colour) => rgba(colour.glow, 1))
    .join(", ")}, ${rgba(COLOURS[0].glow, 1)})`;

// Words instead of numbers next to the sliders. Each list is [up to this value, word].
const wordFor = (steps) => (value) => steps.find(([most]) => value <= most)[1];

const SIZES = {
    type: "choice",
    id: "size",
    label: "Size",
    value: "medium",
    options: [
        { value: "small", label: "Small" },
        { value: "medium", label: "Medium" },
        { value: "big", label: "Big" },
    ],
};

// Everything in the toolbar, in the order it shows.
export function barItems() {
    return [
        {
            type: "swatches",
            id: "colour",
            label: "Colour",
            value: "pink",
            colours: [
                ...COLOURS.map((colour) => ({ value: colour.id, label: colour.name, paint: rgba(colour.glow, 1) })),
                { value: MIXED, label: "Mixed", paint: MIXED_PAINT },
            ],
        },
        {
            type: "menu",
            label: "Write",
            items: [
                { type: "heading", label: "Your words" },
                { type: "words", id: "words", label: "Words", value: "" },
                { type: "fonts", id: "font", label: "Font", value: FONTS[0].id },
                SIZES,
            ],
        },
        {
            type: "menu",
            label: "Signs",
            items: [
                { type: "heading", label: "Ready-made signs" },
                { type: "stamps", label: "Tap one to put it up" },
                SIZES,
            ],
        },
        { type: "action", id: "undo", label: "Undo", icon: "undo", key: "z" },
        { type: "hold", id: "clear", label: "Clear" },
        { type: "sep" },
        {
            type: "menu",
            label: "Light show",
            items: [
                { type: "heading", label: "Light show" },
                {
                    type: "choice",
                    id: "show",
                    value: "steady",
                    options: SHOWS.map((show) => ({ value: show.id, label: show.name })),
                },
            ],
        },
        { type: "toggle", id: "rain", label: "Rain", value: false, variant: "chip" },
        {
            type: "menu",
            label: "Wall",
            items: [
                { type: "heading", label: "Wall" },
                {
                    type: "choice",
                    id: "wall",
                    value: WALLS[0].id,
                    options: WALLS.map((wall) => ({ value: wall.id, label: wall.name })),
                },
                { type: "heading", label: "Tubes" },
                {
                    type: "slider",
                    id: "width",
                    label: "Thickness",
                    min: 60,
                    max: 160,
                    step: 5,
                    value: SETTINGS.width,
                    showValue: true,
                    format: wordFor([
                        [80, "Thin"],
                        [120, "Normal"],
                        [Infinity, "Thick"],
                    ]),
                },
                {
                    type: "slider",
                    id: "glow",
                    label: "Glow",
                    min: 40,
                    max: 160,
                    step: 5,
                    value: SETTINGS.glow,
                    showValue: true,
                    format: wordFor([
                        [75, "Soft"],
                        [125, "Normal"],
                        [Infinity, "Bright"],
                    ]),
                },
                {
                    type: "choice",
                    id: "flicker",
                    label: "Old tubes",
                    value: SETTINGS.flicker,
                    options: [
                        { value: "none", label: "Never flicker" },
                        { value: "some", label: "Flicker now and then" },
                        { value: "lots", label: "Flicker a lot" },
                    ],
                },
                { type: "action", id: "reset", label: "Reset settings", variant: "outline" },
            ],
        },
        { type: "sign", id: "sign", value: encodeSign(STARTER) },
    ];
}

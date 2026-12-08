import { FONTS, MOST_LETTERS, letterLines, loadFont } from "./lettering.js";
import { drawMini } from "./mini.js";
import { STAMP_IDS, stampName, stampParts } from "./stamps.js";

const STYLESHEET = new URL("../menus.css", import.meta.url);
const SAMPLE = "Neon"; // what each font cell writes

function make(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text) node.textContent = text;
    return node;
}

function withStyles(node) {
    const link = make("link");
    link.rel = "stylesheet";
    link.href = STYLESHEET;
    node.prepend(link);
    return node;
}

function picture(width, height) {
    const canvas = make("canvas");
    canvas.width = width * 2;
    canvas.height = height * 2;
    canvas.setAttribute("aria-hidden", "true");
    return canvas;
}

// A title that splits a menu into parts. On phones, where every menu sits in one sheet,
// the titles say which menu each part came from.
export function menuHeading(item) {
    return { el: withStyles(make("p", "menu-heading", item.label)), show() {} };
}

// A box for the words, and a button that puts them up on the wall.
export function wordsInput(item, api, putUp) {
    const wrap = make("div", "words");
    const input = make("input");
    input.type = "text";
    input.maxLength = MOST_LETTERS;
    input.placeholder = "Open late";
    input.autocomplete = "off";
    input.spellcheck = false;
    input.setAttribute("aria-label", item.label);
    input.addEventListener("input", () => api.set(input.value));
    const button = make("button", "pill action-outline", "Put it up");
    button.type = "button";
    button.addEventListener("click", () => {
        if (api.where !== "sheet") api.closePopovers();
        putUp();
    });
    // Enter puts them up and puts the box away, so the next touch goes to the wall.
    input.addEventListener("keydown", (event) => {
        if (event.key !== "Enter") return;
        input.blur();
        button.click();
    });
    wrap.append(input, button);
    return {
        el: withStyles(wrap),
        show(value) {
            if (input.getRootNode().activeElement !== input) input.value = typeof value === "string" ? value : "";
        },
    };
}

// The fonts, each writing a word in itself.
export function fontPicker(item, api) {
    const grid = make("div", "picker-grid");
    grid.setAttribute("role", "group");
    grid.setAttribute("aria-label", item.label);
    const cells = new Map();
    for (const font of FONTS) {
        const button = make("button", "picker-cell");
        button.type = "button";
        const canvas = picture(76, 34);
        button.append(canvas, make("span", "", font.name));
        button.addEventListener("click", () => {
            api.set(font.id);
            api.tick();
        });
        cells.set(font.id, button);
        grid.append(button);
        loadFont(font.id).then(
            () => drawMini(canvas, letterLines(SAMPLE, font.id, 100).map(asPiece)),
            () => {},
        );
    }
    return {
        el: withStyles(grid),
        show(value) {
            for (const [id, button] of cells) button.setAttribute("aria-pressed", String(id === value));
        },
    };
}

const asPiece = (lines) => ({ colour: "pink", lines });

// The ready-made signs. Tapping one puts it up.
export function stampPicker(item, api, putUp) {
    const wrap = make("div");
    const note = make("p", "picker-note", item.label);
    const grid = make("div", "picker-grid stamps");
    for (const id of STAMP_IDS) {
        const button = make("button", "picker-cell");
        button.type = "button";
        const canvas = picture(44, 44);
        button.append(canvas, make("span", "", stampName(id)));
        button.addEventListener("click", () => {
            api.tick();
            if (api.where !== "sheet") api.closePopovers();
            putUp(id);
        });
        grid.append(button);
        drawMini(
            canvas,
            stampParts(id, 100).map((part) => ({ colour: part.colour ?? "pink", lines: part.lines })),
        );
    }
    wrap.append(note, grid);
    return { el: withStyles(wrap), show() {} };
}

// The sign itself, kept as a toolbar value so it's remembered and goes into shared links.
// It has nothing to show.
export function signKeeper() {
    const el = make("span");
    el.hidden = true;
    queueMicrotask(() => {
        if (el.parentElement?.classList.contains("row")) el.parentElement.style.display = "none";
    });
    return { el, show() {} };
}

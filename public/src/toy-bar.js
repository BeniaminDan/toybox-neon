import { createToybar, registerControl } from "../vendor/toybar/index.js";
import { HELP, SETTINGS, barItems } from "./controls.js";
import { fontPicker, menuHeading, signKeeper, stampPicker, wordsInput } from "./menu-parts.js";

// The toy's toolbar: our own controls, the items, and what each change does.
export function makeBar(toy, host) {
    registerControl("heading", menuHeading);
    registerControl("words", (item, api) => wordsInput(item, api, () => toy.putUpWords()));
    registerControl("fonts", fontPicker);
    registerControl("stamps", (item, api) => stampPicker(item, api, (id) => toy.putUpStamp(id)));
    registerControl("sign", signKeeper);

    const bar = createToybar(host, {
        name: "Neon",
        hint: "Draw on the wall to make **neon**",
        help: HELP,
        url: "https://neon.beniamindan.com/",
        backdrop: toy.canvas,
        remember: true,
        readAddress: true,
        system: ["home", "sound", "help", "fullscreen", "share"],
        soundOn: true,
        items: barItems(),
    });
    bar.on("undo", () => toy.undo());
    bar.on("clear", () => toy.clear());
    bar.on("wall", () => toy.repaint());
    bar.on("rain", () => toy.repaint());
    bar.on("width", () => toy.restyle());
    bar.on("glow", () => toy.restyle());
    bar.on("reset", () => {
        for (const [id, value] of Object.entries(SETTINGS)) bar.set(id, value);
        bar.toast("Settings are back to normal");
    });
    bar.on("sound", (on) => toy.sound.set(on));
    toy.sound.on = bar.get("sound") === true; // audio itself waits for the first tap
    document.fonts.ready.then(() => document.documentElement.classList.add("font-ready"));
    return bar;
}

const SHOWN = 7000; // ms a verse stays up

// A Bible verse that fades in over the wall for a few seconds, then goes again.
export class Verse {
    #box = document.createElement("p");
    #text = document.createElement("span");
    #where = document.createElement("cite");
    #timer = 0;

    constructor(host) {
        this.#box.className = "verse";
        this.#box.setAttribute("aria-live", "polite");
        this.#box.append(this.#text, this.#where);
        host.append(this.#box);
    }

    show([text, where]) {
        this.#text.textContent = `“${text}”`;
        this.#where.textContent = where;
        this.#box.classList.add("show");
        clearTimeout(this.#timer);
        this.#timer = setTimeout(() => this.#box.classList.remove("show"), SHOWN);
    }
}

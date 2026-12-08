const QUIET = 0.0001; // fades go down to this, never to 0, which audio ramps can't reach
const MAINS = 100; // Hz; the hum of the transformers
const MOST_SOUNDS = 10; // crackles, ticks and clicks at once
const HUM_MOST = 0.05;
const RAIN_LEVEL = 0.11;

const range = (low, high) => low + Math.random() * (high - low);

// Every sound is made here, no recordings. Nothing plays exactly the same twice: each
// crackle, buzz and tick gets its own pitch, length and loudness, and the hum and rain drift.
export class NeonSound {
    #audio = null;
    #master = null;
    #hum = null;
    #flutter = null;
    #rain = null;
    #noise = null;
    #playing = 0;
    on = false;

    set(on) {
        this.on = on;
        if (on) this.wake();
        else this.#master?.gain.setTargetAtTime(QUIET, this.#audio.currentTime, 0.15);
    }

    // Browsers only start audio after a tap, so every tap tries to wake it up.
    wake() {
        if (!this.on) return;
        try {
            if (!this.#audio) this.#build();
            this.#audio.resume();
            this.#master.gain.setTargetAtTime(0.7, this.#audio.currentTime, 0.1);
        } catch {
            this.#audio = null; // no audio here: the toy works silently
        }
    }

    #build() {
        const audio = (this.#audio = new AudioContext());
        const limiter = audio.createDynamicsCompressor();
        limiter.threshold.value = -12;
        limiter.ratio.value = 10;
        this.#master = audio.createGain();
        this.#master.gain.value = QUIET;
        this.#master.connect(limiter).connect(audio.destination);

        const length = audio.sampleRate * 2;
        this.#noise = audio.createBuffer(1, length, audio.sampleRate);
        const data = this.#noise.getChannelData(0);
        for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;

        // Hum: the mains note and two of its overtones, each slowly wandering a touch in pitch.
        this.#hum = audio.createGain();
        this.#hum.gain.value = QUIET;
        this.#flutter = audio.createGain(); // dips the hum while a tired tube stutters
        this.#hum.connect(this.#flutter).connect(this.#master);
        for (const [type, harmonic, level] of [
            ["sine", 1, 0.5],
            ["sine", 2, 0.28],
            ["triangle", 3, 0.06],
        ]) {
            const tone = audio.createOscillator();
            tone.type = type;
            tone.frequency.value = MAINS * harmonic;
            this.#wander(tone.detune, range(0.05, 0.15), 4);
            const gain = audio.createGain();
            gain.gain.value = level;
            this.#wander(gain.gain, range(0.03, 0.09), level * 0.25);
            tone.connect(gain).connect(this.#hum);
            tone.start();
        }

        // Rain: noise softened to a hiss, swelling and easing as gusts come and go.
        const rain = this.#source(0, Infinity);
        const high = this.#filter("highpass", 600);
        const low = this.#filter("lowpass", 5000);
        this.#wander(low.frequency, 0.07, 900);
        const gusts = audio.createGain();
        gusts.gain.value = 1;
        this.#wander(gusts.gain, 0.11, 0.22);
        this.#rain = audio.createGain();
        this.#rain.gain.value = QUIET;
        rain.connect(high).connect(low).connect(gusts).connect(this.#rain).connect(this.#master);
    }

    // A slow wobble on a setting: `depth` either way, about `speed` times a second.
    #wander(param, speed, depth) {
        const wobble = this.#audio.createOscillator();
        wobble.frequency.value = speed;
        const amount = this.#audio.createGain();
        amount.gain.value = depth;
        wobble.connect(amount).connect(param);
        wobble.start(this.#audio.currentTime + Math.random() * 3);
    }

    // How loud the hum is: it grows with the light on the wall, but slowly.
    hum(light) {
        if (!this.#audio) return;
        const level = Math.max(QUIET, Math.min(HUM_MOST, 0.012 * Math.sqrt(light)));
        this.#hum.gain.setTargetAtTime(level, this.#audio.currentTime, 0.04);
    }

    rain(on) {
        if (!this.#audio) return;
        this.#rain.gain.setTargetAtTime(on ? RAIN_LEVEL : QUIET, this.#audio.currentTime, 0.6);
    }

    // A tube flashing as it strikes: crackly bursts with a buzz under them, as long as the flash.
    strike(pan = 0, seconds = 0.07) {
        const length = Math.max(0.04, seconds);
        this.#soften(length, range(50, 90), range(0.05, 0.09), pan);
        this.#buzz(length, range(0.025, 0.045), pan);
    }

    // A tired tube stuttering: the hum flutters and a few soft ticks come from the tube.
    stutter(pan = 0, seconds = 0.4) {
        if (!this.#audio || !this.on) return;
        const now = this.#audio.currentTime;
        const gain = this.#flutter.gain;
        gain.cancelScheduledValues(now);
        let low = false;
        for (let at = now; at < now + seconds; at += range(0.02, 0.06)) {
            gain.setTargetAtTime(low ? range(0.35, 0.6) : 1, at, 0.008);
            low = !low;
        }
        gain.setTargetAtTime(1, now + seconds, 0.02);
        this.#soften(seconds, range(10, 18), range(0.03, 0.05), pan);
    }

    // The tiny tick of a relay in a light show.
    tick(pan = 0) {
        this.#hit(range(4400, 6000), range(3, 6), range(0.1, 0.18), range(0.006, 0.011), pan);
    }

    // The click of a switch.
    click(pan = 0) {
        this.#hit(range(1500, 2100), 3, range(0.15, 0.22), range(0.025, 0.035), pan);
    }

    #ready() {
        return this.#audio && this.on && this.#playing < MOST_SOUNDS;
    }

    #source(start, seconds) {
        const source = this.#audio.createBufferSource();
        source.buffer = this.#noise;
        source.loop = true;
        source.start(start, Math.random() * 1.5);
        if (Number.isFinite(seconds)) {
            this.#playing++;
            source.onended = () => this.#playing--;
            source.stop(start + seconds + 0.05);
        }
        return source;
    }

    #filter(type, frequency, q = 0.7) {
        const filter = this.#audio.createBiquadFilter();
        filter.type = type;
        filter.frequency.value = frequency;
        filter.Q.value = q;
        return filter;
    }

    // Soft, muffled crackles from one stream of noise, opened for a moment at uneven times:
    // cheap even when a whole word strikes at once.
    #soften(seconds, rate, level, pan) {
        if (!this.#ready()) return;
        const now = this.#audio.currentTime;
        const gate = this.#audio.createGain();
        gate.gain.value = QUIET;
        for (let at = now + Math.random() / rate; at < now + seconds; at += range(0.3, 1.7) / rate) {
            const decay = range(0.012, 0.03);
            gate.gain.setValueAtTime(QUIET, at);
            gate.gain.linearRampToValueAtTime(level * range(0.35, 1), at + 0.001);
            gate.gain.exponentialRampToValueAtTime(QUIET, at + decay);
        }
        this.#source(now, seconds)
            .connect(this.#filter("bandpass", range(900, 1800), range(0.7, 1.2)))
            .connect(gate)
            .connect(this.#panner(pan))
            .connect(this.#master);
    }

    #hit(frequency, q, level, seconds, pan) {
        if (!this.#ready()) return;
        const now = this.#audio.currentTime;
        const gain = this.#audio.createGain();
        gain.gain.setValueAtTime(level, now);
        gain.gain.exponentialRampToValueAtTime(QUIET, now + seconds);
        this.#source(now, seconds)
            .connect(this.#filter("bandpass", frequency, q))
            .connect(gain)
            .connect(this.#panner(pan))
            .connect(this.#master);
    }

    #buzz(seconds, level, pan) {
        if (!this.#ready()) return;
        const audio = this.#audio;
        const now = audio.currentTime;
        const tone = audio.createOscillator();
        tone.type = "sawtooth";
        tone.frequency.value = MAINS * (Math.random() < 0.6 ? 1 : 2) + range(-1.5, 1.5);
        const gain = audio.createGain();
        gain.gain.setValueAtTime(QUIET, now);
        gain.gain.exponentialRampToValueAtTime(level, now + 0.006);
        gain.gain.setValueAtTime(level, now + seconds * 0.7);
        gain.gain.exponentialRampToValueAtTime(QUIET, now + seconds);
        tone.connect(this.#filter("lowpass", range(700, 1100)))
            .connect(gain)
            .connect(this.#panner(pan))
            .connect(this.#master);
        tone.start(now);
        this.#playing++;
        tone.onended = () => this.#playing--;
        tone.stop(now + seconds + 0.02);
    }

    #panner(pan) {
        const panner = this.#audio.createStereoPanner();
        panner.pan.value = Math.max(-1, Math.min(1, pan * 0.7 + range(-0.05, 0.05)));
        return panner;
    }
}

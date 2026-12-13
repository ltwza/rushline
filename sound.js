// The whole mix is synthesized locally. No network or audio assets are needed.
window.createRaceAudio = function () {
    'use strict';

    let ctx, master, motors, music, noiseBuffer, engine, whine, exhaust, wind, skid, squeal;
    let enabled = true, musicEnabled = false, racing = false;
    let gear = 0, rev = 30, lastSpeed = 0, throttle = 0, beat = 0, nextBeat = 0;
    const shifts = [0, 13, 25, 38, 52, 67, 85];
    const lastPlayed = Object.create(null);
    const clamp = x => Math.max(0, Math.min(1, x));
    const hz = note => 440 * Math.pow(2, (note - 69) / 12);

    function gain(output, volume = 0) {
        const node = ctx.createGain();
        node.gain.value = volume;
        node.connect(output);
        return node;
    }

    function ease(param, value, lag = 0.035) {
        param.setTargetAtTime(value, ctx.currentTime, lag);
    }

    function noise(output, frequency, q, loop) {
        const source = ctx.createBufferSource();
        source.buffer = noiseBuffer;
        source.loop = loop;
        const filter = ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.value = frequency;
        filter.Q.value = q;
        const level = gain(output);
        source.connect(filter).connect(level);
        return { source, pitch: filter.frequency, level: level.gain };
    }

    function build() {
        const compressor = ctx.createDynamicsCompressor();
        compressor.threshold.value = -12;
        compressor.ratio.value = 5;
        compressor.knee.value = 10;
        compressor.connect(ctx.destination);
        master = gain(compressor, enabled ? 0.78 : 0);
        motors = gain(master);
        music = gain(master);

        noiseBuffer = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate);
        const data = noiseBuffer.getChannelData(0);
        for (let i = 0; i < data.length; i++) data[i] = 2 * Math.random() - 1;

        // A low firing pulse plus a quieter, slightly detuned transmission whine.
        const spectrum = new Float32Array([0, 0.62, 1, 0.34, 0.56, 0.12, 0.21, 0.14, 0.22, 0.07, 0.09]);
        engine = ctx.createOscillator();
        engine.setPeriodicWave(ctx.createPeriodicWave(new Float32Array(spectrum.length), spectrum));
        engine.frequency.value = rev;
        engine.connect(gain(motors, 0.145));
        engine.start();
        whine = ctx.createOscillator();
        whine.frequency.value = rev * 3.018;
        whine.connect(gain(motors, 0.023));
        whine.start();

        exhaust = noise(motors, 165, 0.9, true);
        wind = noise(motors, 430, 0.7, true);
        skid = noise(motors, 2200, 1.5, true);
        squeal = noise(motors, 920, 22, true);
        for (const layer of [exhaust, wind, skid, squeal]) layer.source.start();
    }

    function unlock() {
        const Context = window.AudioContext || window.webkitAudioContext;
        if (!Context) return;
        if (!ctx) {
            try { ctx = new Context(); } catch (_) { return; }
            build();
        }
        if (ctx.state !== 'running') ctx.resume().catch(() => {});
    }

    function setEnabled(on) {
        enabled = !!on;
        if (ctx) ease(master.gain, enabled ? 0.78 : 0, 0.012);
    }

    function setMusic(on) {
        musicEnabled = !!on;
        if (ctx) ease(music.gain, racing && musicEnabled ? 1 : 0);
    }

    function envelope(param, start, amplitude, duration, attack) {
        param.setValueAtTime(0, start);
        param.linearRampToValueAtTime(amplitude, start + attack);
        param.exponentialRampToValueAtTime(0.0001, start + duration);
    }

    function tone(at, from, to, duration, amplitude, type = 'sine', output = master) {
        const source = ctx.createOscillator();
        source.type = type;
        source.frequency.setValueAtTime(from, at);
        source.frequency.exponentialRampToValueAtTime(to, at + duration * 0.72);
        const level = gain(output);
        envelope(level.gain, at, amplitude, duration, 0.005);
        source.connect(level);
        source.start(at);
        source.stop(at + duration);
    }

    function rush(at, from, to, duration, amplitude, output = master, attack = 0.008) {
        const layer = noise(output, from, 0.82, false);
        layer.pitch.setValueAtTime(from, at);
        layer.pitch.exponentialRampToValueAtTime(to, at + duration);
        envelope(layer.level, at, amplitude, duration, attack);
        layer.source.start(at, Math.random());
        layer.source.stop(at + duration);
    }

    function chime(notes, spacing, duration) {
        notes.forEach((note, i) => {
            const at = ctx.currentTime + i * spacing;
            const f = hz(note);
            tone(at, f, f, duration, 0.18, 'triangle');
            tone(at, f * 2, f * 2, duration * 0.54, 0.047);
        });
    }

    function event(name) {
        if (!ctx || !enabled) return;
        const t = ctx.currentTime;
        if (t - lastPlayed[name] < (name === 'hit' ? 0.18 : 0.045)) return;
        lastPlayed[name] = t;
        switch (name) {
            case 'click': tone(t, 730, 1050, 0.083, 0.12); break;
            case 'reveal':
                rush(t, 420, 2600, 0.26, 0.13, master, 0.06);
                tone(t, 105, 49, 0.26, 0.14);
                break;
            case 'tick': tone(t, 660, 660, 0.25, 0.23, 'triangle'); break;
            case 'go':
                tone(t, 1320, 1320, 0.54, 0.23, 'triangle');
                tone(t, 660, 660, 0.61, 0.11);
                rush(t, 450, 1900, 0.56, 0.22);
                break;
            case 'boost':
                tone(t, 184, 45, 0.56, 0.28);
                tone(t, 320, 1220, 0.4, 0.067);
                rush(t, 300, 4700, 0.43, 0.5, master, 0.085);
                rush(t + 0.1, 2400, 220, 1.24, 0.36);
                break;
            case 'spark':
                rush(t, 1300, 5400, 0.32, 0.34);
                tone(t, 270, 840, 0.23, 0.1);
                break;
            case 'hit':
                rush(t, 2400, 150, 0.28, 0.55);
                tone(t, 148, 36, 0.32, 0.29, 'triangle');
                break;
            case 'pickup': chime([81, 88], 0.065, 0.27); break;
            case 'ready': chime([73, 76, 83], 0.073, 0.35); break;
            case 'lap': chime([69, 76, 81, 85], 0.089, 0.44); break;
            case 'finish':
                chime([69, 73, 76, 81, 78, 83, 85, 88], 0.117, 0.66);
                chime([52, 57, 61, 64, 69], 0.205, 0.84);
                break;
        }
    }

    // Eight bars in F-sharp minor. Schedule to the audio clock, even at low frame rates.
    const roots = [42, 38, 45, 40, 42, 38, 45, 40];
    const melody = [
        73, 0, 76, 78, 0, 73, 69, 0,  69, 0, 73, 0, 74, 0, 73, 69,
        76, 0, 0, 73, 0, 69, 71, 73,  71, 0, 68, 0, 0, 71, 73, 76,
        78, 0, 81, 0, 80, 78, 76, 0,  74, 0, 69, 73, 0, 74, 78, 0,
        76, 0, 73, 0, 0, 69, 71, 73,  71, 0, 0, 76, 0, 71, 68, 0
    ];
    function scheduleMusic(now) {
        if (nextBeat < now) nextBeat = now;
        while (nextBeat < now + 0.18) {
            const t = nextBeat, i = beat % 8;
            const root = roots[beat >> 3];
            if (i % 2 === 0) tone(t, 144, 42, 0.23, 0.145, 'sine', music);
            if (i % 4 === 2) rush(t, 2600, 780, 0.19, 0.17, music);
            if (i % 2 === 1) rush(t, 8500, 6500, 0.081, 0.077, music);
            if (i === 0 || i === 3 || i === 4 || i === 6) {
                const bass = hz(root + (i === 3 ? 12 : i === 6 ? 7 : 0));
                tone(t, bass, bass, 0.41, 0.123, 'triangle', music);
            }
            if (melody[beat]) {
                const f = hz(melody[beat]);
                tone(t, f, f, 0.56, 0.092, 'triangle', music);
                tone(t + 0.31, f / 2, f / 2, 0.41, 0.032, 'sine', music);
            }
            nextBeat += 30 / 144;
            beat = (beat + 1) % melody.length;
        }
    }

    function update(dt, speedMps, driftAbs, boost, active) {
        if (!ctx) return;
        if (racing !== !!active) {
            racing = !!active;
            ease(motors.gain, racing ? 1 : 0, 0.022);
            ease(music.gain, racing && musicEnabled ? 1 : 0);
            if (!racing) {
                gear = beat = nextBeat = lastSpeed = throttle = 0;
                rev = 30;
            }
        }
        if (!racing || !enabled) return;
        const t = ctx.currentTime;
        if (musicEnabled) scheduleMusic(t);
        const speed = Math.abs(speedMps);
        const pace = clamp(speed / 75);
        const slip = clamp(driftAbs) * clamp(speed / 10);
        const step = Math.min(0.1, Math.max(0.001, dt));
        // Hysteresis avoids gear chatter near a shift point.
        while (gear < shifts.length - 2 && speed > shifts[gear + 1]) gear++;
        while (gear > 0 && speed < shifts[gear] - 3) gear--;
        const ratio = clamp((speed - shifts[gear]) / (shifts[gear + 1] - shifts[gear]));
        const load = clamp((speed - lastSpeed) / (step * 14));
        lastSpeed = speed;
        throttle += (load - throttle) * (1 - Math.exp(-step * 7));
        const idle = gear ? 53 : 30;
        const target = idle + (78 - idle) * ratio + 7 * throttle + 4 * slip + 8 * boost;
        rev += (target - rev) * (1 - Math.exp(-step * 14));
        ease(engine.frequency, rev + Math.sin(19 * t) * 0.35);
        ease(whine.frequency, rev * 3.018);
        ease(exhaust.pitch, rev * 5.1);
        ease(exhaust.level, 0.12 + 0.17 * throttle + 0.09 * pace);
        ease(wind.pitch, 430 + 655 * pace + 720 * boost);
        ease(wind.level, 0.19 * pace * pace + 0.14 * boost);
        ease(skid.level, slip * 0.21);
        ease(squeal.pitch, 780 + 370 * pace + 64 * Math.sin(t * 20));
        ease(squeal.level, slip * 0.46);
    }

    return { unlock, setEnabled, setMusic, event, update };
};

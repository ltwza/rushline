// Three original loops. Pitches are MIDI notes, with 0 for an eighth-note rest.
(function () {
  'use strict';
  const hz = note => 440 * Math.pow(2, (note - 69) / 12);
  const tracks = [
    {
      id:'rushline', title:'逐风出发', artist:'RUSHLINE · 电子竞速', bpm:144,
      // The original eight-bar race theme in F-sharp minor.
      bass:[42,38,45,40,42,38,45,40],
      lead:[
        73,0,76,78,0,73,69,0,  69,0,73,0,74,0,73,69,
        76,0,0,73,0,69,71,73,  71,0,68,0,0,71,73,76,
        78,0,81,0,80,78,76,0,  74,0,69,73,0,74,78,0,
        76,0,73,0,0,69,71,73,  71,0,0,76,0,71,68,0
      ]
    },
    {
      id:'daybreak', title:'橘子海岸', artist:'RUSHLINE · 热带律动', bpm:122,
      bass:[38,37,35,43,40,45,42,43,38,37,35,43,40,45,43,45],
      chords:{
        38:[54,57,61,64], 37:[52,57,59,64], 35:[54,57,62,66],
        43:[55,59,62,66], 40:[55,59,62,64], 45:[55,57,61,64], 42:[54,57,61,64]
      },
      lead:[
        66,0,69,0,0,76,74,0,   0,73,71,69,0,0,64,0,
        66,0,0,69,71,0,74,0,   0,0,71,69,67,0,66,0,
        64,0,67,0,71,0,0,74,   73,0,0,69,0,67,66,64,
        61,0,66,0,69,0,0,0,    71,0,67,0,0,69,71,73,
        74,0,0,78,76,0,74,0,   0,73,71,69,0,0,76,0,
        78,0,0,76,74,0,71,0,   0,69,71,0,0,74,78,0,
        76,0,74,0,71,0,0,0,    69,0,73,0,0,74,76,0,
        71,0,0,69,67,0,66,0,   64,0,0,61,0,0,64,0
      ]
    },
    {
      id:'afterglow', title:'夜幕超频', artist:'RUSHLINE · 鼓打贝斯', bpm:168,
      bass:[40,40,36,38,40,43,36,38,40,40,36,38,45,43,36,38],
      chords:{40:[52,55,59], 36:[48,52,55], 38:[50,54,57], 43:[55,59,62], 45:[57,60,64]},
      lead:[
        71,0,0,0,0,67,69,0,   71,0,0,74,0,0,71,0,
        67,0,0,0,0,64,67,0,   66,0,0,0,0,0,69,0,
        71,0,0,0,0,67,69,0,   74,0,0,71,0,0,79,0,
        76,0,0,0,0,74,72,0,   69,0,0,0,0,0,66,0,
        76,0,76,0,0,74,71,0,  0,67,0,69,0,71,0,74,
        72,0,0,71,0,67,0,64,  66,0,0,0,0,69,71,74,
        76,0,0,0,0,72,71,0,   74,0,0,0,0,71,67,0,
        72,0,0,76,0,0,79,0,   78,0,74,0,69,0,66,0
      ]
    }
  ];

  function player(track, ctx, output, noiseBuffer) {
    const step = 30 / track.bpm;
    const voices = new Map();
    let next, index = 0, stopped = false;
    function wave(harmonics) {
      return ctx.createPeriodicWave(new Float32Array(harmonics.length), new Float32Array(harmonics));
    }
    const keys = wave([0,1,.35,.13,.09,.03]);
    const reed = wave([0,1,.25,.43,.13,.1,.05,.06]);

    function play(source, input, time, duration, volume, attack, offset) {
      const envelope = ctx.createGain();
      const end = time + duration;
      envelope.gain.setValueAtTime(0, time);
      envelope.gain.linearRampToValueAtTime(volume, time + attack);
      envelope.gain.exponentialRampToValueAtTime(.0001, end);
      input.connect(envelope).connect(output);
      source.onended = () => {
        voices.delete(source);
        envelope.disconnect();
      };
      voices.set(source, end);
      if (offset === undefined) source.start(time);
      else source.start(time, offset);
      source.stop(end);
    }
    function tone(time, pitch, duration, volume, shape='sine', attack=.006, bend) {
      const source = ctx.createOscillator();
      if (typeof shape === 'string') source.type = shape;
      else source.setPeriodicWave(shape);
      source.frequency.setValueAtTime(pitch, time);
      if (bend) source.frequency.exponentialRampToValueAtTime(bend, time + duration * .55);
      play(source, source, time, duration, volume, attack);
    }
    function drum(time, pitch, duration, volume) {
      const source = ctx.createBufferSource();
      source.buffer = noiseBuffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.Q.value = .82;
      filter.frequency.setValueAtTime(pitch, time);
      filter.frequency.exponentialRampToValueAtTime(pitch * .52, time + duration);
      source.connect(filter);
      play(source, filter, time, duration, volume, .002, (index * .31) % 2.6);
    }
    function hit(time) {
      const bar = index >> 3, i = index % 8;
      const root = track.bass[bar], note = track.lead[index];
      const chord = track.chords?.[root];
      const offbeat = i % 2 === 1;
      const fast = track.id === 'afterglow';
      const coast = track.id === 'daybreak';
      // Breakbeat, swung keys and a straight four-on-the-floor each get
      // their own groove. Keep bass and kick on the original grid.
      const t = time + (coast && offbeat ? .026 : 0);
      if (fast ? i === 0 || i === 5 || (bar % 4 === 3 && i === 3) : !offbeat)
        tone(time, 146, .25, .16, 'sine', .003, 44);
      if (i % 4 === 2) {
        drum(time, coast ? 4200 : 2600, fast ? .23 : .17, coast ? .1 : .17);
        if (fast) tone(time, 238, .18, .075, 'sine', .003, 155);
      }
      if (offbeat || fast) drum(t, 8400, offbeat ? .088 : .04, offbeat ? .07 : .032);
      if (i === 7 && bar % 4 === 3) drum(t + step * .5, 5500, .13, .089);

      if (coast) {
        if ([0,3,6].includes(i)) tone(time, hz(root + (i === 6 ? 7 : 0)), .69, .116, 'triangle');
        if (i === 1 || i === 5) chord.forEach(n => tone(t, hz(n), .58, .029, keys, .018));
        if (note) {
          tone(t, hz(note), .83, .107, keys, .009);
          tone(t, 3 * hz(note), .146, .021);
          tone(t + step * 1.5, hz(note), .44, .021);
        }
      } else if (fast) {
        if ([0,1,3,5,7].includes(i)) {
          const f = hz(root + (i === 7 ? 12 : 0));
          tone(t, f, .47, .103);
          tone(t, f * 2.002, .36, .057, reed);
        }
        if (bar >= 8 || offbeat) tone(t, hz(chord[[0,1,2,1][i % 4]] + 12), .31, .037, keys);
        if (note) {
          tone(t, hz(note), .87, .089, reed, .018);
          tone(t, hz(note) * .499, 1.03, .051, 'triangle', .038);
        }
      } else {
        if ([0,3,4,6].includes(i))
          tone(t, hz(root + (i === 3 ? 12 : i === 6 ? 7 : 0)), .41, .123, 'triangle');
        if (note) {
          tone(t, hz(note), .56, .092, 'triangle');
          tone(t + .31, hz(note) / 2, .41, .032);
        }
      }
    }
    function schedule(now, until) {
      if (next === undefined) next = now;
      // Skip missed notes after a stalled frame without shifting the tempo.
      if (next < now - .02) {
        const skipped = Math.ceil((now - next) / step);
        index = (index + skipped) % track.lead.length;
        next += skipped * step;
      }
      while (next < until) {
        hit(next);
        index = (index + 1) % track.lead.length;
        next += step;
      }
    }
    return {
      update(now=ctx.currentTime) {
        if (!stopped) schedule(now, now + .22);
      },
      stop(at=ctx.currentTime) {
        if (stopped) return;
        stopped = true;
        if (next !== undefined && at > ctx.currentTime) schedule(ctx.currentTime, at);
        voices.forEach((end, source) => { if (end > at) source.stop(at); });
      }
    };
  }

  window.RaceScores = tracks.map(track => ({
    id:track.id, title:track.title, artist:track.artist,
    create:(ctx, output, noiseBuffer) => player(track, ctx, output, noiseBuffer)
  }));
})();

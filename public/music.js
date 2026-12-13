// "Town Square": the home page's soundtrack, played live by WebAudio, so there is no file to download. A cosy
// oom-pah town tune at 96 beats a minute in C major: a soft marimba melody, plucked bass on the beats, light offbeat
// chords, a brushed shaker and a glockenspiel sparkle at the end of phrases. 16 bars, then it loops; every other pass
// the glockenspiel doubles the tune and the shaker changes, so it doesn't feel stuck. It plays through the shared sound
// kit's mixer (window.NTJuice.mixer), so the Sound button mutes it with everything else.
// Exports start() and stop(); both are safe to call any number of times.
const BPM = 96, STEP = 60 / BPM / 2, BARS = 16, STEPS = BARS * 8, LOOK = .35;
// Note names to frequencies (A4 = 440).
const N = {}; ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"].forEach((n, i) => { for (let o = 1; o < 7; o++) N[n + o] = 440 * Math.pow(2, (i - 9) / 12 + (o - 4)); });
// One chord per bar: root for the bass, then the triad for the offbeat chords.
const CHORDS = ["C", "Am", "F", "G", "C", "Am", "Dm", "G", "F", "G", "Em", "Am", "F", "G", "C", "C"].map(c => ({
  C: ["C2", "C4", "E4", "G4"], Am: ["A1", "A3", "C4", "E4"], F: ["F1", "F3", "A3", "C4"], G: ["G1", "G3", "B3", "D4"], Dm: ["D2", "D4", "F4", "A4"], Em: ["E2", "E4", "G4", "B4"]
})[c]);
// The tune, one bar a line, eight steps (eighth notes) a bar: a note name holds until the next one, "-" holds, "." rests.
const TUNE = [
  "E5 - G5 - C6 - B5 A5", "C5 - E5 - A5 - G5 .", "F5 - A5 - C6 - A5 G5", "D5 - G5 - B5 - . .",
  "E5 - G5 - C6 - D6 C6", "A5 - G5 - E5 - C5 .", "D5 E5 F5 - A5 - F5 D5", "G5 - - - . . . .",
  "A5 - C6 - A5 - F5 -", "B5 - D6 - B5 - G5 -", "G5 - E5 - B5 - G5 E5", "A5 - E5 - C5 - . .",
  "C6 - A5 - F5 - A5 C6", "D6 - B5 - G5 - B5 D6", "E6 - D6 C6 G5 - E5 D5", "C5 - - - . . . ."
].map(bar => bar.split(" "));

let ac = null, out = null, bus = null, noise = null, timer = 0, step = 0, at = 0, pass = 0, playing = false;
// A marimba-like note: a sine and a quieter fourth partial with a fast decay, softened by a low-pass filter.
function marimba(f, t, len, vol) { const o = ac.createOscillator(), o2 = ac.createOscillator(), g = ac.createGain(), g2 = ac.createGain(), lp = ac.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 3200; o.frequency.value = f; o2.frequency.value = f * 4; g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .006); g.gain.exponentialRampToValueAtTime(.0001, t + Math.min(.9, len + .35)); g2.gain.setValueAtTime(vol * .18, t); g2.gain.exponentialRampToValueAtTime(.0001, t + .09); o.connect(g); o2.connect(g2); g.connect(lp); g2.connect(lp); lp.connect(bus); o.start(t); o2.start(t); o.stop(t + 1); o2.stop(t + .12); }
// A round plucked bass: a triangle with a short thump.
function bass(f, t, vol = .5) { const o = ac.createOscillator(), g = ac.createGain(); o.type = "triangle"; o.frequency.setValueAtTime(f * 1.02, t); o.frequency.exponentialRampToValueAtTime(f, t + .04); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .01); g.gain.exponentialRampToValueAtTime(.0001, t + .42); o.connect(g); g.connect(bus); o.start(t); o.stop(t + .45); }
// The offbeat "pah": a short, soft triangle chord.
function chord(notes, t, vol = .09) { for (const n of notes) { const o = ac.createOscillator(), g = ac.createGain(); o.type = "triangle"; o.frequency.value = N[n]; g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .012); g.gain.exponentialRampToValueAtTime(.0001, t + .2); o.connect(g); g.connect(bus); o.start(t); o.stop(t + .22); } }
// A brushed shaker: a burst of high-passed noise.
function shaker(t, vol) { if (!noise) { const b = ac.createBuffer(1, ac.sampleRate * .2, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; noise = b; } const s = ac.createBufferSource(), hp = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise; hp.type = "highpass"; hp.frequency.value = 6500; g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .004); g.gain.exponentialRampToValueAtTime(.0001, t + .06); s.connect(hp); hp.connect(g); g.connect(bus); s.start(t); s.stop(t + .08); }
// A glockenspiel ping: two bright sines.
function glock(f, t, vol = .08) { marimba(f * 2, t, .6, vol); }

// How many steps a tune note at (bar, i) lasts: itself plus the "-" holds after it.
function holds(bar, i) { let n = 1; while (TUNE[bar][i + n] === "-") n++; return n; }
// Queues everything that sounds in one eighth-note step.
function play(s, t) {
  const bar = Math.floor(s / 8) % BARS, i = s % 8, c = CHORDS[bar], note = TUNE[bar][i];
  if (i === 0 || i === 4) bass(N[c[0]] * (i === 4 ? 1.5 : 1), t);
  if (i === 2 || i === 6) chord(c.slice(1), t);
  shaker(t, i % 2 ? .05 : pass % 2 ? .028 : .018);
  if (note && note !== "-" && note !== ".") { const len = holds(bar, i) * STEP; marimba(N[note], t, len, .2); if (pass % 2) glock(N[note], t + .01, .045); }
  if ((bar === 7 || bar === 15) && i === 4) [0, 2, 4].forEach((k, j) => glock(N[["C6", "E6", "G6"][j]], t + k * STEP * .5, .06));
}
// The look-ahead scheduler: every 100 ms, queue the steps that fall in the next LOOK seconds.
function tick() { while (at < ac.currentTime + LOOK) { play(step, at); at += STEP; step++; if (step % STEPS === 0) pass++; } }

// Starts the tune (fading in over two seconds), or resumes it after stop(). Needs the shared sound kit.
export function start() {
  const mix = window.NTJuice?.mixer?.(); if (!mix || playing) return; ac = mix.ctx; out = mix.out; playing = true;
  bus = ac.createGain(); bus.gain.setValueAtTime(.0001, ac.currentTime); bus.gain.exponentialRampToValueAtTime(.55, ac.currentTime + 2); bus.connect(out);
  at = ac.currentTime + .1; tick(); timer = setInterval(tick, 100);
}
// Fades the tune out over about half a second and stops queuing notes. `fast` cuts it in 0.15 s (leaving the page).
export function stop(fast) {
  if (!playing) return; playing = false; clearInterval(timer); const b = bus, end = ac.currentTime + (fast ? .15 : .6);
  try { b.gain.cancelScheduledValues(ac.currentTime); b.gain.setValueAtTime(Math.max(.0001, b.gain.value), ac.currentTime); b.gain.exponentialRampToValueAtTime(.0001, end); } catch {}
  setTimeout(() => { try { b.disconnect(); } catch {} }, (end - ac.currentTime) * 1000 + 300);
}
export const playingNow = () => playing;

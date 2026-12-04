// Pawprint Pursuit background music, synthesised in the browser (no audio files).
// A four-bar loop per chapter. The calm layer (soft chords and a plucked arpeggio) plays
// whenever a maze is running; the chase layer (bass and drums) fades in while cats chase
// and out again when they scatter. Night swaps to a hushed minor loop with a ticking clock.

const CHAPTER_KEYS = {
  backyard: { root: 60, minor: false, bpm: 108 },
  kitchen: { root: 62, minor: false, bpm: 112 },
  park: { root: 65, minor: false, bpm: 112 },
  rooftops: { root: 67, minor: false, bpm: 118 },
  night: { root: 57, minor: true, bpm: 96 },
  endless: { root: 64, minor: false, bpm: 122 },
};
// Chord tones (semitones above the root) for each bar: I–vi–IV–V, or i–VI–III–VII at night.
const MAJOR = [[0, 4, 7], [9, 12, 16], [5, 9, 12], [7, 11, 14]];
const MINOR = [[0, 3, 7], [-4, 0, 3], [3, 7, 10], [-2, 2, 5]];
const ARP = [0, 1, 2, 1, 0, 2, 1, 2];
const STEPS = 8; // eighth notes per bar
const LOOKAHEAD = 0.15;

const hz = midi => 440 * 2 ** ((midi - 69) / 12);

// getState() => { play, chapter, chase } is polled every tick, so the game only reports
// what is happening and never has to start or stop the music itself.
export function createMusic(getContext, getState) {
  let ctx = null, master, calm, chase, noise;
  let playing = false, chapter = "", step = 0, nextAt = 0, timer = 0;

  function setup() {
    ctx = getContext();
    if (!ctx) return false;
    master = ctx.createGain(); master.gain.value = 0; master.connect(ctx.destination);
    calm = ctx.createGain(); calm.gain.value = 1; calm.connect(master);
    chase = ctx.createGain(); chase.gain.value = 0; chase.connect(master);
    noise = ctx.createBuffer(1, ctx.sampleRate * 0.5, ctx.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    return true;
  }

  function voice(dest, type, freq, at, length, peak, { attack = 0.01, filter = 0 } = {}) {
    const osc = ctx.createOscillator(), gain = ctx.createGain();
    gain.gain.value = 0; // silent until its envelope starts, or the first sample can click
    osc.type = type; osc.frequency.setValueAtTime(freq, at);
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.exponentialRampToValueAtTime(peak, at + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
    let out = gain;
    if (filter) { const lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = filter; gain.connect(lp); out = lp; }
    osc.connect(gain); out.connect(dest);
    osc.start(at); osc.stop(at + length + 0.02);
  }
  function hit(dest, at, length, peak, type, freq) {
    const src = ctx.createBufferSource(), f = ctx.createBiquadFilter(), gain = ctx.createGain();
    gain.gain.value = 0; // silent until its envelope starts, or the first sample can click
    src.buffer = noise; f.type = type; f.frequency.value = freq;
    gain.gain.setValueAtTime(peak, at); gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
    src.connect(f); f.connect(gain); gain.connect(dest);
    src.start(at); src.stop(at + length + 0.02);
  }
  function kick(at) {
    const osc = ctx.createOscillator(), gain = ctx.createGain();
    gain.gain.value = 0; // silent until its envelope starts, or the first sample can click
    osc.frequency.setValueAtTime(130, at); osc.frequency.exponentialRampToValueAtTime(45, at + 0.12);
    gain.gain.setValueAtTime(0.11, at); gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.18);
    osc.connect(gain); gain.connect(chase); osc.start(at); osc.stop(at + 0.2);
  }

  function schedule(at, n, withChase) {
    const key = CHAPTER_KEYS[chapter] || CHAPTER_KEYS.backyard;
    const beat = 60 / key.bpm / 2, bar = Math.floor(n / STEPS) % 4, s = n % STEPS;
    const chord = (key.minor ? MINOR : MAJOR)[bar], root = key.root;
    if (s === 0) for (const t of chord) voice(calm, "sine", hz(root + t - 12), at, beat * STEPS * 0.98, key.minor ? 0.012 : 0.016, { attack: 0.25 });
    if (!key.minor || s % 3 === 0) voice(calm, "triangle", hz(root + chord[ARP[s]] + 12), at, beat * 0.9, key.minor ? 0.014 : 0.022);
    if (key.minor && s % 4 === 0) hit(calm, at, 0.04, 0.02, "highpass", 6000);
    if (!withChase) return;
    // Chase layer.
    voice(chase, "square", hz(root + chord[0] - 24 + (s === 7 ? 7 : 0)), at, beat * 0.8, 0.035, { filter: 520 });
    if (s === 0 || s === 4 || (s === 6 && bar === 3)) kick(at);
    if (s === 2 || s === 6) hit(chase, at, 0.12, 0.05, "bandpass", 1800);
    if (s % 2 === 1) hit(chase, at, 0.035, 0.03, "highpass", 7000);
  }

  function tick() {
    const state = getState();
    if (!state.play) {
      if (playing) { playing = false; master.gain.setTargetAtTime(0, ctx.currentTime, 0.12); }
      return;
    }
    if (!ctx && !setup()) return;
    if (ctx.state === "suspended") ctx.resume();
    const now = ctx.currentTime;
    if (!playing || state.chapter !== chapter) {
      playing = true;
      if (state.chapter !== chapter) { chapter = state.chapter; step = 0; }
      nextAt = now + 0.06;
      master.gain.cancelScheduledValues(now);
      master.gain.setTargetAtTime(0.45, now, 0.3); // background level: tune notes land well below the sound effects
    }
    chase.gain.setTargetAtTime(state.chase ? 1 : 0, now, state.chase ? 0.25 : 0.6);
    if (nextAt < now) nextAt = now + 0.02; // after a stall, skip ahead rather than pile up notes
    const key = CHAPTER_KEYS[chapter] || CHAPTER_KEYS.backyard, beat = 60 / key.bpm / 2;
    const withChase = state.chase || chase.gain.value > 0.002; // no chase notes while that layer is silent
    while (nextAt < now + LOOKAHEAD) { schedule(nextAt, step++, withChase); nextAt += beat; }
  }

  return {
    start() { if (!timer) timer = setInterval(tick, 40); },
    // For tests: the layer gains as they are now.
    levels: () => ctx ? { master: master.gain.value, chase: chase.gain.value, playing, chapter } : null,
  };
}

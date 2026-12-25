// Each game's own music: a short, soft loop played live by WebAudio through the shared sound kit's mixer
// (window.NTJuice.mixer), so there is no file to download. public/portfolio-shell.js loads this after the first tap when
// Music is on, for the games that had no music of their own. (Paws and Starlight have theirs; the home page has music.js.)
// A song is eight bars of eighth notes: a note name sounds until the next one, "-" holds it, "." rests. Every third time
// round the tune steps back and only the chords play, so the loop doesn't nag.
const N = {}; ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"].forEach((n, i) => { for (let o = 1; o < 8; o++) N[n + o] = 440 * Math.pow(2, (i - 9) / 12 + (o - 4)); });
// Chords as bass note, then three notes for the pad and the plucked pattern.
const CHORD = {C: "C2 C4 E4 G4", D: "D2 D4 F#4 A4", Dm: "D2 D4 F4 A4", E7: "E2 D4 E4 G#4", Em: "E2 E4 G4 B4", F: "F2 F3 A3 C4", G: "G2 G3 B3 D4", Am: "A2 A3 C4 E4", A: "A2 A3 C#4 E4", "A#": "A#2 A#3 D4 F4", Bm: "B2 B3 D4 F#4", Gm: "G2 G3 A#3 D4", "F#m": "F#2 F#3 A3 C#4"};
// voice: how the tune is played (VOICE below); pick: which chord note each step plucks (0 none); tick: a quiet clockwork tick.
export const SONGS = {
  // A rolling boat song for the Great Flow Expedition, in 6/8.
  flow: {bpm: 152, per: 6, voice: "reed", chords: "G Em C D G Em C G", pick: [1, 0, 2, 3, 0, 2], tune: ["D5 - B4 G4 - B4", "E5 - - D5 - B4", "C5 - E5 G5 - E5", "D5 - - - . .", "G5 - F#5 E5 - D5", "B4 - D5 E5 - -", "C5 - B4 A4 - C5", "G4 - - - . ."]},
  // A garden waltz on a music box for Match Garden.
  match: {bpm: 168, per: 6, voice: "box", chords: "F Dm A# C F Dm Gm C", pick: [0, 0, 2, 0, 3, 0], tune: ["A5 - C6 - A5 -", "F5 - - - G5 A5", "A#5 - A5 - G5 -", "E5 - - - . .", "C6 - A5 - F5 -", "D5 - F5 - A5 -", "G5 - A#5 - A5 -", "G5 - - - . ."]},
  // An easy walk down the trail for Critter Rescue.
  rescue: {bpm: 176, per: 8, voice: "thumb", chords: "D G D A Bm G A D", pick: [1, 0, 3, 0, 2, 0, 3, 0], tune: ["F#4 - A4 - B4 A4 F#4 -", "G4 - B4 - D5 - B4 -", "A4 - F#4 - D4 - E4 F#4", "E4 - - - . . . .", "B4 - D5 - F#5 - D5 -", "E5 - D5 - B4 - G4 -", "A4 - B4 - C#5 - E5 -", "D5 - - - . . . ."]},
  // A slow lullaby on a harp for Twinkle Tangle.
  tangle: {bpm: 132, per: 8, voice: "harp", chords: "Am F C G Am F Dm E7", pick: [1, 2, 3, 2, 1, 2, 3, 2], tune: ["E5 - - - C5 - D5 -", "C5 - - - A4 - - -", "G4 - C5 - E5 - G5 -", "D5 - - - - - . .", "E5 - A5 - G5 - E5 -", "F5 - - - E5 - C5 -", "D5 - F5 - E5 - D5 -", "B4 - - - - - . ."]},
  // An evening stroll for Network Tycoon 2, a cousin of the home page's town tune.
  tycoon2: {bpm: 160, per: 8, voice: "wood", chords: "C Am Dm G Em Am F G", pick: [0, 0, 2, 3, 0, 0, 3, 2], tune: ["G4 - C5 - E5 - D5 C5", "A4 - C5 - E5 - - -", "F5 - E5 - D5 - A4 -", "B4 - D5 - - - . .", "G5 - E5 - B4 - D5 -", "C5 - E5 - A4 - - -", "A4 - C5 - F5 - E5 -", "D5 - B4 - G4 - . ."]},
  // Clockwork and plucked strings for Tinker Factory.
  tinker2: {bpm: 192, per: 8, voice: "pluck", tick: 1, chords: "D Bm G A D F#m G A", pick: [1, 0, 2, 0, 3, 0, 2, 0], tune: ["D5 . F#5 . A5 . F#5 .", "B4 . D5 . F#5 - D5 .", "G5 . F#5 E5 D5 . B4 .", "C#5 . E5 . A4 - . .", "A5 . F#5 . D5 . E5 F#5", "A4 . C#5 . F#5 - E5 .", "D5 . B4 . G4 . B4 D5", "E5 . C#5 . A4 - . ."]}
};
// The instruments: [wave, attack in seconds, how long a note rings on, overtone (times the pitch), overtone loudness, volume].
const VOICE = {reed: ["triangle", .05, .25, 2, .1, .13], box: ["sine", .004, 1.3, 4, .16, .15], thumb: ["sine", .004, .6, 3, .2, .2], harp: ["triangle", .006, 1.5, 2, .12, .15], wood: ["sine", .005, .5, 4, .14, .2], pluck: ["triangle", .004, .28, 3, .1, .19]};
let ac = null, bus = null, timer = 0, at = 0, step = 0, song = null;
// One note: a soft-edged oscillator with an optional overtone, gone after `len` seconds.
function tone(wave, f, t, len, vol, attack) { const o = ac.createOscillator(), g = ac.createGain(); o.type = wave; o.frequency.value = f; g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(.0001, t + Math.max(attack + .05, len)); o.connect(g); g.connect(bus); o.start(t); o.stop(t + Math.max(attack + .05, len) + .05); }
// Queues everything that sounds in one step.
function play(n, t, dt) {
  const {per, tune, chords, pick, voice, tick} = song, bar = Math.floor(n / per) % 8, i = n % per, round = Math.floor(n / per / 8), [low, ...notes] = CHORD[chords[bar]].split(" "), [wave, attack, ring, over, soft, vol] = VOICE[voice];
  if (!i) { tone("triangle", N[low], t, dt * per * .8, .17, .02); for (const k of notes) tone("sine", N[k], t, dt * per * 1.15, .035, dt * 1.5); }
  if (pick[i]) tone("triangle", N[notes[pick[i] - 1]], t, .5, .045, .006); if (tick && i % 2) tone("square", i % 4 === 1 ? 2100 : 1600, t, .03, .006, .002);
  const note = tune[bar][i]; if (round % 3 === 2 || !N[note]) return; let hold = 1; while (tune[bar][i + hold] === "-") hold++;
  tone(wave, N[note], t, hold * dt * .9 + ring, vol, attack); tone("sine", N[note] * over, t, .22, vol * soft, attack);
}
// Every 100 ms, queues the steps that fall in the next third of a second.
const ahead = () => { const dt = 60 / song.bpm; while (at < ac.currentTime + .35) { play(step++, at, dt); at += dt; } };
// Starts a game's song, fading in over two seconds; it goes on from the bar it stopped in.
export function start(name) { const m = window.NTJuice?.mixer?.(), s = SONGS[name]; if (!m || !s || bus) return; ac = m.ctx; song = {...s, tune: s.tune.map(b => b.split(" ")), chords: s.chords.split(" ")}; step -= step % s.per; bus = ac.createGain(); bus.gain.setValueAtTime(.0001, ac.currentTime); bus.gain.exponentialRampToValueAtTime(.5, ac.currentTime + 2); bus.connect(m.out); at = ac.currentTime + .1; ahead(); timer = setInterval(ahead, 100); }
// Fades it out in half a second; `fast` cuts it at once (leaving the page, or the phone's screen going off).
export function stop(fast) { if (!bus) return; clearInterval(timer); const b = bus, t = ac.currentTime, end = fast ? .1 : .5; bus = null; try { b.gain.cancelScheduledValues(t); b.gain.setValueAtTime(Math.max(.0001, b.gain.value), t); b.gain.exponentialRampToValueAtTime(.0001, t + end); } catch {} setTimeout(() => b.disconnect(), end * 1000 + 100); }
export const playing = () => !!bus;

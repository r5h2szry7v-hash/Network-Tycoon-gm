// Hand-made Starlight puzzles: the ten pictures from the first Star Puzzles (Dec 11), fixed so no two lines cross and
// every star has room, and the chapter finales (Mack and Pooch constellations from the old Sky Atlas). Boards are 360 x
// 360. nodes: [x, y]; edges: [a, b] (plain), [a, b, "b"] (bright, drawn twice), [a, b, "c"] (comet, a to b only);
// warps: [[a, b]] (a wormhole pair); art: soft layers shown behind the solved picture until its painting arrives;
// planar: true adds a star wherever two lines cross (for star shapes). tools/starlight/build-levels.mjs reads this file.
export const PICTURES = [
  {id: "tent", title: "The Little Tent", nodes: [[80, 280], [280, 280], [180, 90], [180, 280]], edges: [[0, 3], [3, 1], [1, 2], [2, 0], [2, 3]],
    art: [{d: "M80 280 L180 90 L280 280 Z", fill: "#f2b880"}, {d: "M180 120 L150 280 L210 280 Z", fill: "#6b3f2a"}],
    tip: "Two stars have 3 lines. Start on one of them!"},
  {id: "kite", title: "The Kite", nodes: [[180, 50], [275, 150], [180, 250], [85, 150], [230, 325]], edges: [[0, 1], [1, 2], [2, 3], [3, 0], [0, 2], [2, 4]],
    art: [{d: "M180 50 L275 150 L180 250 L85 150 Z", fill: "#ff9fb4"}, {d: "M180 250 C200 280 190 300 230 325", stroke: "#ffd37a", width: 6}]},
  {id: "bow", title: "The Bow", nodes: [[180, 180], [70, 100], [70, 260], [290, 100], [290, 260]], edges: [[0, 1], [1, 2], [2, 0], [0, 3], [3, 4], [4, 0]],
    art: [{d: "M180 180 L70 100 L70 260 Z M180 180 L290 100 L290 260 Z", fill: "#ff8fb8"}, {d: "M180 180 m-18 0 a18 18 0 1 0 36 0 a18 18 0 1 0 -36 0", fill: "#ffd1e3"}],
    tip: "Every star here has an even number of lines, so start anywhere!"},
  {id: "house", title: "Home Sweet Home", nodes: [[90, 300], [270, 300], [270, 160], [90, 160], [180, 70], [180, 230]], edges: [[0, 1], [1, 2], [2, 3], [3, 0], [0, 5], [5, 2], [1, 5], [5, 3], [3, 4], [4, 2]],
    art: [{d: "M90 160 L270 160 L270 300 L90 300 Z", fill: "#f5d29a"}, {d: "M90 160 L180 70 L270 160 Z", fill: "#d9654b"}, {d: "M160 245 L200 245 L200 300 L160 300 Z", fill: "#7a4a2a"}],
    tip: "The two bottom corners have 3 lines. Start on one and you'll finish on the other."},
  {id: "fish", title: "The Little Fish", nodes: [[70, 180], [170, 110], [170, 250], [250, 180], [310, 110], [310, 250]], edges: [[0, 1], [1, 3], [3, 2], [2, 0], [1, 2], [3, 4], [4, 5], [5, 3]],
    art: [{d: "M70 180 C110 110 210 110 250 180 C210 250 110 250 70 180 Z", fill: "#7fd3ff"}, {d: "M250 180 L310 110 L310 250 Z", fill: "#ffc46b"}, {d: "M112 172 m-8 0 a8 8 0 1 0 16 0 a8 8 0 1 0 -16 0", fill: "#16324d"}]},
  {id: "sailboat", title: "The Sailboat", nodes: [[180, 60], [250, 200], [180, 250], [70, 250], [290, 250], [245, 305], [125, 305], [110, 200]], edges: [[0, 1], [1, 2], [2, 0], [3, 2], [2, 4], [4, 5], [5, 6], [6, 3], [0, 7], [7, 2]],
    art: [{d: "M180 60 L250 200 L180 250 Z", fill: "#f4f1e6"}, {d: "M180 60 L110 200 L180 250 Z", fill: "#dfe9ff"}, {d: "M70 250 L290 250 L245 305 L125 305 Z", fill: "#b8754a"}]},
  {id: "star", title: "Star of the Night", planar: true, nodes: [[180, 52], [302, 140], [255, 284], [105, 284], [58, 140]], edges: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 0], [0, 2], [2, 4], [4, 1], [1, 3], [3, 0]],
    art: [{d: "M180 52 L302 140 L255 284 L105 284 L58 140 Z", fill: "#7d8cff"}, {d: "M180 52 L255 284 L58 140 L302 140 L105 284 Z", fill: "#ffe08a"}],
    tip: "Every star has an even number of lines. Start anywhere, but don't get trapped!"},
  {id: "rocket", title: "The Rocket", planar: true, nodes: [[180, 40], [230, 110], [230, 240], [130, 240], [130, 110], [295, 318], [65, 318], [180, 170]], edges: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 0], [1, 4], [2, 5], [5, 3], [3, 6], [6, 2], [4, 7], [7, 1]],
    art: [{d: "M180 40 L230 110 L230 240 L130 240 L130 110 Z", fill: "#e8ecf7"}, {d: "M180 40 L230 110 L130 110 Z", fill: "#ff6b6b"}, {d: "M230 240 L295 318 L180 270 L65 318 L130 240 Z", fill: "#ffb74a"}, {d: "M180 170 m-20 0 a20 20 0 1 0 40 0 a20 20 0 1 0 -40 0", fill: "#7fd3ff"}]},
  {id: "envelope", title: "A Letter Home", nodes: [[70, 100], [290, 100], [290, 270], [70, 270], [180, 190], [180, 40]], edges: [[0, 1], [1, 2], [2, 3], [3, 0], [0, 4], [4, 1], [3, 4], [4, 2], [0, 5], [5, 1]],
    art: [{d: "M70 100 L290 100 L290 270 L70 270 Z", fill: "#f7efe0"}, {d: "M70 100 L180 190 L290 100 Z", fill: "#e6d3b3"}, {d: "M180 40 m-22 0 a22 22 0 1 0 44 0 a22 22 0 1 0 -44 0", fill: "#ff7a8a"}]},
  {id: "paw", title: "Pooch's Paw", nodes: [[180, 190], [120, 250], [180, 300], [240, 250], [95, 140], [150, 95], [210, 95], [265, 140]], edges: [[0, 1], [1, 2], [2, 3], [3, 0], [0, 4], [4, 5], [5, 0], [0, 6], [6, 7], [7, 0], [1, 3]],
    art: [{d: "M180 190 C120 200 110 250 120 250 C130 300 230 300 240 250 C250 250 240 200 180 190 Z", fill: "#d9a36b"}, {d: "M95 140 m-22 0 a22 22 0 1 0 44 0 a22 22 0 1 0 -44 0 M150 95 m-22 0 a22 22 0 1 0 44 0 a22 22 0 1 0 -44 0 M210 95 m-22 0 a22 22 0 1 0 44 0 a22 22 0 1 0 -44 0 M265 140 m-22 0 a22 22 0 1 0 44 0 a22 22 0 1 0 -44 0", fill: "#c48b55"}],
    tip: "Mack says: save the long way round for last."}
];

// Chapter finales: the six Mack and Pooch constellations from the old Sky Atlas (public/starlight/js/atlas.js, now in
// archive/starlight-tracer-classic/), fixed up to be solvable with their chapter's twists. Phase 1 has chapter 1's.
export const FINALES = {
  1: {id: "pooch", title: "Pooch Among the Stars", finale: true,
    nodes: [[62, 110], [125, 100], [180, 92], [235, 100], [298, 110], [112, 152], [248, 152], [115, 222], [180, 282], [245, 222], [180, 228], [154, 180], [206, 180]],
    edges: [[1, 0], [0, 5], [3, 4], [4, 6], [1, 2], [2, 3], [5, 7], [7, 8], [8, 9], [9, 6], [10, 8], [11, 10], [10, 12], [12, 11]],
    art: [{d: "M125 100 Q180 80 235 100 L248 152 C258 180 258 205 245 222 Q215 282 180 282 Q145 282 115 222 C102 205 102 180 112 152 Z", fill: "#e3b06a"}, {d: "M125 100 L62 110 Q80 138 112 152 Z M235 100 L298 110 Q280 138 248 152 Z", fill: "#c98f4e"}, {d: "M150 215 Q180 200 210 215 Q215 255 180 266 Q145 255 150 215 Z", fill: "#f6dcb0"}, {d: "M168 222 Q180 214 192 222 Q187 236 180 238 Q173 236 168 222 Z", fill: "#2a1a12"}, {d: "M154 180 m-7 0 a7 7 0 1 0 14 0 a7 7 0 1 0 -14 0 M206 180 m-7 0 a7 7 0 1 0 14 0 a7 7 0 1 0 -14 0", fill: "#1d1410"}],
    tip: "A big one! Find the two stars with 3 lines before you begin."}
};

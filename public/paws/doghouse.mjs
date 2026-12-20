// Pawprint Pursuit Doghouse: the pups you can unlock with stars, and the bandanas, collars
// and trails you can buy with biscuits. Drawn in the same style as sprites.mjs.
const INK = "#4b2e1f";

// Pups (painted in the toon look, art batch 14). `base` is which of the two home-screen spots the pup takes (tan = Pooch's, dark = Mack's).
export const PUPS = [
  { id: "pooch", name: "Pooch", base: "tan", stars: 0 },
  { id: "mack", name: "Mack", base: "dark", stars: 0 },
  { id: "waffles", name: "Waffles", base: "tan", stars: 15, breed: "Beagle" },
  { id: "dottie", name: "Dottie", base: "dark", stars: 35, breed: "Dalmatian" },
  { id: "nugget", name: "Nugget", base: "tan", stars: 60, breed: "Corgi" },
  { id: "snowball", name: "Snowball", base: "dark", stars: 90, breed: "Husky" },
  { id: "marshmallow", name: "Marshmallow", base: "tan", stars: 120, breed: "Pomeranian" },
];
export const pupById = id => PUPS.find(p => p.id === id) || PUPS[0];

// One picture per pup, used in every mode: Mack and Pooch keep their original look in Puppy mode too,
// and the Doghouse pups are drawn puppy-style already. Paths are written out in full so the offline
// precache (scripts/build-precache.py) finds them.
const PUP_ART = {
  pooch: ["/images/dog-tan.webp"],
  mack: ["/images/dog-dark.webp"],
  waffles: ["/paws/images/pups/waffles.webp"],
  dottie: ["/paws/images/pups/dottie.webp"],
  nugget: ["/paws/images/pups/nugget.webp"],
  snowball: ["/paws/images/pups/snowball.webp"],
  marshmallow: ["/paws/images/pups/marshmallow.webp"],
};
// Options are accepted for older callers; the picture no longer changes with Puppy mode.
export function pupSrc(id, _opts = {}) {
  return PUP_ART[pupById(id).id][0];
}
// Whether the pup's picture is the tall puppy-style kind (the Doghouse pups are; Mack and Pooch are not).
export const tallArt = id => !["pooch", "mack"].includes(pupById(id).id);

// Each picture's box (its viewBox) and where its neck is, in the picture's own units: the middle
// of the neck line, its width and its tilt in degrees.
const ART = {
  "pooch": { x: 0, y: 0, w: 840, h: 768, neck: { x: 385, y: 515, width: 230, tilt: 15 } },
  "mack": { x: 0, y: 0, w: 840, h: 768, neck: { x: 410, y: 612, width: 290, tilt: 0 } },
  waffles: { x: 0, y: 0, w: 320, h: 320, neck: { x: 176, y: 182, width: 96, tilt: 0 } },
  dottie: { x: 0, y: 0, w: 320, h: 320, neck: { x: 186, y: 186, width: 90, tilt: 0 } },
  nugget: { x: 0, y: 0, w: 320, h: 320, neck: { x: 180, y: 192, width: 100, tilt: 0 } },
  snowball: { x: 0, y: 0, w: 320, h: 320, neck: { x: 190, y: 186, width: 96, tilt: 0 } },
  marshmallow: { x: 0, y: 0, w: 320, h: 320, neck: { x: 195, y: 182, width: 110, tilt: 0 } },
};
// Where tears start on each picture: just below each eye, as fractions of the picture's width
// and height (left eye, then right eye as you look at it).
const EYES = {
  "pooch": [[0.45, 0.37], [0.66, 0.40]],
  "mack": [[0.43, 0.39], [0.66, 0.34]],
  waffles: [[0.48, 0.28], [0.67, 0.29]],
  dottie: [[0.47, 0.33], [0.64, 0.32]],
  nugget: [[0.52, 0.34], [0.67, 0.34]],
  snowball: [[0.55, 0.34], [0.70, 0.34]],
  marshmallow: [[0.55, 0.34], [0.72, 0.34]],
};
export const eyesFor = id => EYES[pupById(id).id];
export const artFor = id => ART[pupById(id).id];

// Items for sale. Prices in biscuits.
export const ITEMS = [
  { kind: "bandana", id: "cherry", name: "Cherry bandana", price: 40 },
  { kind: "bandana", id: "sky", name: "Sky dots bandana", price: 60 },
  { kind: "bandana", id: "starry", name: "Starry bandana", price: 90 },
  { kind: "bandana", id: "rainbow", name: "Rainbow bandana", price: 120 },
  { kind: "collar", id: "mint", name: "Mint collar", price: 30 },
  { kind: "collar", id: "sunshine", name: "Sunshine bell collar", price: 50 },
  { kind: "collar", id: "royal", name: "Royal star collar", price: 75 },
  { kind: "trail", id: "paws", name: "Paw-print trail", price: 40 },
  { kind: "trail", id: "sparkles", name: "Sparkle trail", price: 70 },
  { kind: "trail", id: "hearts", name: "Heart trail", price: 90 },
  { kind: "trail", id: "bubbles", name: "Bubble trail", price: 110 },
];
export const KINDS = [["bandana", "Bandanas"], ["collar", "Collars"], ["trail", "Trails"]];

// Drawings in neck coordinates: the neck line runs from x -50 to 50 along y 0, the body is below.
const BANDANA_SHAPE = "M-52 -3C-22 6 22 6 52 -3L9 45C4 51-4 51-9 45Z";
const star = (x, y, r) => {
  let d = "";
  for (let i = 0; i < 10; i++) {
    const a = Math.PI / 5 * i - Math.PI / 2, rr = i % 2 ? r * 0.45 : r;
    d += `${i ? "L" : "M"}${(x + Math.cos(a) * rr).toFixed(1)} ${(y + Math.sin(a) * rr).toFixed(1)}`;
  }
  return d + "Z";
};
function bandana(id, uid) {
  const clip = `bd-${uid}`;
  const fills = {
    cherry: ["#e5484d", `<g fill="#fff">${[[-30, 6], [-8, 9], [16, 7], [34, 5], [-18, 20], [6, 22], [-4, 34], [12, 32]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.6"/>`).join("")}</g>`],
    sky: ["#5fb4f0", `<g fill="#eaf7ff">${[[-28, 7], [2, 10], [28, 6], [-12, 24], [14, 25], [0, 38]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="5"/>`).join("")}</g>`],
    starry: ["#2d3b7c", `<g fill="#ffd94a">${[[-30, 6, 4.5], [-6, 10, 5], [20, 6, 4], [-14, 24, 4], [10, 25, 5], [0, 39, 3.6]].map(([x, y, r]) => `<path d="${star(x, y, r)}"/>`).join("")}</g>`],
    rainbow: ["#ff5d5d", ["#ff9a3c", "#ffd94a", "#5fcf7a", "#5fb4f0", "#8f6ee8"].map((c, i) => `<rect x="-60" y="${7 + i * 7.5}" width="120" height="7.6" fill="${c}"/>`).join("")],
  }[id];
  return `<defs><clipPath id="${clip}"><path d="${BANDANA_SHAPE}"/></clipPath></defs><path d="${BANDANA_SHAPE}" fill="${INK}" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/><g clip-path="url(#${clip})"><path d="${BANDANA_SHAPE}" fill="${fills[0]}"/>${fills[1]}<path d="M-52 -3C-22 6 22 6 52 -3" fill="none" stroke="#0003" stroke-width="5"/></g>`;
}
function collar(id) {
  const [band, tag] = {
    mint: ["#3ccfa0", `<circle cx="0" cy="17" r="7" fill="#dfe3ea" stroke="${INK}" stroke-width="2"/><circle cx="-2" cy="15" r="2" fill="#fff"/>`],
    sunshine: ["#ffd23f", `<path d="M0 9c-5 0-7 4-7 8v4l-2 3h18l-2-3v-4c0-4-2-8-7-8z" fill="#f6c344" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/><circle cx="0" cy="25" r="2" fill="${INK}"/>`],
    royal: ["#7a4fd8", `<path d="${star(0, 18, 8.5)}" fill="#ffd23f" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>`],
  }[id];
  return `<path d="M-52 -6C-22 4 22 4 52 -6L52 4C22 14-22 14-52 4Z" fill="${band}" stroke="${INK}" stroke-width="2.6" stroke-linejoin="round"/><path d="M-46 -1C-20 7 20 7 46 -1" fill="none" stroke="#fff6" stroke-width="2"/>${tag}`;
}
export function itemDrawing(kind, id, uid = id) {
  if (kind === "bandana") return bandana(id, uid);
  if (kind === "collar") return collar(id);
  return "";
}

// Trail marks: one small drawing per step, in a 32×32 box.
export const TRAILS = {
  paws: `<g fill="#9a6640"><ellipse cx="16" cy="20" rx="6" ry="5"/><circle cx="8.6" cy="12.6" r="2.6"/><circle cx="13.6" cy="8.8" r="2.6"/><circle cx="19.2" cy="8.8" r="2.6"/><circle cx="24" cy="12.8" r="2.6"/></g>`,
  sparkles: `<path d="M16 3l3 10 10 3-10 3-3 10-3-10-10-3 10-3z" fill="#ffd23f" stroke="#e0a226" stroke-width="1"/>`,
  hearts: `<path d="M16 27C6 20 3 15 3 10.5 3 6.6 6 4 9.4 4c2.8 0 5 1.6 6.6 4 1.6-2.4 3.8-4 6.6-4C26 4 29 6.6 29 10.5 29 15 26 20 16 27z" fill="#ff7fa0" stroke="#e0507a" stroke-width="1.4"/>`,
  bubbles: `<circle cx="16" cy="16" r="10" fill="#bfe8ff66" stroke="#5fb4f0" stroke-width="2"/><circle cx="12.4" cy="12.2" r="2.6" fill="#fff"/>`,
};

// A small picture of an item for the shop.
export function itemThumb(kind, id) {
  if (kind === "trail") return `<svg viewBox="0 0 96 64" aria-hidden="true"><g opacity=".35" transform="translate(4 30) scale(.7)">${TRAILS[id]}</g><g opacity=".65" transform="translate(30 18) scale(.85)">${TRAILS[id]}</g><g transform="translate(58 4)">${TRAILS[id]}</g></svg>`;
  return `<svg viewBox="-60 -14 120 78" aria-hidden="true">${itemDrawing(kind, id, "thumb-" + id)}</svg>`;
}

// The pup wearing its bandana and collar, as one SVG laid over the picture.
// `art` comes from artFor(). `dataUrl` is the picture as a data: URL (an SVG used as an <img>
// can only embed data: images).
export function dressedSvg(a, dataUrl, wear) {
  const n = a.neck, s = n.width / 100;
  const put = body => `<g transform="translate(${n.x} ${n.y}) rotate(${n.tilt}) scale(${s.toFixed(3)})">${body}</g>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${a.x} ${a.y} ${a.w} ${a.h}" width="${a.w}" height="${a.h}"><image href="${dataUrl}" x="${a.x}" y="${a.y}" width="${a.w}" height="${a.h}"/>${wear.bandana ? put(bandana(wear.bandana, "w")) : ""}${wear.collar ? put(collar(wear.collar)) : ""}</svg>`;
}

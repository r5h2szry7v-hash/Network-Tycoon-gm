// Pawprint Pursuit Doghouse: the pups you can unlock with stars, and the bandanas, collars
// and trails you can buy with biscuits. Drawn in the same style as sprites.mjs.
const INK = "#4b2e1f";

// Pups. `base` is which regular picture the pup is drawn from (tan = Pooch, dark = Mack).
export const PUPS = [
  { id: "pooch", name: "Pooch", base: "tan", stars: 0 },
  { id: "mack", name: "Mack", base: "dark", stars: 0 },
  { id: "biscuit", name: "Biscuit", base: "tan", stars: 15, coat: "Cream" },
  { id: "cocoa", name: "Cocoa", base: "dark", stars: 35, coat: "Chocolate" },
  { id: "smokey", name: "Smokey", base: "tan", stars: 60, coat: "Silver" },
  { id: "blue", name: "Blue", base: "dark", stars: 90, coat: "Slate blue" },
];
export const pupById = id => PUPS.find(p => p.id === id) || PUPS[0];

// The picture for a pup, regular or Puppy mode, animated or still.
// Paths are written out in full so the offline precache (scripts/build-precache.py) finds them.
const PUP_ART = {
  pooch: ["/images/dog-tan.webp", "/images/companions/pooch.svg", "/images/companions/pooch-still.svg"],
  mack: ["/images/dog-dark.webp", "/images/companions/mack.svg", "/images/companions/mack-still.svg"],
  biscuit: ["/paws/images/pups/biscuit.webp", "/paws/images/pups/biscuit-puppy.svg", "/paws/images/pups/biscuit-puppy-still.svg"],
  cocoa: ["/paws/images/pups/cocoa.webp", "/paws/images/pups/cocoa-puppy.svg", "/paws/images/pups/cocoa-puppy-still.svg"],
  smokey: ["/paws/images/pups/smokey.webp", "/paws/images/pups/smokey-puppy.svg", "/paws/images/pups/smokey-puppy-still.svg"],
  blue: ["/paws/images/pups/blue.webp", "/paws/images/pups/blue-puppy.svg", "/paws/images/pups/blue-puppy-still.svg"],
};
export function pupSrc(id, { puppy = false, still = false } = {}) {
  const art = PUP_ART[pupById(id).id];
  return puppy ? art[still ? 2 : 1] : art[0];
}

// Where the neck is on each picture, in that picture's own pixels: the middle of the neck line,
// its width and its tilt in degrees. Each picture's full size is given so the overlay lines up.
export const ART = {
  tan: { w: 420, h: 384, neck: { x: 196, y: 268, width: 104, tilt: 9 } },
  dark: { w: 420, h: 415, neck: { x: 168, y: 300, width: 118, tilt: -10 } },
  "tan-puppy": { w: 315.5, h: 386.1, neck: { x: 134, y: 282, width: 106, tilt: 5 } },
  "dark-puppy": { w: 341.3, h: 425.8, neck: { x: 128, y: 318, width: 124, tilt: -8 } },
};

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
// `dataUrl` is the picture as a data: URL (an SVG used as an <img> can only embed data: images).
export function dressedSvg(art, dataUrl, wear) {
  const a = ART[art], n = a.neck, s = n.width / 100;
  const put = body => `<g transform="translate(${n.x} ${n.y}) rotate(${n.tilt}) scale(${s.toFixed(3)})">${body}</g>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${a.w} ${a.h}" width="${a.w}" height="${a.h}"><image href="${dataUrl}" width="${a.w}" height="${a.h}"/>${wear.bandana ? put(bandana(wear.bandana, "w")) : ""}${wear.collar ? put(collar(wear.collar)) : ""}</svg>`;
}

// Pawprint Pursuit item art: small vector sprites drawn to sit beside the painted dog and cat
// pictures (warm brown outlines, flat fills, one highlight). Every sprite uses a 32×32 box.
const INK = "#4b2e1f";

// Outline a group of shapes as one silhouette: draw them fat in the outline colour, then again
// in the fill colour on top. The shapes must not carry their own fill or stroke.
const ol = (shapes, fill, width = 3) =>
  `<g fill="${INK}" stroke="${INK}" stroke-width="${width}" stroke-linejoin="round">${shapes}</g><g fill="${fill}">${shapes}</g>`;
const shine = (d, color = "#fff6d6", width = 1.6) =>
  `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" opacity=".9"/>`;
const strokeLine = (d, fill, inner = 2, outer = 4.2) =>
  `<path d="${d}" fill="none" stroke="${INK}" stroke-width="${outer}" stroke-linecap="round"/><path d="${d}" fill="none" stroke="${fill}" stroke-width="${inner}" stroke-linecap="round"/>`;

export const SPRITES = {
  // Dog biscuit bone.
  treat: `<g transform="rotate(-28 16 16)">${ol(`<circle cx="7.5" cy="12.6" r="4"/><circle cx="7.5" cy="19.4" r="4"/><circle cx="24.5" cy="12.6" r="4"/><circle cx="24.5" cy="19.4" r="4"/><rect x="7.5" y="12.8" width="17" height="6.4"/>`, "#eab56c")}${shine("M9 14.6h13", "#fbe2b4")}<circle cx="12" cy="17.2" r=".8" fill="#b77a3a"/><circle cx="16" cy="16.6" r=".8" fill="#b77a3a"/><circle cx="20" cy="17.2" r=".8" fill="#b77a3a"/></g>`,
  // Teddy bear (squeaky toys and Fetch).
  toy: `${ol(`<circle cx="9.2" cy="8.2" r="3.7"/><circle cx="22.8" cy="8.2" r="3.7"/><ellipse cx="16" cy="23.4" rx="7.6" ry="6.8"/><circle cx="16" cy="13" r="7.4"/>`, "#c98546")}<circle cx="9.2" cy="8.2" r="1.7" fill="#f0c592"/><circle cx="22.8" cy="8.2" r="1.7" fill="#f0c592"/><ellipse cx="16" cy="24.6" rx="4.2" ry="3.5" fill="#f0c592"/><ellipse cx="16" cy="15.6" rx="3.5" ry="2.6" fill="#f3d3a4"/><ellipse cx="16" cy="14.6" rx="1.4" ry="1" fill="#3a2418"/><circle cx="12.8" cy="11.6" r="1.15" fill="#3a2418"/><circle cx="19.2" cy="11.6" r="1.15" fill="#3a2418"/><path d="M12.4 19l3.6 1.7 3.6-1.7v3.5l-3.6-1.7-3.6 1.7z" fill="#e8554f" stroke="${INK}" stroke-width=".8" stroke-linejoin="round"/>${shine("M11 8.6c1-1.4 2.4-2.1 3.8-2.2", "#f6d4a6", 1.4)}`,
  bell: `${ol(`<circle cx="16" cy="25.4" r="2.6"/><circle cx="16" cy="4.6" r="1.9"/><path d="M16 5.4c-5.4 0-8.4 4.4-8.4 9.8v4.8L5 23.6h22l-2.6-3.6v-4.8c0-5.4-3-9.8-8.4-9.8z"/>`, "#f6c344")}<path d="M13.6 25.2a2.4 2.4 0 0 0 4.8 0z" fill="#a8741f"/><path d="M7.8 19.6h16.4" stroke="#d99a22" stroke-width="1.6"/>${shine("M11.4 13.6c.3-2.6 1.6-4.4 3.6-5.2", "#fff3c4", 1.8)}`,
  key: `<g transform="rotate(-38 16 16)">${ol(`<circle cx="9.5" cy="16" r="6.3"/><rect x="14" y="14" width="15" height="4.2" rx="1"/><rect x="21.5" y="17" width="3" height="5.2"/><rect x="26" y="17" width="2.6" height="4"/>`, "#f2c14b")}<circle cx="9.5" cy="16" r="2.5" fill="#9b6a1e"/>${shine("M5.6 14a4.4 4.4 0 0 1 3-3.2", "#fff1b8")}</g>`,
  // Zoom boost.
  zoom: `${ol(`<path d="M19 2.6L6.6 18.2h7.6L11.6 29.4 25.6 12.8h-7.8z"/>`, "#ffd23f")}${shine("M17.6 6.4l-6.8 9.2", "#fff7c8")}`,
  // Squeak boost: rubber duck.
  squeak: `${ol(`<ellipse cx="6.4" cy="11.4" rx="3.4" ry="2"/><ellipse cx="17.4" cy="21.4" rx="10.4" ry="7"/><circle cx="12.6" cy="10.4" r="5.8"/>`, "#ffd447")}<ellipse cx="6.2" cy="11.4" rx="3.2" ry="1.8" fill="#f28a2e"/><circle cx="11.8" cy="8.8" r="1.15" fill="#3a2418"/><path d="M15.6 19.2c3.2-.2 6.2 1 7.6 3.2" fill="none" stroke="#e0a226" stroke-width="1.6" stroke-linecap="round"/>${shine("M10.4 6.6c.8-.8 1.8-1.2 2.8-1.2", "#fff6c8", 1.4)}`,
  // Magnet boost.
  magnet: `<g transform="rotate(-24 16 16)">${ol(`<path d="M6.6 5.6h6.6v10.2a2.8 2.8 0 0 0 5.6 0V5.6h6.6v10.2a9.4 9.4 0 0 1-18.8 0z"/>`, "#e5484d")}<rect x="6.6" y="5.6" width="6.6" height="4" fill="#dfe3ea"/><rect x="18.8" y="5.6" width="6.6" height="4" fill="#dfe3ea"/>${shine("M8.6 13v3.4a7.4 7.4 0 0 0 2 5", "#ff9a8e")}</g>`,
  basket: `${strokeLine("M8.6 15.4c0-8.4 14.8-8.4 14.8 0", "#c88d4f")}${ol(`<path d="M4.2 15h23.6l-3.2 12.6H7.4z"/>`, "#d39a5a", 2.6)}<path d="M5.6 19h20.8M6.6 23.2h18.8" stroke="#a8693a" stroke-width="1.3"/><path d="M11 15.6v11.4M16 15.6v11.6M21 15.6v11.4" stroke="#a8693a" stroke-width="1"/><rect x="3.4" y="12.6" width="25.2" height="3.8" rx="1.9" fill="#ef8c9a" stroke="${INK}" stroke-width="1.3"/>${shine("M6 14.2h7", "#ffd0d6", 1.2)}`,
  doghouse: `${ol(`<path d="M7 13.8h18v14.4H7z"/>`, "#e3b277", 2.6)}<path d="M7.6 18.6h16.8M7.6 23.4h16.8" stroke="#c18a50" stroke-width="1"/>${ol(`<path d="M2.8 15.6L16 3.8l13.2 11.8z"/>`, "#e0574f", 2.6)}${shine("M6.6 14.6L16 6.2", "#ff9f8f", 1.4)}<path d="M12.4 28.2v-5.6a3.6 3.6 0 0 1 7.2 0v5.6z" fill="#4a2c22"/>`,
  lock: `${strokeLine("M11 14.4v-3.6a5 5 0 0 1 10 0v3.6", "#c9ced9", 2.6, 5)}${ol(`<rect x="7.4" y="13.6" width="17.2" height="13.4" rx="3"/>`, "#f2c14b", 2.6)}<circle cx="16" cy="19.2" r="1.9" fill="#6b4a1a"/><rect x="15.2" y="19.6" width="1.6" height="4" rx=".6" fill="#6b4a1a"/>${shine("M10 16.4h5", "#fff1b8")}`,
};

export const SPRITE_LABELS = { treat: "Treat", toy: "Squeaky toy", bell: "Bell", key: "Key", zoom: "Zoom boost", squeak: "Squeak boost", magnet: "Magnet boost", basket: "Toy basket", doghouse: "Doghouse", lock: "Gate lock" };

// Painted pieces (art batch 14, toon look). Paths are written out in full so the offline precache finds them.
// Each <symbol> shows the painting; the vector drawing above stays for a piece with no painting.
export const PAINTED = {
  treat: "/paws/images/items/treat.webp", toy: "/paws/images/items/toy.webp", bell: "/paws/images/items/bell.webp",
  key: "/paws/images/items/key.webp", zoom: "/paws/images/items/zoom.webp", squeak: "/paws/images/items/squeak.webp",
  magnet: "/paws/images/items/magnet.webp", basket: "/paws/images/items/basket.webp", doghouse: "/paws/images/items/doghouse.webp",
  lock: "/paws/images/items/lock.webp",
};
const body = id => PAINTED[id] ? `<image href="${PAINTED[id]}" x="-1" y="-1" width="34" height="34" preserveAspectRatio="xMidYMid meet"/>` : SPRITES[id];

// <symbol> sheet for <use href="#spr-…">. Insert once into the page.
export function spriteSheet() {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="0" height="0" style="position:absolute;width:0;height:0;overflow:hidden" aria-hidden="true" focusable="false">${Object.keys(SPRITES).map(id => `<symbol id="spr-${id}" viewBox="0 0 32 32" overflow="visible">${body(id)}</symbol>`).join("")}</svg>`;
}
export const sprite = (id, cls = "spr") => SPRITES[id] ? `<svg class="${cls} spr-${id}" viewBox="0 0 32 32" aria-hidden="true" focusable="false"><use href="#spr-${id}"/></svg>` : "";
// A data: URL of one sprite, for CSS backgrounds on pseudo-elements.
export const spriteURL = id => PAINTED[id] ? `url("${PAINTED[id]}")` : `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32">${SPRITES[id]}</svg>`)}")`;

// The painted exit door (art batch 14): shut until the goal is complete, then the flap-open painting.
export const exitFlap = `<span class="exit-door" aria-hidden="true"><img class="door-shut" src="/paws/images/items/door.webp" alt="" draggable="false"><img class="door-open" src="/paws/images/items/door-open.webp" alt="" draggable="false"></span>`;

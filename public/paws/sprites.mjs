// Pawprint Pursuit item art: painted pieces (art batch 14, toon look), shown through one <symbol> each.
// Paths are written out in full so the offline precache finds them.
export const PAINTED = {
  treat: "/paws/images/items/treat.webp", toy: "/paws/images/items/toy.webp", bell: "/paws/images/items/bell.webp",
  key: "/paws/images/items/key.webp", zoom: "/paws/images/items/zoom.webp", squeak: "/paws/images/items/squeak.webp",
  magnet: "/paws/images/items/magnet.webp", basket: "/paws/images/items/basket.webp", doghouse: "/paws/images/items/doghouse.webp",
  lock: "/paws/images/items/lock.webp",
};
const body = id => `<image href="${PAINTED[id]}" x="-1" y="-1" width="34" height="34" preserveAspectRatio="xMidYMid meet"/>`;

// <symbol> sheet for <use href="#spr-…">. Insert once into the page.
export function spriteSheet() {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="0" height="0" style="position:absolute;width:0;height:0;overflow:hidden" aria-hidden="true" focusable="false">${Object.keys(PAINTED).map(id => `<symbol id="spr-${id}" viewBox="0 0 32 32" overflow="visible">${body(id)}</symbol>`).join("")}</svg>`;
}
export const sprite = (id, cls = "spr") => PAINTED[id] ? `<svg class="${cls} spr-${id}" viewBox="0 0 32 32" aria-hidden="true" focusable="false"><use href="#spr-${id}"/></svg>` : "";
// One piece as a url(), for CSS backgrounds on pseudo-elements.
export const spriteURL = id => `url("${PAINTED[id]}")`;

// The painted exit door (art batch 14): shut until the goal is complete, then the flap-open painting.
export const exitFlap = `<span class="exit-door" aria-hidden="true"><img class="door-shut" src="/paws/images/items/door.webp" alt="" draggable="false"><img class="door-open" src="/paws/images/items/door-open.webp" alt="" draggable="false"></span>`;

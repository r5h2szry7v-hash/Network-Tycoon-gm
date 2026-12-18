# Art batch 11: Tinker Factory, Workshop 6 (The Clock Tower)

Workshop 6 (`/tinker2/`, levels 6-1 to 6-8) is the finale: its machines mix parts from every room. Every part already
has its painted picture from batch 10. Only the room is new, and it is drawn in code until this lands.

## How to work
- Use the **style block** from `design/art/toon-repaint-batch10-tinker.md` at the start of the prompt.
- **Attach `toon-tinker/bg-workshop.webp`** as the style and framing reference, so the new room matches the others.
- **Push to** `art/p3-og-painted-previews` in the folder `toon-tinker/`, named as below, or drop them in the chat.

## The room (2 pictures)
Same framing as `bg-garage.webp`: 1200×1800, low detail in the middle where the machine goes, the floor along the
bottom tenth, nothing in the middle.

| File | Size | Prompt (style block, then this) |
|---|---|---|
| `bg-tower.webp` | 1200×1800 | Inside the top of a cartoon town clock tower at day: warm honey-wood walls, the back of a huge round clock face high in the middle with soft light glowing through it, big brass gears turning softly at the top corners, a little round window on each side with blue sky, wooden floorboards along the bottom tenth. Low detail in the middle, where the machine goes. No objects in the middle. No text, no numbers on the clock. |
| `bg-tower-night.webp` | 1200×1800 | The same tower room at night: deep blue shadows, the clock face glowing soft moonlight blue from behind, a warm lantern at the top right lighting the wall in a soft cone. (Edit `bg-tower.webp`, every edge unchanged.) |

## Code side (Claude)
- Copy both to `public/tinker2/art/` and set `ROOMS[6].art = "bg-tower"` in `public/tinker2/game.js`.
- On wide screens the blurred copy fills the sides, as in the other rooms; dark mode uses the night picture.

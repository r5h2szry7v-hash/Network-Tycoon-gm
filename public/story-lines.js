// The home story's neighbors, one for each house on the trail, and what each says when their stop is cleared (by chapter).
// Read by the celebration in the games (public/stop-cleared.js) and the chapter book (public/story.js).
export const NEIGHBORS = {
  starlight: {name: "Olive the owl", img: "/match/art/cheer/owl.webp"}, paws: {name: "Westley the cat", img: "/paws/images/cat-gray.webp"},
  flow: {name: "Otto the otter", img: "/match/art/cheer/otter.webp"}, match: {name: "Bea the bunny", img: "/match/art/cheer/bunny.webp"},
  tinker: {name: "Rocky the raccoon", img: "/match/art/cheer/raccoon.webp"}, rescue: {name: "Hazel the hedgehog", img: "/daily/art/hedgehog.webp"},
  tangle: {name: "Finn the fox", img: "/match/art/cheer/fox.webp"}, tycoon2: {name: "Bruno the bear", img: "/match/art/cheer/bear.webp"}
};
export const SAYS = {4: {
  starlight: "Snow clouds hid the North Star, and you found it anyway. The sleigh will know its way home.",
  paws: "You found every mitten. I was not sitting on them. I was keeping them warm.",
  flow: "The pipes are thawed! First thing through them: hot cocoa for the whole street.",
  match: "Every scarf has its pair again. I knitted a long one for somebody round and chilly.",
  tinker: "The sled runs like a dream. I added a bell. Then I added six more bells.",
  rescue: "All the little ones are in from the cold. They’re asleep in a pile by the fire.",
  tangle: "Lights in every window, not a knot in sight. Now it looks like a snow day!",
  tycoon2: "The whole street is warm, and we didn’t waste a wire. Come in, your paws are freezing."
}, 5: {
  starlight: "Moonflowers only open for a steady paw. Yours never slipped once. Look at them glow.",
  paws: "The bees are back in their hive, and nobody was stung. I supervised from a sunny spot.",
  flow: "Every hose is running, and I only got wet on purpose. The tulips say thank you.",
  match: "Each seed found its twin, two by two. I planted the carrots myself. For the guests, of course.",
  tinker: "My watering machine works! It waters the roses, the path and me.",
  rescue: "All the ducklings are across the garden, and not one petal squashed. They want to go again.",
  tangle: "The vines were in a terrible knot. Now they climb the arch like they always meant to.",
  tycoon2: "Lanterns by every flower bed, so the party can go on past bedtime. I baked honey cakes."
}};

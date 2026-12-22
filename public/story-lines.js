// The home story's neighbors, one for each house on the trail, and what each says when their stop is cleared (by chapter).
// Read by the celebration in the games (public/stop-cleared.js) and the chapter book (public/story.js).
export const NEIGHBORS = {
  starlight: {name: "Olive the owl", img: "/match/art/cheer/owl.webp"}, paws: {name: "Westley the cat", img: "/paws/images/cat-gray.webp"},
  flow: {name: "Otto the otter", img: "/match/art/cheer/otter.webp"}, match: {name: "Bea the bunny", img: "/match/art/cheer/bunny.webp"},
  tinker: {name: "Rocky the raccoon", img: "/match/art/cheer/raccoon.webp"}, rescue: {name: "Hazel the hedgehog", img: "/daily/art/hedgehog.webp"},
  tangle: {name: "Finn the fox", img: "/match/art/cheer/fox.webp"}, tycoon2: {name: "Bruno the bear", img: "/match/art/cheer/bear.webp"}
};
// Story two's neighbors, in Pip's harbor.
const HARBOR = {
  starlight: {name: "Nell the seal", img: "/images/harbor/pals/seal.webp"}, paws: {name: "Gus the gull", img: "/images/harbor/pals/gull.webp"},
  flow: {name: "Percy the pelican", img: "/images/harbor/pals/pelican.webp"}, match: {name: "Sandy the crab", img: "/images/harbor/pals/crab.webp"},
  tinker: {name: "Dot the puffin", img: "/images/harbor/pals/puffin.webp"}, rescue: {name: "Tilda the turtle", img: "/images/harbor/pals/turtle.webp"},
  tangle: {name: "Coral the octopus", img: "/images/harbor/pals/octopus.webp"}, tycoon2: {name: "Marlow the walrus", img: "/images/harbor/pals/walrus.webp"}
};
// Who lives in a chapter's houses (ch.place).
export const neighbors = ch => ch?.place === "harbor" ? HARBOR : NEIGHBORS;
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
}, 6: {
  starlight: "I charted every star for the backdrop. Yours were perfect, so I painted those.",
  paws: "I tested the stage for naps. Four stars. With a cushion it would be five.",
  flow: "I washed the wagon and greased the wheels, and there was still sand in the timer.",
  match: "Red bulb, red bulb. Blue bulb, blue bulb. Every light on the string has a friend.",
  tinker: "The wheels turn! On the first try! I did a small dance. Nobody saw. You saw?",
  rescue: "The little ones are riding up front. I counted them twice. All here, all buckled in.",
  tangle: "Not one knot in the parade lights. I would like that written down somewhere.",
  tycoon2: "Light for the whole route, and my star shines brightest of all. Thank you. Truly."
}, 7: {
  starlight: "Every star is in its place for tonight. I checked twice. I may have hooted.",
  paws: "I found the best seat at the festival. It’s warm, it’s in front, and it’s mine. You may stand nearby.",
  flow: "The fountains dance in time with the drum now! I practiced in the bath all week.",
  match: "Everyone has a dancing partner, two by two. I saved you the first dance.",
  tinker: "The curtain goes up, the curtain comes down, and nothing fell on anybody. A triumph!",
  rescue: "The little ones have a song ready. It’s mostly squeaking. Please clap a lot.",
  tangle: "A whole Daily Pack in one day! I hung every last bulb on the stage while you did it.",
  tycoon2: "Every house, every lamp, every star, all shining at once. I never thought I’d see it."
}, 8: {
  starlight: "There’s my telescope! I’ve been looking through a teacup since Tuesday.",
  paws: "You can see the chip stand from here now. Not that I was looking. I would never look.",
  flow: "All pumps running! I kept some fog in my beak as a souvenir. It got out.",
  match: "My shells! I’ve been sorting them by feel. One of them was a biscuit.",
  tinker: "I can see my hammer! I can also see where I’ve been hammering. Oh dear.",
  rescue: "Everyone’s home, dear, and it only took all morning. That’s quick for us.",
  tangle: "Eight arms, and I couldn’t see one of them. Turns out I was holding my own hand.",
  tycoon2: "Harbor office, open for business. Thirty years at this desk, and I’ve missed that view."
}, 9: {
  starlight: "One sky, one chart, one boat home by morning. She followed your line the whole way in.",
  paws: "I flew out and showed them the way. They gave me a chip. It was given. I have witnesses.",
  flow: "High tide, right on time. That boat floated in like a duck in a bath.",
  match: "Every rope has its ring and every boat has its spot. Oh, I do like a tidy harbor.",
  tinker: "She had a leak, a squeak and a wobble. Now she only has the squeak. I like the squeak.",
  rescue: "No rush, I told them. Slow and steady finds the harbor. And here they are.",
  tangle: "Lanterns all along the pier, and only two of them are on me. The boats saw every one.",
  tycoon2: "Eight boats out, eight boats in. I’ve waited a long time to write that in the book."
}};

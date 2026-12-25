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
// Story three's, on Kettle Peak. Bo the yak was the first of them the pups heard of, so that picture is with the harbor's.
// Joined here, not written out, so the offline list (scripts/build-precache.py) leaves these pictures online only.
const pal = name => "/images/mountain/pals/" + name + ".webp";
const MOUNTAIN = {
  starlight: {name: "Suki the snow leopard", img: pal("leopard")}, paws: {name: "Nib the ermine", img: pal("ermine")},
  flow: {name: "Marta the marmot", img: pal("marmot")}, match: {name: "Kiki the red panda", img: pal("red-panda")},
  tinker: {name: "Rolf the mountain goat", img: pal("goat")}, rescue: {name: "Bo the yak", img: "/images/harbor/pals/yak.webp"},
  tangle: {name: "Lumi the alpaca", img: pal("alpaca")}, tycoon2: {name: "Magnus the moose", img: pal("moose")}
};
// Who lives in a chapter's houses (ch.place).
export const neighbors = ch => ch?.place === "harbor" ? HARBOR : ch?.place === "mountain" ? MOUNTAIN : NEIGHBORS;
// What each says when their stop is cleared, chapters 4 to 14. From chapter 15 on: story-three.js.
export const SAYS = {4: {
  starlight: "You found the North Star through those clouds! The sleigh team would appreciate it if we kept their little detour quiet.",
  paws: "Yes, I was sitting on the mittens. Would you have preferred them cold?",
  flow: "The pipes are thawed! I’ve got cocoa coming out of the hot tap. Bring a mug.",
  match: "Every scarf has a match, and I’ve got yarn for one more. How big around is a snowman?",
  tinker: "The sled runs beautifully! I added a bell so you’d hear it coming. Then I added six more.",
  rescue: "The little ones are sound asleep by the fire. Careful where you step, dear. We don’t have a rug.",
  tangle: "You lit every window without a single knot! I watched your paws and still missed the trick.",
  tycoon2: "You warmed the whole street without wasting an inch of wire. Come in before the heat gets out!"
}, 5: {
  starlight: "Moonflowers need a steady paw. Yours opened right away. I had to apologize to mine.",
  paws: "The bees are back in the hive and nobody got stung. I supervised through a closed window.",
  flow: "All the hoses work! I only got soaked by accident once. The other eight times were on purpose.",
  match: "You matched every seed! I planted the carrots myself. They’re for the guests, if they hurry.",
  tinker: "My machine waters the roses beautifully! Now to teach it the difference between roses and visitors.",
  rescue: "The ducklings crossed without squashing a single petal. They’ve voted unanimously to go again.",
  tangle: "You’d never guess those vines were in such a knot. Now they’re climbing the arch like it was their idea.",
  tycoon2: "These lanterns will keep the party going past bedtime. That’s when I bring out the honey cakes."
}, 6: {
  starlight: "I charted the stars for the backdrop. Yours looked better, so I’ve corrected the sky.",
  paws: "I give the stage four stars for napping. A cushion and a little quiet would make it five.",
  flow: "I washed the wagon and greased the wheels. Then I greased the road. Easy on that first turn!",
  match: "You paired up all the bulbs, red with red and blue with blue. It’s practically a wedding!",
  tinker: "The wheels turned on the first try! You didn’t see my little dance, did you? Even the twirl?",
  rescue: "The little ones are buckled in up front. Counting them got easier once they stopped swapping seats.",
  tangle: "No knots in the parade lights! Could I get that in writing? I’ve picked out a frame.",
  tycoon2: "You lit the whole route, and my star shines brightest. Pass me a hanky, would you? It’s the glitter."
}, 7: {
  starlight: "Every star is in place. That hoot you heard was my official seal of approval.",
  paws: "I’ve found the warmest seat in the front row. You’re welcome to stand beside it.",
  flow: "The fountains dance to the drumbeat! We rehearsed in my bathtub until the ducks quit.",
  match: "I’ve paired up the dancers. If anyone falls in love tonight, I expect a wedding invitation.",
  tinker: "The curtain went up and came down without flattening anyone! Shall we risk an encore?",
  rescue: "The little ones’ song is mostly squeaking, but you’ll know the tune by the nineteenth verse.",
  tangle: "You finished a whole Daily Pack in one day? I hung one bulb. Look how straight it is, though.",
  tycoon2: "Every house, every lamp, every star is shining. I had a joke ready, but just look at that."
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
}, 10: {
  starlight: "I found the point on my oldest chart. Somebody had drawn a little sun there. It was the lamp.",
  paws: "I carried a brick up. One brick. It was a very heavy brick and I’d like that written down.",
  flow: "Every drop of rain runs off that tower now. Good pipes. You can’t see them. That’s how you know.",
  match: "Red, white, red, white. I sorted every last stone, and I only pinched two of them.",
  tinker: "The new lamp turns, it hums, and it hardly wobbles at all. I’m going to miss the wobble.",
  rescue: "I sat with Wick a while. We didn’t say much. Sometimes that’s the whole job, dear.",
  tangle: "I wired the lamp room! Then I wired myself to the lamp room. But then I wired the lamp room!",
  tycoon2: "I should have knocked on that door years ago. I’ve knocked now, and I’ve brought soup."
}, 11: {
  starlight: "Oranges! I haven’t seen an orange since the fog. I’m going to look at this one a bit longer.",
  paws: "A whole stall of chips. And they’ve asked ME to guard it. I’d like everyone to stay calm.",
  flow: "Pink lemonade, straight from the tap. I plumbed it myself. No, the sea is still regular.",
  match: "My own stall! The big pink one isn’t for sale. None of them are, really. But do look.",
  tinker: "The boat floats, the top spins, and the robot walks into the sea. We’re working on the robot.",
  rescue: "A cactus only needs water once a month. Finally, a plant that keeps my hours.",
  tangle: "Four ribbons, eight arms. It took no time at all to get stuck. Could somebody hold the blue end?",
  tycoon2: "I’ve inspected the cakes. All of them. Harbor rules. I’ll need to inspect them again at four."
}, 12: {
  starlight: "Stars above, stars below. I’ve had to turn my chart upside down, and it still works.",
  paws: "She waved at me. The whale. I waved back. It’s possible that we’re best friends now.",
  flow: "I checked every pipe. It isn’t a leak. The sea is just doing that. I’ve decided to allow it.",
  match: "Pink, purple, turquoise, orange! I’ve sorted the coral by color. The coral was very patient.",
  tinker: "I built her a harmonica. It’s the size of a door. She says it tickles.",
  rescue: "I knew a whale once, when I was young. Same bow. I wonder, dear. I do wonder.",
  tangle: "The seaweed glows, so now I can see exactly how tangled I am. Thank you. I think.",
  tycoon2: "I’ve looked it up. There’s no mooring fee for whales. She can stay as long as she likes."
}, 13: {
  starlight: "Every ship needs a star to steer by. I’ve picked you a good one. It hardly ever moves.",
  paws: "I’m the lookout. I sit at the very top and look out. So far I’ve seen the chip stall.",
  flow: "Tap the hull. Hear that? Not one drop. I haven’t been this proud since the water wheel.",
  match: "Forty brass buttons and every one of them shiny. Ships don’t need buttons? This one does.",
  tinker: "I’ve fixed a hundred boats, but I never made one before. I may need a small sit-down.",
  rescue: "She’s big, she’s slow, and she’ll get there in the end. My kind of ship.",
  tangle: "They asked me to do the rigging. ALL the ropes. It’s the best day of my life.",
  tycoon2: "Thirty years she waited in that shed. I kept saying next spring. I’m glad you two came first."
}, 14: {
  starlight: "One lap of the bay, and every lantern lit. From up here you can’t tell the boats from the stars.",
  paws: "I didn’t win. I stopped to share my chips. I’d like it known that I’d do it again.",
  flow: "I ordered a gentle tide and a breeze from behind. You’re welcome, everybody.",
  match: "Red lantern, gold lantern, blue lantern, pink. I matched them all, and then I cried a bit.",
  tinker: "Nothing fell off! Not one thing! I brought three spare rudders and I’m taking them all home.",
  rescue: "I came last, dear, and I saw everything. That’s the best place to be in a race.",
  tangle: "I held a lantern in every arm. Eight lanterns, no knots. Somebody please take a picture.",
  tycoon2: "I’ve been harbor master for thirty years. Tonight I finally had a harbor to be master of."
}};

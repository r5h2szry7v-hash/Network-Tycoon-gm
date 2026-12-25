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
  starlight: "You found my telescope! I’ve been charting the sky through a teacup.",
  paws: "I can see the chip stand from up here! That’s not why I sit here. It’s just convenient.",
  flow: "All the pumps are running! I saved a beakful of fog, but it escaped when I said hello.",
  match: "My shells are back in order! I’d been sorting them by feel. That explains the biscuit.",
  tinker: "I can see my hammer! I can also see what I’ve been hammering. Is that Marlow’s door?",
  rescue: "Everyone’s home, dear, and it only took all morning. What came over us?",
  tangle: "I spent the whole fog holding somebody’s hand for comfort. It turns out it was mine.",
  tycoon2: "The harbor office is open! After thirty years, I’d forgotten which way the window was."
}, 9: {
  starlight: "Your chart brought that boat straight home! Mine would have given her a tour of the rocks.",
  paws: "I showed them the way in, and they gave me a chip! Gave. I’d like that on the record.",
  flow: "High tide, right on schedule! That boat floated in so gently that her captain’s still asleep.",
  match: "Every rope has its ring and every boat its spot. Could we ask them never to leave?",
  tinker: "That boat had a leak, a squeak and a wobble. The captain asked me to leave the squeak.",
  rescue: "I swam in beside that boat, dear. It was neck and neck until I waved.",
  tangle: "I’m wearing two lanterns so nobody misses the pier. One captain tried to tie his boat to me.",
  tycoon2: "Eight boats out and eight boats home! I’ve waited weeks to write that. Careful, the ink’s still wet."
}, 10: {
  starlight: "The lighthouse was on my oldest chart all along! Somebody had drawn a little sun. I thought it was jam.",
  paws: "I carried a brick all the way up! Only the one, but wait until you hear me tell it.",
  flow: "You can’t see my new pipes, which is how you know they’re good. Shall I point them out?",
  match: "You sorted every stone! I only pinched two. I’m a crab, so it counts as a hug.",
  tinker: "The new lamp turns, hums and hardly wobbles. I can put the wobble back if Wick misses it.",
  rescue: "I sat with Wick a while, dear. Neither of us spoke. It was a lovely conversation.",
  tangle: "I wired the whole lamp room! I also wired myself to it. Could everyone stay away from the switch?",
  tycoon2: "I should have knocked on that door years ago. I’ve brought enough soup to say sorry twice."
}, 11: {
  starlight: "Oranges! I haven’t seen one since the fog. I’m enjoying the view too much to peel it.",
  paws: "They’ve asked ME to guard the chips! Quick, shake my wing before somebody thinks it through.",
  flow: "Pink lemonade, straight from the tap! The sea’s still salt water. I wish I hadn’t checked.",
  match: "Welcome to my shell stall! Nothing’s for sale. I just wanted everyone to see them.",
  tinker: "The boat floats and the top spins! The robot keeps walking into the sea. It must be jealous.",
  rescue: "A cactus only drinks once a month, dear. At last, somebody who keeps my hours.",
  tangle: "Four ribbons, eight arms and one small emergency. Could you pull the blue end? The other blue end!",
  tycoon2: "I’ve inspected every cake on the pier, and they all passed. I’ll be back at four to make sure."
}, 12: {
  starlight: "The sea’s so full of lights that I charted it by mistake. It’s my best one yet.",
  paws: "The whale waved at me! I waved back. Are we best friends now, or is there a form?",
  flow: "I’ve checked every pipe, and that glow isn’t one of mine. I’d love to say it was.",
  match: "I’ve sorted the coral by color! Pink, purple, turquoise, orange. It’s so good at sitting still.",
  tinker: "I built her a harmonica as big as a door! If Marlow asks, I’m out.",
  rescue: "I knew a whale when I was young, dear. Same bow. Do you suppose she still has my scarf?",
  tangle: "Now that the seaweed glows, I can see exactly how tangled I am. Could you turn it down?",
  tycoon2: "I’ve checked, and there’s no mooring fee for whales. There’s no rope that size, either."
}, 13: {
  starlight: "Every ship needs a star to steer by. I picked you a good one. It hardly ever wanders off.",
  paws: "I’m the lookout! I sit at the very top and watch for danger. So far I’ve spotted chips.",
  flow: "Tap the hull! Not one drop. I’ve never been so proud of something that isn’t there.",
  match: "I polished forty brass buttons! Dot says ships don’t need them. Then what holds up the sails?",
  tinker: "I’ve fixed a hundred boats, but I’ve never built a new one. What do I do if nothing’s broken?",
  rescue: "She’s big, she’s slow and she’s never been in a hurry. We’ll get along beautifully, dear.",
  tangle: "They asked me to do the rigging! ALL the ropes! People usually ask me to put them down.",
  tycoon2: "For thirty years I told her we’d sail next spring. You’d better tell her. She’s stopped believing me."
}, 14: {
  starlight: "From up here I can’t tell the boats from the stars. I’ve just made a wish on Gus.",
  paws: "I was winning until I stopped to share my chips. I’m as surprised as you are.",
  flow: "I ordered a gentle tide and a tailwind. Now everyone thinks they’re a sailor.",
  match: "You matched every lantern, red, gold, blue and pink! I’m not crying. I live in salt water.",
  tinker: "Nothing fell off! I packed three spare rudders just in case. Would you like a rudder?",
  rescue: "I came last again, dear, and I saw every lantern. The others went by much too fast.",
  tangle: "I held eight lanterns without a single tangle! Somebody take a picture. My hands are full.",
  tycoon2: "I’ve been harbor master for thirty years. It’s much easier to explain with a harbor."
}};

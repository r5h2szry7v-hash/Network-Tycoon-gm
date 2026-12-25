// The home story (design/road-chapters.md): what happens in each chapter of the storybook road, told by Mack, Pooch and
// the eight neighbors. Loaded only when a scene plays or the chapter book opens.
//   playScene(id)    a short scene over the town, a page at a time: "4a" opens chapter 4, "4b" ends it
//   sceneDue(state)  the scene the map should show now, if any (each plays once; nt-road "seen")
//   openBook()       the chapter book: the story so far, every stop with its goal and count, and who lives there
import {NEIGHBORS, SAYS, neighbors} from "./story-lines.js";
import {favorToday} from "./favors.js";
import {TALES_THREE, SAYS_THREE} from "./story-three.js";
import {CHAPTERS, CHAPTER_STOPS, GAME_NAMES, TOWN_LAST, STOP_TREATS, STEEP_TREATS, CHAPTER_TREATS, goalText, readRoad, roadState, stopHref, writeRoad} from "./road.js";

const PUP = "/images/companions/", PAL = "/match/art/cheer/", SNOW = "/images/town/snow/", BED = "/images/town/spring/", FLOAT = "/images/town/parade/", FEST = "/images/town/festival/", BAY = "/images/harbor/", PEAK = "/images/mountain/", BOATS = ["fishing", "row", "sail", "tug", "sail", "row", "tug", "fishing"], H = neighbors({place: "harbor"});
// Each chapter: a line for the book, its scenes (pages of text and who is on stage; bg is the picture behind them). What each neighbor says when
// their stop is cleared is in story-lines.js.
const STORIES = {
  1: {tale: "Mack and Pooch wake to find every window in town dark. “Somebody should do something,” says Mack. The whole town turns to look at them."},
  2: {tale: "With the lights on, the neighbors can finally see each other. Most are pleased. Someone finds a box of old flags, and by noon even the weather vane is flying one."},
  3: {tale: "An old poster behind the tower reads “The Grand Festival. Whole town welcome!” The neighbors test the fireworks for safety. The pretty ones need a second test."},
  4: {tale: "The neighbors want one perfect snow day before the festival. With every stop, the snowman gets a little taller and a little better dressed than Pooch.",
    open: [
      {title: "Snow day!", text: "After a night of snow, Mack wakes with a cold nose. Pooch has been clearing the porch since dawn, one mouthful at a time.", on: [PUP + "mack-cheer.webp", PUP + "pooch-cheer.webp"]},
      {title: "All paws needed", text: "The hill is perfect for sledding, but the neighbors need help thawing pipes and tracking down runaway mittens.", on: [NEIGHBORS.starlight.img, NEIGHBORS.flow.img, NEIGHBORS.tangle.img]},
      {title: "Build the snowman", text: "Meet each stop’s special goal to add a piece to the snowman. Six stops will do it. Clearing all eight is showing off, which we encourage.", on: [PUP + "mack-explain.webp", SNOW + "snowman-3.webp", PUP + "pooch-explain.webp"]}
    ],
    end: [
      {title: "One very fine hat", text: "The town cheers as the hat goes on. The sky, feeling a little left out, turns green and pink.", on: [PUP + "mack-cheer.webp", SNOW + "snowman-8.webp", PUP + "pooch-cheer.webp"]},
      {title: "A small visitor", text: "Someone waddles up and shakes the snowman’s mitten. “I’m Pip, from the harbor. I followed your lights. Is this the Grand Festival? He won’t say.”", on: [PAL + "penguin.webp", SNOW + "snowman-8.webp"]},
      {title: "Not yet, Pip", text: "“Soon,” says Mack, hoping he’s right. “We’ve got a garden to plant first.” Pooch finds Pip a scarf and gives up the best seat by the window.", on: [PUP + "mack-explain.webp", PAL + "penguin.webp", PUP + "pooch-explain.webp"]}
    ]},
  5: {tale: "As the snow melts, every tree in town bursts into blossom. The neighbors take that as a challenge. With each stop, their festival garden grows.",
    open: [
      {title: "Something green", text: "Pip wakes to find the snow gone. Green shoots poke up where the snowman stood. His carrot nose is doing especially well.", on: [PAL + "penguin.webp", BED + "bed-1.webp"]},
      {title: "A garden for everyone", text: "“A festival needs flowers,” says Bea, handing out seeds. “And flowers need water,” says Rocky. “Who turned on my machine?” Otto raises a dripping paw.", on: [NEIGHBORS.match.img, NEIGHBORS.tinker.img, NEIGHBORS.flow.img]},
      {title: "Watch it bloom", text: "Each stop plants something in the square and brings that neighbor’s house into bloom. Six make a garden. Eight make other towns jealous.", on: [PUP + "mack-explain.webp", BED + "bed-5.webp", PUP + "pooch-explain.webp"]}
    ],
    end: [
      {title: "The garden party", text: "Everyone brings a plate, mostly to see what everyone else brought. Garlands go up, petals drift down, and the lemonade now qualifies as salad.", on: [PUP + "mack-cheer.webp", BED + "bed-8.webp", PUP + "pooch-cheer.webp"]},
      {title: "Under the roses", text: "Pooch digs one last, entirely unnecessary hole and finds a drawing of a parade float with wheels, a stage and a great golden star. The hole is declared necessary.", on: [PUP + "pooch-explain.webp", BED + "bed-8.webp", PAL + "butterfly.webp"]},
      {title: "Who drew this?", text: "“I did, years ago,” says Bruno, blushing. “We meant to build it, but something always came up.” Mack looks at Pooch. Pooch already has the hammer.", on: [NEIGHBORS.tycoon2.img, PUP + "mack-cheer.webp", PUP + "pooch-cheer.webp"]}
    ]},
  6: {tale: "Bruno filed his plans for a parade float somewhere safe, under the roses. Now the whole street is building it, one stop at a time.",
    open: [
      {title: "Bruno’s float", text: "Bruno smooths out the drawing. “It was going to have a golden star on top.” Pooch pats a wooden box. “We’ve got the bottom.”", on: [NEIGHBORS.tycoon2.img, FLOAT + "float-1.webp"]},
      {title: "Every paw helps", text: "Finn brings tangled lights and Olive brings a star chart. Westley volunteers to hold the drawing flat by sleeping on it.", on: [NEIGHBORS.tangle.img, NEIGHBORS.starlight.img, NEIGHBORS.paws.img]},
      {title: "Six stops to a parade", text: "Each stop adds to the float and hangs stars on that neighbor’s house. The goals get trickier here, but six stops get the parade rolling. Eight earn you bragging rights.", on: [PUP + "mack-explain.webp", FLOAT + "float-4.webp", PUP + "pooch-explain.webp"]}
    ],
    end: [
      {title: "It rolls!", text: "The star goes up, the lanterns glow and, to Rocky’s great surprise, the float rolls out of the square. The town follows, waving at itself.", on: [PUP + "mack-cheer.webp", FLOAT + "float-8.webp", PUP + "pooch-cheer.webp"]},
      {title: "As far as the harbor", text: "Pip waves until both flippers ache. “They can see our star from the harbor! I bet Mum’s already making sandwiches.”", on: [FEST + "pip-cheer.webp", FLOAT + "float-8.webp"]},
      {title: "The last page", text: "Bruno flips the drawing over. Beneath the words “The Grand Festival” are a stage, a band and a crowd so big the back rows are dots.", on: [NEIGHBORS.tycoon2.img, PUP + "mack-explain.webp", PUP + "pooch-cheer.webp"]}
    ]},
  7: {tale: "The big day is here! Every stop adds to the festival stage, and every neighbor you help comes out to dance. Even Westley.",
    open: [
      {title: "Today’s the day", text: "The poster by the tower still reads “The Grand Festival. Whole town welcome!” Someone’s added “TODAY” in big, wobbly letters. Pip hides two inky flippers.", on: [FEST + "pip-wave.webp", FEST + "stage-1.webp"]},
      {title: "One small problem", text: "“We’ve got a parade, a garden and a float,” says Mack. “Where’s the stage?” Bruno winces. “I knew I’d forgotten something large.” Rocky starts hammering.", on: [NEIGHBORS.tycoon2.img, NEIGHBORS.tinker.img, NEIGHBORS.match.img]},
      {title: "The last stops", text: "Each stop adds to the stage and brings a neighbor out to dance. Six make room for the band. These are the toughest goals yet, so take your time. The band’s still tuning up.", on: [PUP + "mack-explain.webp", FEST + "stage-5.webp", PUP + "pooch-explain.webp"]}
    ],
    end: [
      {title: "The Grand Festival", text: "The band strikes up. Otto splashes in time, and Olive hoots more or less in tune. Westley dances lying down. Apparently it’s very modern.", on: [PUP + "mack-cheer.webp", FEST + "stage-8.webp", PUP + "pooch-cheer.webp"]},
      {title: "Town Hero", text: "Bruno taps the microphone. “When every window was dark, Mack said somebody should do something.” He hands you a medal engraved with every house in town. “Turns out that somebody was you.”", on: [NEIGHBORS.tycoon2.img, FEST + "medal.webp"]},
      {title: "Marshals of the festival", text: "Mack and Pooch get matching golden marshal collars. There’s a spot in the closet for them, should the marshals ever take them off.", on: ["/images/closet/collar-marshal.webp", "/images/closet/collar-marshal-ruby.webp"]},
      {title: "A whistle in the night", text: "The music fades. A train whistles in the distance. “They saw our star!” cries Pip. “They’ve brought everybody! I hope Mum made enough sandwiches.”", on: [FEST + "train.webp", FEST + "pip-cheer.webp"]},
      {title: "Two empty seats", text: "Two window seats are free on the morning train to the harbor. Mack turns to ask Pooch about the trip. Pooch is already packing biscuits. That settles it.", on: [PUP + "mack-explain.webp", FEST + "train.webp", PUP + "pooch-cheer.webp"]}
    ]},
  8: {tale: "The harbor train is right on time, as far as anyone can see, which isn’t far. Every stop lifts the fog from another house.",
    open: [
      {title: "Next stop, the harbor", text: "Pooch presses a nose to the train window. Everything outside is white. “More snow?” Mack sniffs. “Only if it’s snowing fish.”", on: [PUP + "mack-explain.webp", FEST + "train.webp", PUP + "pooch-explain.webp"]},
      {title: "Home, somewhere", text: "“Mum! Dad!” Pip hugs a lamppost by mistake. Four penguins waddle out of the fog. “We made sandwiches,” says Mum. “We just can’t find them.”", on: [FEST + "pip-cheer.webp", BAY + "pals/penguin-family.webp"]},
      {title: "The harbor master", text: "“The fog rolled in weeks ago,” says Marlow. “No lights, no boats, no chips.” A gull’s head pops up. “Who said chips?”", on: [H.tycoon2.img, H.paws.img]},
      {title: "One house at a time", text: "“We know a thing or two about dark windows,” says Mack. Each stop you clear lifts the fog from one house and turns its lights on. Six will clear the view.", on: [PUP + "mack-cheer.webp", BAY + "thumb/starlight-on.webp", PUP + "pooch-cheer.webp"]}
    ],
    end: [
      {title: "There’s the sea!", text: "The last of the fog slides off the rooftops. “The bay’s bigger than I remember,” says Marlow. “Who left the tap on?” asks Percy.", on: [PUP + "mack-cheer.webp", BAY + "pals/penguin-family.webp", PUP + "pooch-cheer.webp"]},
      {title: "An empty bay", text: "Marlow counts the boats in the bay. It doesn’t take long. “Eight went out before the fog. How will they find their way home?”", on: [H.tycoon2.img, H.starlight.img]},
      {title: "Put a light on", text: "Coral holds up a lantern, then seven more. “How many do we need?” Mack looks down the long, dark pier. “How many arms have you got?”", on: [H.tangle.img, PUP + "mack-explain.webp", PUP + "pooch-explain.webp"]}
    ]},
  9: {tale: "Eight little boats are still out past the fog. As lanterns go up along the pier, the captains sail home, insisting they were never lost.",
    open: [
      {title: "Lanterns on the pier", text: "There’s a lantern on every post. Far out on the water, something small blinks back. “Ahoy!” shouts Pooch.", on: [H.tangle.img, BAY + "boats/row.webp"]},
      {title: "Everybody helps", text: "Nell brings charts and Dot brings a hammer. Gus offers to fly out and look. “Purely to help,” says Gus. “Are they fishing boats?”", on: [H.starlight.img, H.tinker.img, H.paws.img]},
      {title: "Eight boats to bring home", text: "Each stop you clear guides another boat into the bay. The goals are a little trickier now, but take your time. The captains will keep circling.", on: [PUP + "mack-explain.webp", BAY + "boats/sail.webp", PUP + "pooch-explain.webp"]}
    ],
    end: [
      {title: "All eight home", text: "The last boat bumps the pier and the harbor cheers. There are hugs, hot soup and, at long last, chips. Gus makes a short, crunchy speech.", on: [PUP + "mack-cheer.webp", BAY + "boats/fishing.webp", PUP + "pooch-cheer.webp"]},
      {title: "What the captain saw", text: "“We nearly sailed right past you,” says the tugboat captain. “Wasn’t there a great big light on the point? How do you lose a lighthouse?”", on: [BAY + "boats/tug.webp", BAY + "pals/badger.webp"]},
      {title: "Nobody says anything", text: "Marlow studies the planks. Tilda polishes her glasses, then everyone else’s. Out past the bay, one last bank of fog hasn’t moved at all.", on: [H.tycoon2.img, H.rescue.img, PUP + "pooch-explain.webp"]}
    ]},
  10: {tale: "Behind the last of the fog stands a lighthouse with no light and a keeper who’d rather not discuss it. Every stop rebuilds a piece.",
    open: [
      {title: "Behind the last fog", text: "Mack and Pooch take the little blue boat out to the point. The fog thins around a big gray rock and a pile of stones. “Found the lighthouse,” says Pooch.", on: [PUP + "mack-explain.webp", BAY + "lighthouse/1.webp", PUP + "pooch-explain.webp"]},
      {title: "Somebody’s home", text: "The blanket behind the stones sneezes. “Nobody’s here,” it says. “All right, I’m Wick, the lighthouse keeper. I’m a bit scared of the dark.”", on: [BAY + "pals/bat.webp", PUP + "pooch-explain.webp"]},
      {title: "The night it went out", text: "“When the lamp broke, it got so dark that I hid,” says Wick. “Then the fog came, and I thought everyone would be cross. So I hid harder.”", on: [BAY + "pals/bat.webp", H.tycoon2.img]},
      {title: "Nobody’s cross", text: "“We thought you wanted to be left alone,” says Marlow. “I thought you did,” says Wick. Pooch picks up a stone. Each stop puts back another piece.", on: [H.tycoon2.img, BAY + "pals/bat.webp", PUP + "pooch-cheer.webp"]}
    ],
    end: [
      {title: "Ready when you are", text: "Everybody looks at the switch, then at Wick. “What if I’m still scared?” Mack holds out a paw. “Then hold on to this.”", on: [PUP + "mack-explain.webp", BAY + "lighthouse/8.webp", BAY + "pals/bat.webp"]},
      {title: "Click", text: "Light sweeps over the rooftops, along the pier and out to the edge of the sea. “Oh,” says Wick, forgetting to hold on. “That’s where everybody was.”", on: [PUP + "mack-cheer.webp", BAY + "lighthouse/lit.webp", PUP + "pooch-cheer.webp"]},
      {title: "Somebody saw it", text: "By morning the horizon is full of sails. The tugboat captain leads the way, waving a yellow hat. “Please say the harbor’s open. They’re all following me.”", on: [BAY + "boats/tug.webp", BAY + "pals/badger.webp"]}
    ]},
  11: {tale: "The light is back, and so are the traders. Every stop opens another stall. Pooch has already asked who gets to ring the bell.",
    open: [
      {title: "Open for business", text: "Captain Bristle’s tugboat is piled so high that only the hat shows. “I’ve got fruit, ribbons, toys and cakes! Who’s good at catching?”", on: [BAY + "pals/badger.webp", BAY + "boats/tug.webp"]},
      {title: "And chips?", text: "“And chips,” says the captain. Gus sits down very suddenly. “Could you say that again, but slower?”", on: [BAY + "pals/badger.webp", BAY + "stalls/paws.webp", H.paws.img]},
      {title: "Eight stalls to open", text: "Each stop you clear opens a stall with a neighbor to mind it. Once six are ready, somebody rings the bell. Pooch is already stretching.", on: [PUP + "mack-explain.webp", BAY + "bell.webp", PUP + "pooch-explain.webp"]}
    ],
    end: [
      {title: "Ring it!", text: "Pooch takes the rope in both paws and pulls. A cake falls over. “I’ll take care of that,” says Marlow, producing a fork.", on: [PUP + "mack-cheer.webp", BAY + "bell.webp", PUP + "pooch-cheer.webp"]},
      {title: "The last of the chips", text: "At sunset Gus slides the last cone of chips to Wick. The whole harbor stares. “What? I’m full,” says Gus, who has never once been full.", on: [H.paws.img, BAY + "stalls/paws.webp", BAY + "pals/bat.webp"]},
      {title: "Under the pier", text: "The lamps go out, but the water keeps glowing, blue as a summer sky. Far below, something very big is humming. Pooch hums back. It harmonizes.", on: [PUP + "mack-explain.webp", H.tangle.img, PUP + "pooch-explain.webp"]}
    ]},
  12: {tale: "Somebody very big is humming under the harbor, and she takes requests. Every stop grows another piece of coral to bring her closer.",
    open: [
      {title: "The humming", text: "Every night the hum comes back. It’s a lovely tune, with little gaps where somebody else ought to join in.", on: [PUP + "mack-explain.webp", BAY + "coral/coral-6.webp", PUP + "pooch-explain.webp"]},
      {title: "What Tilda knows", text: "“That’s a whale, dear,” says Tilda. “They used to visit the coral garden. When it faded in the fog, they were too polite to say so.”", on: [H.rescue.img, H.match.img]},
      {title: "Plant a garden", text: "“I’ve got a bucket!” says Sandy, who always has. Each stop you clear grows another piece of glowing coral. Six will be bright enough to see from the deep.", on: [H.match.img, BAY + "coral/coral-1.webp", PUP + "pooch-cheer.webp"]}
    ],
    end: [
      {title: "Oh. Hello.", text: "The whole bay lights up blue. The water bulges, thinks it over and bulges again. Up comes an enormous face, wearing a bow. “Am I early?”", on: [PUP + "mack-cheer.webp", BAY + "pals/whale.webp", PUP + "pooch-cheer.webp"]},
      {title: "Melody’s song", text: "“I’m Melody,” says the whale. “I hummed all through the fog so your boats could miss the rocks. I hope I didn’t keep anyone up.”", on: [BAY + "pals/whale.webp", BAY + "pals/badger.webp"]},
      {title: "It helped", text: "All eight captains take off their hats. “We thought that was the engine.” Marlow goes quiet. “There’s something in my shed you should see.”", on: [BAY + "pals/badger.webp", H.tycoon2.img]}
    ]},
  13: {tale: "Marlow has been building a ship in the shed for thirty years, and it’s nearly started. Every stop adds another part.",
    open: [
      {title: "In the shed", text: "Marlow pulls a sheet off the wooden ribs of a ship. “I started her when I was young, and stopped for lunch.” “Which lunch?” asks Pooch.", on: [H.tycoon2.img, BAY + "ship/1.webp", PUP + "pooch-explain.webp"]},
      {title: "What’s she called?", text: "“I never named her,” says Marlow. “Something grand,” says Mack. “Something golden,” says Pooch. They look at each other. “Biscuit!”", on: [PUP + "mack-explain.webp", H.tycoon2.img, PUP + "pooch-explain.webp"]},
      {title: "All paws on deck", text: "The market scoots over to make room. Dot brings the hammer, and the ropes bring Coral. Each stop you clear adds the next part of the Golden Biscuit.", on: [H.tinker.img, BAY + "ship/2.webp", H.tangle.img]}
    ],
    end: [
      {title: "Nobody eat the front", text: "The last piece is a big golden biscuit for the front of the ship. “Please don’t lick it,” says Marlow. “From now on?” asks Pooch.", on: [BAY + "ship/8.webp", PUP + "pooch-cheer.webp"]},
      {title: "Down to the water", text: "Everybody pushes and Melody pulls. The ship slides, splashes, wobbles once and floats. “There’s something in my eye,” says Marlow. “Probably the sea.”", on: [H.tycoon2.img, BAY + "ship/sailing.webp", BAY + "pals/whale.webp"]},
      {title: "One more thing", text: "“A ship, eight boats, a light and a whale,” says Captain Bristle. “You know what that means?” “Extra chairs?” asks Pooch. “A race!”", on: [BAY + "pals/badger.webp", BAY + "pals/bat.webp", PUP + "mack-cheer.webp"]}
    ]},
  14: {tale: "Every boat in the harbor is ready to race, and every captain is ready to win. With each stop, the finish line gets grander.",
    open: [
      {title: "The Lantern Regatta", text: "“We raced every year before the fog,” says Marlow. “I still have my ribbon,” says Tilda. “Did you win?” asks Mack. “I finished, dear. By breakfast.”", on: [H.tycoon2.img, H.rescue.img]},
      {title: "A light for every boat", text: "Coral paints lanterns, four at a time. Wick will mind the big one. “All alone in the dark,” says Wick. “I’ve been practicing with my eyes shut.”", on: [H.tangle.img, BAY + "pals/bat.webp"]},
      {title: "Build the finish line", text: "Each stop you clear adds to the arch, and six will hold it up. These are the harbor’s hardest goals, so take your time. Nobody can finish without you.", on: [PUP + "mack-explain.webp", BAY + "arch/8.webp", PUP + "pooch-explain.webp"]}
    ],
    end: [
      {title: "And they’re off!", text: "Nine sets of lanterns circle the bay as Melody hums along. Nobody knows who’s ahead. Four captains are already waving to the crowd.", on: [BAY + "boats/sail.webp", BAY + "ship/sailing.webp", BAY + "boats/tug.webp"]},
      {title: "Harbor Hero", text: "The Golden Biscuit wins by a biscuit. Marlow hands you a medal with a lighthouse on it. “I just ran the office. You found the harbor.”", on: [H.tycoon2.img, BAY + "medal.webp"]},
      {title: "Captains", text: "Mack and Pooch get captain’s hats with real gold braid. Pip’s whole family salutes. The smallest one tips over and salutes from down there.", on: [PUP + "mack-cheer.webp", BAY + "pals/penguin-family.webp", PUP + "pooch-cheer.webp"]},
      {title: "Wait. Look up there.", text: "Wick sweeps the big light over the hills to say good night. High on a snowy mountain, a tiny light blinks back. “Did that mountain wink?” asks Pooch.", on: [BAY + "pals/bat.webp", BAY + "mountain.webp"]},
      {title: "Somebody’s home", text: "Blink. Blink, blink. “That means hello,” says Wick. In a snowy little hut, somebody very fluffy puts the kettle on and finds three cups.", on: [BAY + "pals/yak.webp"]}
    ]},
  ...TALES_THREE // chapters 15 on
};
// What each scene looks like behind the cast, and the piece of the square that grows with each stop.
const LOOKS = {snow: {dir: "snow/", grow: n => SNOW + "snowman-" + n + ".webp", bit: "sb-flake"}, spring: {dir: "spring/", grow: n => BED + "bed-" + n + ".webp", bit: "sb-flake sb-petal"}, parade: {dir: "parade/", grow: n => FLOAT + "float-" + n + ".webp", bit: "sb-flake sb-spark"}, festival: {dir: "spring/", night: "parade/", grow: n => FEST + "stage-" + n + ".webp", bit: "sb-flake sb-confetti"}, fog: {base: BAY, dir: "", bit: "sb-flake sb-mist"}, boats: {base: BAY, dir: "", grow: n => BAY + "boats/" + BOATS[n - 1] + ".webp", bit: "sb-flake sb-spark"}, lighthouse: {base: BAY, dir: "", grow: n => BAY + "lighthouse/" + (n > 7 ? "lit" : n) + ".webp", bit: "sb-flake sb-spark"}, market: {base: BAY, dir: "", grow: n => BAY + "stalls/" + CHAPTERS[10].stops[n - 1].game + ".webp", bit: "sb-flake sb-confetti"}, tide: {base: BAY, dir: "", grow: n => BAY + "coral/coral-" + n + ".webp", bit: "sb-flake sb-spark sb-tide"}, ship: {base: BAY, dir: "", grow: n => BAY + "ship/" + n + ".webp", bit: "sb-flake sb-spark"}, regatta: {base: BAY, dir: "", grow: n => BAY + "arch/" + n + ".webp", bit: "sb-flake sb-confetti"}, wake: {base: PEAK, dir: "", bit: "sb-flake"}, cable: {base: PEAK, dir: "", grow: n => PEAK + "station/" + n + ".webp", bit: "sb-flake"}, skate: {base: PEAK, dir: "", grow: n => PEAK + "ice/" + CHAPTERS[16].stops[n - 1].game + ".webp", bit: "sb-flake"}, ember: {base: PEAK, dir: "", grow: n => PEAK + "ember/quilt-" + n + ".webp", bit: "sb-flake"}, race: {base: PEAK, dir: "", grow: n => PEAK + "sled/" + CHAPTERS[18].stops[n - 1].game + ".webp", bit: "sb-flake"}, summit: {base: PEAK, dir: "", grow: n => PEAK + "beacon/" + n + ".webp", bit: "sb-flake sb-spark"}, lights: {base: PEAK, dir: "", grow: n => PEAK + "tree/" + n + ".webp", bit: "sb-flake"}}, lookOf = n => LOOKS[CHAPTERS[n - 1]?.scene];
// The last page of the book, once every chapter is done.
const MEDALS = {[TOWN_LAST]: [FEST + "medal.webp", "Town Hero"], 14: [BAY + "medal.webp", "Harbor Hero"], 21: [PEAK + "medal.webp", "Mountain Hero"]};
const NEXT = {title: "The end, for now", text: "Three places, one golden line and every window lit. The train runs day and night, and we’ve saved your seats. Back home, one neighbor a day has a small favor to ask."};

// The scene the map owes the player: the open chapter's opening, or a finished chapter's ending. Automated browsers skip
// scenes unless the page has ?story, so tests of the map stay undisturbed.
export function sceneDue(state = roadState(), seen = readRoad().seen) {
  if (navigator.webdriver && !new URLSearchParams(location.search).has("story")) return "";
  const ended = state.chapters.find(c => c.complete && STORIES[c.n]?.end && !seen[c.n + "b"]), now = state.current;
  return ended ? ended.n + "b" : !now.complete && STORIES[now.n]?.open && !seen[now.n + "a"] ? now.n + "a" : "";
}

const CSS = `.sb{position:fixed;inset:0;z-index:2147482500;display:grid;place-items:center;box-sizing:border-box;padding:calc(env(safe-area-inset-top) + 14px) 14px calc(env(safe-area-inset-bottom) + 14px);background:radial-gradient(circle at 50% 42%,#1d2c6699,#0a0f2bd9);font-family:'DM Sans',system-ui,sans-serif;animation:sb-in .3s ease-out both}
.sb *{box-sizing:border-box}.sb.is-out{animation:sb-in .22s ease-in reverse forwards}
.sb-card:focus{outline:none}.sb-card{position:relative;display:flex;flex-direction:column;width:min(100%,460px);max-height:100%;overflow:hidden;border:4px solid #fff;border-radius:30px;background:linear-gradient(180deg,#fffdf6,#ffeccb);box-shadow:inset 0 -6px 0 #e8b86a,0 18px 44px #000a;color:#4a2c0c;animation:sb-pop .5s cubic-bezier(.3,1.5,.5,1) both}
html.dark-mode .sb-card{border-color:#ffffff59;background:linear-gradient(180deg,#3d3656,#29233a);box-shadow:inset 0 -6px 0 #15111f,0 18px 44px #000c;color:#fff1da}
.sb-stage{position:relative;height:min(46vh,280px);flex:none;overflow:hidden;background:#bcd6f5 50% 50%/auto 178% no-repeat;border-radius:26px 26px 0 0}
.sb-stage::after{content:"";position:absolute;inset:0;box-shadow:inset 0 -26px 30px -16px #1d2c6640;pointer-events:none}
.sb-cast{position:absolute;isolation:isolate;inset:auto 0 0;display:flex;align-items:flex-end;justify-content:center;padding:0 10px 12px}
.sb-cast img{position:relative;width:auto;height:min(30vh,176px);max-width:40%;margin:0 -8px;object-fit:contain;object-position:50% 100%;filter:drop-shadow(0 8px 7px #1c264d66);animation:sb-hop .55s cubic-bezier(.3,1.6,.5,1) both}.sb-cast img:nth-child(2){animation-delay:.12s;z-index:1}.sb-cast img:nth-child(3){animation-delay:.24s}.sb-cast img[src*=snowman]{height:min(37vh,226px);z-index:0}
.sb-flake{position:absolute;top:-12px;border-radius:50%;background:#fff;opacity:.9;filter:blur(.4px);animation:sb-fall linear infinite}
.sb-spark.sb-spark{background:radial-gradient(circle,#fffdf0 20%,#ffd257 45%,#ffd25700 70%);filter:none}.sb-petal.sb-petal{border-radius:80% 10% 80% 40%;background:linear-gradient(135deg,#fff,#ff9cc4);filter:none}.sb-cast img:is([src*="/bed-"],[src*="/float-"],[src*="/stage-"]){height:min(34vh,206px);max-width:46%;margin:0 -14px}.sb-book .sb-cast img:is([src*="/bed-"],[src*="/float-"],[src*="/stage-"]){height:min(19vh,130px)}.sb-confetti.sb-confetti{border-radius:2px;background:#ff5a7a;filter:none}.sb-confetti:nth-child(3n){background:#ffd23a}.sb-confetti:nth-child(3n+1){background:#4ac8ff}.sb-stage.is-fog::before{content:"";position:absolute;inset:0;background:radial-gradient(60% 40% at 20% 30%,#fff,#fff0),radial-gradient(60% 36% at 80% 46%,#fffffff2,#fff0),linear-gradient(#e6eef8f2,#f3f7fce0 55%,#f3f7fc8c)}html.dark-mode .sb-stage.is-fog::before{background:radial-gradient(60% 40% at 20% 30%,#9fb0da,#9fb0da00),radial-gradient(60% 36% at 80% 46%,#93a5d2e6,#93a5d200),linear-gradient(#5c6c9cf2,#6f80b0e0 55%,#6f80b08c)}.sb-mist.sb-mist{width:120px!important;height:64px!important;margin-left:-60px;background:radial-gradient(closest-side,#fffffff2,#ffffff00);filter:none;animation-name:sb-drift;top:auto;bottom:10%}.sb-mist:nth-child(even){bottom:42%}.sb-cast img[src*="/boats/"]{height:min(26vh,150px);max-width:46%}.sb-tide.sb-tide{background:radial-gradient(circle,#f0ffff 20%,#4fe3ff 45%,#4fe3ff00 70%)}.sb-cast img:is([src*="/ship/"],[src*="/arch/"],[src*="/mountain"]){height:min(33vh,206px);max-width:50%;margin:0 -12px}.sb-book .sb-cast img:is([src*="/ship/"],[src*="/arch/"]){height:min(19vh,128px)}.sb-cast img:is([src*="/lighthouse/"],[src*="/bell"]){height:min(35vh,222px);max-width:44%}.sb-cast img[src*="/stalls/"]{height:min(27vh,160px);max-width:46%}.sb-book .sb-cast img:is([src*="/lighthouse/"],[src*="/bell"]){height:min(20vh,136px)}.sb-cast img[src*="penguin-family"]{height:min(33vh,196px);max-width:52%}.sb-cast img[src*="/thumb/"]{height:min(33vh,196px)}.sb-cast img[src*="/medal"]{height:min(36vh,220px);max-width:62%;margin:0 0 6px}.sb-cast img[src*="/closet/"]{height:auto;width:46%;max-width:none;margin:0 4px 40px}.sb-cast img[src*="/train"]{height:min(32vh,196px);max-width:64%;margin:0 -22px;z-index:-1;animation:sb-train 1.7s cubic-bezier(.2,.75,.3,1) both}.sb-cast .nt-dress.nt-dress{width:min(30vh,176px,36vw)!important;height:min(30vh,176px,36vw)!important;flex:none;margin:0 -8px}.sb-book .sb-cast .nt-dress.nt-dress{width:min(17vh,112px)!important;height:min(17vh,112px)!important}.sb-cast .nt-dress>img{max-width:none!important;margin:0!important;object-position:50% 50%!important;animation:none!important;filter:none!important}.sb-medal{display:block;width:132px;height:132px;margin:12px auto 0;object-fit:contain;filter:drop-shadow(0 6px 8px #2a1a0a4d)}
.sb-body{padding:16px 20px 22px;text-align:center;overflow:auto}
.sb-kick{margin:0;font:800 .74rem/1.2 'DM Sans',system-ui,sans-serif;letter-spacing:.12em;text-transform:uppercase;color:#b0501e}html.dark-mode .sb-kick{color:#ffb978}
.sb h2{margin:3px 0 8px;font:400 clamp(1.6rem,7vw,2.1rem)/1.05 'Lilita One',Outfit,system-ui,sans-serif}
.sb-text{min-height:4.4em;margin:0 0 14px;font:700 1.04rem/1.45 'DM Sans',system-ui,sans-serif}
.sb-row{display:flex;gap:10px;justify-content:center}.sb-row .nt-candy{flex:0 1 240px;min-height:54px!important;font-size:1.15rem!important}
.sb-dots{display:flex;gap:7px;justify-content:center;margin:0 0 12px}.sb-dots i{width:9px;height:9px;border-radius:50%;background:#dcc49a}.sb-dots i.on{background:#f07a1a}html.dark-mode .sb-dots i{background:#5a5070}html.dark-mode .sb-dots i.on{background:#ffb347}
.sb-x{position:absolute;right:10px;top:10px;z-index:3;width:44px;height:44px;border:3px solid #fff;border-radius:50%;background:#4a2c0ccc;color:#fff;font:800 1.15rem/1 'DM Sans',system-ui,sans-serif;cursor:pointer}
.sb-book .sb-card{width:min(100%,520px)}.sb-book .sb-stage{height:min(22vh,150px)}.sb-book .sb-cast img{height:min(17vh,112px)}.sb-book .sb-cast img[src*=snowman]{height:min(20vh,136px)}
.sb-book .sb-body{padding:12px 16px 20px}.sb-book .sb-text{min-height:0;margin-bottom:12px;font-size:.96rem}
.sb.is-lights .sb-card{width:min(100%,760px)}.sb-lights.sb-stage{height:auto;aspect-ratio:1200/640;max-height:62vh;background:#0b1748}.sb-lights :is(img,canvas){position:absolute;inset:0;width:100%;height:100%;object-fit:cover}.sb-cast img[src*=hat-bobble]{height:min(17vh,112px);max-width:32%;margin:0 -2px}.sb-cast img[src*=long-table]{max-width:94%;height:auto;max-height:34vh}.sb-cast img[src*='/tree/']{height:min(38vh,236px)}.sb-book .sb-cast img[src*='/tree/']{height:min(20vh,138px)}
@media (max-height:600px){.sb-scene .sb-stage:not(.sb-lights){height:27vh}.sb-scene .sb-stage:not(.sb-lights) .sb-cast.sb-cast img{height:23vh}}
.sb-nav{display:flex;align-items:center;justify-content:space-between;gap:8px}.sb-nav>div{min-width:0}.sb-nav h2{margin:2px 0 6px}.sb-nav button{flex:none;width:46px;height:46px;border:3px solid #fff;border-radius:50%;background:linear-gradient(180deg,#7fd8ff,#2f8dff);box-shadow:inset 0 -4px 0 #1b62c4,0 3px 8px #0003;color:#fff;font:800 1.3rem/1 'DM Sans',system-ui,sans-serif;cursor:pointer}.sb-nav button:disabled{visibility:hidden}
.sb-list{margin:0;padding:0;list-style:none;text-align:left}.sb-list a{display:flex;align-items:center;gap:10px;min-height:60px;margin:0 0 7px;padding:6px 12px 6px 8px;border-radius:18px;background:#fff;box-shadow:inset 0 -3px 0 #f0dcb4;color:inherit;text-decoration:none}html.dark-mode .sb-list a{background:#ffffff14;box-shadow:none}
.sb-list img{width:48px;height:48px;object-fit:contain;flex:none}.sb-list span{flex:1;min-width:0;font:700 .93rem/1.3 'DM Sans',system-ui,sans-serif}.sb-list small{display:block;font:600 .8rem/1.35 'DM Sans',system-ui,sans-serif;color:#7d5426}html.dark-mode .sb-list small{color:#dccbb6}
.sb-list .sb-steep{display:block;margin-top:5px;padding-top:5px;border-top:2px dashed #ecd8b4;color:#1c5db0;font:inherit}.sb-steep i{font:400 .86rem/1 'Lilita One',system-ui,sans-serif;padding:2px 8px 3px;margin-right:2px;border-radius:99px;background:#2a72cc;color:#fff}html.dark-mode .sb-list .sb-steep{color:#a9d2ff;border-color:#ffffff2e}.sb-list .sb-two{flex:none;display:grid;gap:8px}.sb-list em.steep{background:#cfe6ff;color:#0d3f80}.sb-list em{flex:none;min-width:40px;padding:6px 8px;border-radius:999px;background:#ffe3a6;color:#5a3a06;font:400 .95rem/1 'Lilita One',system-ui,sans-serif;text-align:center}.sb-list .done em{background:linear-gradient(180deg,#8ef06a,#2fbf4a);color:#0b3d17}
.sb-end{display:block;width:100%;height:auto;margin:14px 0 0;border:3px solid #fff;border-radius:18px}.sb-prize{margin:10px 0 0;font:700 .9rem/1.4 'DM Sans',system-ui,sans-serif;color:#7d4a16}html.dark-mode .sb-prize{color:#ffcf9a}
@keyframes sb-in{from{opacity:0}}@keyframes sb-pop{0%{transform:scale(.6) translateY(40px);opacity:0}100%{transform:none;opacity:1}}@keyframes sb-hop{0%{transform:translateY(120%)}70%{transform:translateY(-10px)}100%{transform:none}}@keyframes sb-train{from{transform:translateX(130%)}}@keyframes sb-drift{0%{transform:translateX(-160px);opacity:0}30%,70%{opacity:.8}100%{transform:translateX(200px);opacity:0}}@keyframes sb-fall{to{transform:translate(26px,330px)}}
html[data-portfolio-motion=reduce] .sb,html[data-portfolio-motion=reduce] .sb *{animation:none!important}html[data-portfolio-motion=reduce] .sb-flake{display:none}`;

const dark = () => document.documentElement.classList.contains("dark-mode");
// The picture at the top of a page: the town's backdrop (in that chapter's season from chapter 4) with the cast standing in it.
const stage = (n, cast, fog) => `<div class="sb-stage${fog ? " is-fog" : ""}" style="background-image:url('${lookOf(n)?.base || "/images/town/"}${(dark() && lookOf(n)?.night) || lookOf(n)?.dir || ""}backdrop-wide-${dark() ? "night" : "day"}.webp')" aria-hidden="true">${lookOf(n) ? Array.from({length: lookOf(n).dir === "snow/" ? 26 : 12}, (_, i) => { const r = k => (Math.sin(i * 91.7 + k * 37.3) * 43758.5 % 1 + 1) % 1, s = (lookOf(n).dir === "snow/" ? 3 : 7) + r(1) * 6; return `<i class="${lookOf(n).bit}" style="left:${(r(2) * 100).toFixed(1)}%;width:${s.toFixed(1)}px;height:${s.toFixed(1)}px;animation-duration:${(4 + r(3) * 5).toFixed(1)}s;animation-delay:-${(r(4) * 9).toFixed(1)}s"></i>`; }).join("") : ""}<div class="sb-cast">${cast.map(src => `<img src="${src}" alt="">`).join("")}</div></div>`;

// The last page of the story: Gary's painting of all three lights, and the golden line (public/golden-line.js) reaching from the summit to the harbor
// and on to the town, then a few quiet fireworks over each. A still picture when motion is reduced.
const LIGHTS = `<div class="sb-stage sb-lights" aria-hidden="true"><img src="${PEAK}three-lights.webp" alt=""><canvas width="1200" height="640"></canvas></div>`, THREE = [[280, 206], [645, 351], [981, 283]];
async function shineLights(box) {
  const {goldenLine} = await import("./golden-line.js"), cv = box.querySelector("canvas"), c = cv.getContext("2d"), still = document.documentElement.dataset.portfolioMotion === "reduce", t0 = performance.now(), r = k => (Math.sin(k * 91.7 + 5.1) * 43758.5 % 1 + 1) % 1;
  const draw = now => {
    if (!box.isConnected) return; const t = (now - t0) / 1000, u = Math.max(0, Math.min(1, (t - .9) / 3.6)), grow = still ? 1 : u * u * (3 - 2 * u); c.clearRect(0, 0, 1200, 640); if (grow > 0) goldenLine(c, THREE, still ? 0 : t, 1.5, {grow});
    if (!still && t > 5) { c.save(); c.globalCompositeOperation = "lighter"; for (let j = 0; j < 3; j++) { const p = (t - 5) / 2.6 + j / 3, n = Math.floor(p), a = (p - n) * 2.6; if (n < 0 || a > 1.5) continue; const [bx, by] = THREE[(n + j) % 3], x = bx + (r(n * 3 + j) - .5) * 170, y = by - 110 - r(n * 7 + j) * 60, col = ["255,206,96", "255,120,130", "120,220,255", "190,150,255"][Math.floor(r(n + j * 5) * 4)], R = 52 * (1 - Math.exp(-a * 3)); for (let i = 0; i < 20; i++) { const an = i / 20 * Math.PI * 2, px = x + Math.cos(an) * R, py = y + Math.sin(an) * R + 18 * a * a, g = c.createRadialGradient(px, py, 0, px, py, 7); g.addColorStop(0, `rgba(255,250,230,${1 - a / 1.5})`); g.addColorStop(.35, `rgba(${col},${(1 - a / 1.5) * .7})`); g.addColorStop(1, `rgba(${col},0)`); c.fillStyle = g; c.fillRect(px - 7, py - 7, 14, 14); } } c.restore(); }
    if (!still) requestAnimationFrame(draw);
  }; draw(still ? t0 : performance.now());
}

// Opens a full-screen layer that keeps keyboard focus inside and gives it back when closed. Returns {el, close}.
function layer(cls, label, onClose) {
  const back = document.activeElement, el = document.createElement("div"), style = document.createElement("style"); style.textContent = CSS; document.head.append(style);
  el.className = "sb " + cls; el.setAttribute("role", "dialog"); el.setAttribute("aria-modal", "true"); el.setAttribute("aria-label", label); document.body.append(el);
  const key = e => { if (e.key === "Escape") close(); if (e.key !== "Tab") return; const f = [...el.querySelectorAll("a[href],button:not(:disabled)")], a = f[0], z = f[f.length - 1]; if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); } };
  let shut = false; const close = () => { if (shut) return; shut = true; removeEventListener("keydown", key); el.classList.add("is-out"); setTimeout(() => { el.remove(); style.remove(); }, 230); back?.focus?.({preventScroll: true}); onClose?.(); };
  addEventListener("keydown", key); return {el, close};
}

// Plays a scene and marks it shown (when it ends or is closed). Resolves once the town is back in view.
export function playScene(id) {
  const n = parseInt(id, 10), end = id.endsWith("b"), pages = STORIES[n]?.[end ? "end" : "open"], ch = CHAPTERS.find(c => c.n === n), J = window.NTJuice; if (!pages || document.querySelector(".sb:not(.is-out)")) return Promise.resolve(false);
  return new Promise(done => {
    let i = 0; const {el, close} = layer("sb-scene", `Chapter ${n}: ${ch.title}`, () => { const r = readRoad(); r.seen[id] = 1; writeRoad(r); done(true); });
    const show = () => {
      const p = pages[i], last = i === pages.length - 1;
      el.innerHTML = `<div class="sb-card" tabindex="-1">${p.lights ? LIGHTS : stage(n, p.on, n === 8 && !end)}<button class="sb-x" type="button" aria-label="Skip the story">✕</button><div class="sb-body"><p class="sb-kick">Chapter ${n}${end ? " · the end" : ""}</p><h2>${p.title}</h2><p class="sb-text" aria-live="polite">${p.text}</p><div class="sb-dots" aria-hidden="true">${pages.map((_, k) => `<i class="${k === i ? "on" : ""}"></i>`).join("")}</div><div class="sb-row"><button class="nt-candy ${last ? "green" : "blue"}" type="button" id="sb-next">${last ? end ? "Hooray!" : "Let’s go!" : "Next"}</button></div></div></div>`;
      if (i) el.querySelector(".sb-card").style.animation = "none"; el.classList.toggle("is-lights", !!p.lights); if (p.lights) shineLights(el.querySelector(".sb-lights"));
      el.querySelector(".sb-x").onclick = close; const next = el.querySelector("#sb-next"); next.onclick = () => { if (last) return close(); i++; show(); }; (i ? next : el.querySelector(".sb-card")).focus({preventScroll: true});
      J?.play?.(i ? "flip" : end ? "win" : "shine"); if (end && !i) setTimeout(() => J?.burst?.({x: innerWidth / 2, y: innerHeight * .3}, {big: true, count: 22, size: 11}), 450);
    };
    show();
  });
}

// The chapter book, opened from the banner over the town: turn back through the chapters, see every goal and its count, and
// tap a stop to play it.
export function openBook() {
  if (document.querySelector(".sb")) return; const state = roadState(), pages = state.chapters.slice(0, state.chapters.indexOf(state.current) + 1); let at = pages.length - 1;
  const {el, close} = layer("sb-book", "The story so far");
  const show = turn => {
    const ch = pages[at], s = STORIES[ch.n], grown = lookOf(ch.n)?.grow && ch.done ? [lookOf(ch.n).grow(ch.complete ? ch.stops.length : ch.done)] : [], left = ch.stops.length - ch.done;
    el.innerHTML = `<div class="sb-card">${stage(ch.n, [PUP + "mack-explain.webp", ...grown, PUP + "pooch-explain.webp"])}<button class="sb-x" type="button" aria-label="Close the book">✕</button><div class="sb-body"><div class="sb-nav"><button type="button" id="sb-prev" aria-label="Chapter before"${at ? "" : " disabled"}>‹</button><div><p class="sb-kick">Chapter ${ch.n} · ${ch.complete ? left ? `complete, ${left} bonus ${left === 1 ? "stop" : "stops"} left` : "every stop done" : `${ch.done} of ${CHAPTER_STOPS} stops`}</p><h2>${ch.title}</h2></div><button type="button" id="sb-fwd" aria-label="Next chapter"${at < pages.length - 1 ? "" : " disabled"}>›</button></div><p class="sb-text">${s.tale}</p>
<ul class="sb-list">${ch.stops.map(st => { const who = neighbors(ch)[st.game], said = st.done && (SAYS[ch.n] || SAYS_THREE[ch.n])?.[st.game], up = !st.done && st.steep; return `<li class="${st.done ? "done" : ""}"><a href="${stopHref(st)}" aria-label="${GAME_NAMES[st.game]}: ${st.done ? st.how + ". Done" : up ? goalText(st) : st.text + ". " + (st.need > 1 ? `${st.count} of ${st.need}` : "Not done yet")}"><img src="${who.img}" alt=""><span>${st.how}<small>${said ? `“${said}”` : who.name}</small>${up ? `<b class="sb-steep"><i>Steep path</i> ${up.text}</b>` : ""}</span>${up ? `<span class="sb-two"><em>${st.count}/${st.need}</em><em class="steep">${up.count}/${up.need}</em></span>` : `<em>${st.done ? "✓" : `${st.count}/${st.need}`}</em>`}</a></li>`; }).join("")}</ul>
<p class="sb-prize">${ch.complete ? `Won: ${ch.prize}.${left ? ` The ${left === 1 ? "last stop still pays" : "last stops still pay"} biscuits, whenever you like.` : ""}` : `Each stop pays ${STOP_TREATS} biscuits${ch.stops.some(s => s.steep) ? `, or ${STEEP_TREATS} by the steep path. Both paths count at once` : ""}. Finish any ${CHAPTER_STOPS} of the ${ch.stops.length} for ${CHAPTER_TREATS} more and a prize: ${ch.prize.charAt(0).toLowerCase() + ch.prize.slice(1)}.`}</p>${ch.complete && MEDALS[ch.n] ? `<img class="sb-medal" src="${MEDALS[ch.n][0]}" alt="Your ${MEDALS[ch.n][1]} medal">` : ""}${ch.complete && ch.n === CHAPTERS.length ? `<img class="sb-end" src="${PEAK}three-lights.webp" alt="The mountain, the harbor and the home town, all lit up at night"><p class="sb-prize"><b>${NEXT.title}.</b> ${NEXT.text} And one neighbor a day back in the home town asks for a small favor.${favorToday()?.total ? ` Favors done so far: ${favorToday().total}.` : ""}</p>` : ""}</div></div>`;
    if (turn) { el.querySelector(".sb-card").style.animation = "none"; window.NTJuice?.play?.("flip"); }
    el.querySelector(".sb-x").onclick = close; el.querySelector("#sb-prev").onclick = () => { at--; show(true); el.querySelector(at ? "#sb-prev" : "#sb-fwd").focus(); }; el.querySelector("#sb-fwd").onclick = () => { at++; show(true); el.querySelector(at < pages.length - 1 ? "#sb-fwd" : "#sb-prev").focus(); };
    if (!turn) el.querySelector(".sb-x").focus({preventScroll: true});
  };
  el.addEventListener("click", e => { if (e.target === el) close(); }); show(false);
}

// Story three, Kettle Peak (home story chapters 15 on, design/mountain-story.md): its pages and what its neighbors say when their stop is
// cleared. Fetched only by the story book (public/story.js) and by the celebration in the games (public/stop-cleared.js) once somebody is there.
import {neighbors} from "./story-lines.js";

const PUP = "/images/companions/", PEAK = "/images/mountain/", BAY = "/images/harbor/", FEST = "/images/town/festival/", EMBER = PEAK + "pals/ember.webp", M = neighbors({place: "mountain"});
export const TALES_THREE = {
  15: {tale: "The train climbs into deep, quiet snow. A whole village is asleep under it, and only Bo stayed up to keep the kettle on. Every stop digs out a house and wakes a neighbor.",
    open: [
      {title: "End of the line", text: "The train puffs up, and up, and stops where the snow is as high as the windows. There’s no village here. There’s just a lot of round white hills.", on: [PUP + "mack-explain.webp", FEST + "train.webp", PUP + "pooch-explain.webp"]},
      {title: "Oh! Visitors!", text: "One hill has a door in it, and the door flies open. “You’re here!” says Bo. “You’re really here! Sit, sit. I’ve poured the tea. I’ve poured it every day.”", on: [M.rescue.img, PEAK + "thumb/rescue-on.webp"]},
      {title: "Eleven winters", text: "“One night the light on the summit went out,” says Bo. “Nobody could find us after that. So everybody went to bed until somebody came to visit.”", on: [M.rescue.img, PUP + "pooch-explain.webp"]},
      {title: "Somebody came", text: "Pooch looks at the hills. The hills have chimneys. “Those are houses!” Every stop you clear digs one out and wakes whoever is inside.", on: [PEAK + "thumb/tycoon2-off.webp", PUP + "pooch-cheer.webp", PEAK + "thumb/match-off.webp"]},
      {title: "Two ways up", text: "Every stop on the mountain has a gentle path and a steep one. Take whichever you like, both count at once. The steep path is shorter, trickier, and pays 25 biscuits.", on: [PUP + "mack-explain.webp", M.tinker.img, PUP + "pooch-explain.webp"]}
    ],
    end: [
      {title: "Good morning, everybody", text: "Smoke curls up from every chimney. There’s yawning, and stretching, and one very large moose stuck in one very small door. Bo is crying into the teapot.", on: [M.rescue.img, M.tycoon2.img, M.match.img]},
      {title: "Eleven years of tea", text: "“You kept it warm all this time?” says Suki. “Somebody had to,” says Bo. Everyone has a cup. Then everyone has another cup. There’s a lot of tea.", on: [M.starlight.img, M.rescue.img, M.flow.img]},
      {title: "What happened up there?", text: "Mack looks up at the dark summit. “Why did the light go out?” Nobody knows. “We’d go and see,” says Rolf, “but the cable car is a bit broken.” Rolf looks away. “A bit eaten.”", on: [PUP + "mack-explain.webp", M.tinker.img, PUP + "pooch-explain.webp"]}
    ]},
  16: {tale: "The rope still runs up the mountain, but the station fell down years ago. Rolf only ate two of the bolts. Every stop puts another part of it back.",
    open: [
      {title: "A bit eaten", text: "Rolf leads the way to one old stone step in the snow. “This is the cable car station,” says Rolf. “It was here when I went to bed. Most of it.”", on: [M.tinker.img, PEAK + "station/1.webp"]},
      {title: "The bolts", text: "“How many did you eat?” asks Magnus. “Two,” says Rolf. Everyone waits. “Two big ones.” Marta passes over a whole bucket of new bolts, and a biscuit to eat instead.", on: [M.tycoon2.img, M.tinker.img, M.flow.img]},
      {title: "Going up", text: "Each stop you clear puts back one more part of the station. When the big wheel turns, the little red cars can fly again. Gentle path or steep path, it’s up to you.", on: [PUP + "mack-explain.webp", PEAK + "station/5.webp", PUP + "pooch-explain.webp"]}
    ],
    end: [
      {title: "It’s turning!", text: "The wheel creaks, and groans, and goes round. A little red car wobbles off the ground and sails away over the rooftops. Rolf hasn’t eaten a single thing all day.", on: [PEAK + "cable-car.webp", M.tinker.img, PUP + "pooch-cheer.webp"]},
      {title: "All aboard", text: "Nib rides it first. At least, everyone thinks so. There’s a small patch of white on the seat, and it’s giggling.", on: [M.paws.img, PEAK + "station/8.webp", PUP + "mack-cheer.webp"]},
      {title: "What the car can see", text: "Pooch rides next, nose over the edge. “I can see the pond! It’s frozen all the way across!” Kiki drops all the knitting. “Does anybody still have skates?”", on: [PUP + "pooch-cheer.webp", PEAK + "cable-car.webp", M.match.img]},
      {title: "Did you hear that?", text: "That night the whole village is quiet. The kettle hums, and the wheel turns. And from somewhere under the ice comes a long, low, rumbly sort of sound. Zzzzz.", on: [M.rescue.img, PUP + "mack-explain.webp", M.tangle.img]}
    ]},
  17: {tale: "The pond is frozen and the skates are out. Every neighbor carves something in ice for the edge of it. There’s just one odd thing: the ice is humming.",
    open: [
      {title: "Skates on!", text: "By morning the whole village is standing round the pond. Magnus steps onto the ice, very carefully. Then Magnus is sitting on the ice, very suddenly.", on: [M.tycoon2.img, PEAK + "skate/moose.webp"]},
      {title: "It needs something", text: "“Every winter we carved ice,” says Kiki. “One each, all the way round.” Rolf is already chewing a snowball into a shape. It’s a cog. It’s always a cog.", on: [M.match.img, PEAK + "ice/tinker.webp", M.tinker.img]},
      {title: "Eight pieces of ice", text: "Each stop you clear adds that neighbor’s sculpture to the edge of the pond. And if the ice hums a little under your paws, well. Ice does that. Probably.", on: [PUP + "mack-explain.webp", PEAK + "ice/paws.webp", PUP + "pooch-explain.webp"]}
    ],
    end: [
      {title: "Round and round", text: "Eight sculptures shine all round the pond, and everybody skates. Bo glides past with a full cup of tea, and doesn’t spill a drop. “Eleven winters of practice!”", on: [PEAK + "skate/red-panda.webp", PEAK + "skate/yak.webp", PEAK + "skate/ermine.webp"]},
      {title: "Shh. Listen.", text: "The music stops, but the humming doesn’t. Pooch lies down with one ear on the ice. In. Out. In. Out. “It isn’t humming,” says Pooch. “It’s snoring.”", on: [PUP + "pooch-explain.webp", M.paws.img, PUP + "mack-explain.webp"]},
      {title: "Down there", text: "Everyone rubs a clear spot in the ice and looks in. Far below, in a warm little cave, somebody small and red is curled up fast asleep. Somebody with wings.", on: [M.flow.img, PEAK + "ember/quilt-0.webp", M.starlight.img]}
    ]},
  18: {tale: "It’s Ember, a very small dragon with a very big cold. No wonder nobody can wake up. Kiki has an idea, and it’s made of wool. Every stop adds a patch to the quilt.",
    open: [
      {title: "Who’s this?", text: "Rolf’s winch lifts the sleeper up, ever so gently, and sets it down in the middle of the ice. “That’s Ember!” says Bo. “I thought Ember had flown away!”", on: [M.tinker.img, PEAK + "ember/quilt-0.webp", M.rescue.img]},
      {title: "Achoo", text: "The little dragon sneezes, asleep, and one tiny spark goes pop. “That nose is freezing,” says Marta. “You can’t wake up from a cold like that. You have to warm up first.”", on: [M.flow.img, PEAK + "pals/ember-sneeze.webp"]},
      {title: "Kiki’s idea", text: "“A quilt,” says Kiki. “A big one. Everybody makes one square.” Everyone looks at Lumi, who has the wool. Lumi looks at Lumi. “Oh,” says Lumi. “It’s me. I’m the wool.”", on: [M.match.img, M.tangle.img]},
      {title: "One patch at a time", text: "Each stop you clear adds a square to Ember’s quilt. Eight squares should do it. Take the gentle path or the steep one, and try not to giggle at the snoring.", on: [PUP + "mack-explain.webp", PEAK + "ember/quilt-4.webp", PUP + "pooch-explain.webp"]}
    ],
    end: [
      {title: "One eye opens", text: "The last square goes on. The snoring stops. One amber eye opens, and then the other. “Hello,” says Ember. “Is it tomorrow?” It’s been quite a few tomorrows.", on: [PUP + "mack-cheer.webp", PEAK + "ember/quilt-8.webp", PUP + "pooch-cheer.webp"]},
      {title: "So that’s why", text: "“I light the lamp on the summit,” says Ember. “Every night. But I got a cold, and I sneezed, and I blew it out. I only lay down for a minute.” Bo gives Ember a very long hug.", on: [EMBER, M.rescue.img]},
      {title: "Up, up, up", text: "Kiki turns the leftover wool into a scarf, and off Ember goes, looping round the peaks and whooping. Then Ember flies back down, frowning. “Somebody locked the door.”", on: [PEAK + "ember/fly-1.webp", M.match.img]},
      {title: "The key", text: "Everybody looks at Magnus. Magnus looks at the ceiling. “It’s perfectly safe,” says Magnus. “It’s first prize in the great sled race. We just haven’t had one for a while.”", on: [EMBER, M.tycoon2.img, PUP + "pooch-cheer.webp"]}
    ]},
  19: {tale: "First prize in the great sled race is the key to the summit. Nobody has raced for eleven winters, so every stop puts one more neighbor on a sled.",
    open: [
      {title: "First prize", text: "Magnus brings out a velvet cushion. On it is a big brass key with a handle like a flame. “It’s for the winner,” says Magnus. “Rules are rules. I wrote them.”", on: [M.tycoon2.img, PEAK + "key.webp"]},
      {title: "Visitors!", text: "A whistle blows, and the train is full to the roof. Pip’s here, and Captain Bristle, and Bruno with a very large cake. “We heard there was a race,” says Bruno.", on: [FEST + "pip-cheer.webp", FEST + "train.webp", BAY + "pals/badger.webp"]},
      {title: "Eight sleds", text: "The sleds have been in the shed since the last race. Rolf has nibbled a few. Each stop you clear gets one waxed, fixed and parked at its neighbor’s door.", on: [M.tinker.img, PEAK + "sled/tinker.webp", PUP + "pooch-explain.webp"]}
    ],
    end: [
      {title: "Ready, steady", text: "Eight sleds wait at the top. Marta’s is a bath. Magnus barely fits. Suki has already dozed off. Ember takes a deep breath to blow the whistle, and everyone ducks.", on: [PEAK + "sled/flow.webp", PEAK + "pals/ember.webp", PEAK + "sled/tycoon2.webp"]},
      {title: "Downhill all the way", text: "Down they come! Past the cable car, past the pond, in a great cloud of snow. Lumi’s wool is caught on something. It’s caught on everybody.", on: [PEAK + "sled/tangle.webp", PEAK + "sled/paws.webp", PEAK + "sled/match.webp"]},
      {title: "And the winner is", text: "Suki, by a whisker. Suki wakes up. “Did I miss it?” Suki looks at the key, and then holds it out to you. “I think this one’s yours.”", on: [PEAK + "sled/starlight.webp", PEAK + "key.webp", PUP + "mack-cheer.webp"]},
      {title: "The top of the mountain", text: "The sun goes down early. It’s the longest night of the year. High up on the summit, there’s a small round door, and it’s got a flame on it.", on: [PUP + "mack-explain.webp", PEAK + "summit-door.webp", PUP + "pooch-explain.webp"]}
    ]},
  20: {tale: "Behind the summit door lies what’s left of the light that went out eleven winters ago. Every stop puts back a part of it, and it’s a very long night.",
    open: [
      {title: "Click", text: "The key turns. The little door creaks open, and a big heap of snow falls out. The snow says “Oof.” It’s Nib, who wanted to be first.", on: [PEAK + "key.webp", PEAK + "summit-door.webp", M.paws.img]},
      {title: "Oh dear", text: "Eleven winters of wind have been up here. The posts are down, the glass is gone, and all that’s still standing is a ring of old stones. Ember’s ears droop.", on: [PEAK + "beacon/1.webp", PEAK + "pals/ember.webp"]},
      {title: "Everybody carry something", text: "“We’ve got all night,” says Mack. “It’s the longest one there is.” Each stop you clear sends one more part up in the cable car and puts it back.", on: [PUP + "mack-explain.webp", PEAK + "beacon/4.webp", PUP + "pooch-explain.webp"]}
    ],
    end: [
      {title: "It’s ready", text: "The last bulb goes on. Everybody looks at the big golden bowl, and then everybody looks at Ember. “What if I sneeze again?” says Ember, very quietly.", on: [PEAK + "beacon/8.webp", PEAK + "pals/ember.webp"]},
      {title: "Then we’ll light it again", text: "“Then we’ll come up and light it again,” says Bo. “All of us. That’s how it works now.” Ember thinks about that. Ember takes a small, careful breath.", on: [M.rescue.img, PEAK + "pals/ember.webp", PUP + "pooch-explain.webp"]},
      {title: "Whoosh", text: "The fire jumps up gold and warm, and the light goes out over the village, over the clouds, and all the way down to the sea. Nobody says a word.", on: [PUP + "mack-cheer.webp", PEAK + "ember/fly-1.webp", PUP + "pooch-cheer.webp"]},
      {title: "Look! Down there!", text: "Far, far below, a tiny light turns, and stops, and blinks. Blink. Blink, blink. “That’s Wick!” shouts Pip. “That’s our lighthouse! It’s saying hello back!”", on: [BAY + "lighthouse/lit.webp", BAY + "pals/bat.webp", FEST + "pip-cheer.webp"]},
      {title: "One more thing to do", text: "“If they can see us,” says Kiki, “we should look nice.” Magnus knows where there’s a tree. It’s a big one. “It only just fits in the village,” says Magnus. “Like me.”", on: [M.match.img, PEAK + "tree/1.webp", M.tycoon2.img]}
    ]},
  21: {tale: "One tree, and three places to decorate it. The town brings biscuits, the harbor brings shells, and the mountain brings odd mittens. It’s the last chapter, and the brightest.",
    open: [
      {title: "The great tree", text: "It takes nine neighbors and a moose to stand it up. Bruno has flags from the town. Captain Bristle has a crate of shells. Kiki has forty mittens and no pairs.", on: [M.tycoon2.img, PEAK + "tree/1.webp", M.match.img]},
      {title: "Everybody’s here", text: "Olive and Suki are comparing telescopes. Gus has found the chips. Westley has found the warmest cushion in three places, and won’t be moving.", on: ["/match/art/cheer/owl.webp", M.starlight.img, BAY + "pals/gull.webp"]},
      {title: "Eight last stops", text: "Each stop you clear puts something new on the tree. The steep paths are as steep as they get now, but there’s no hurry. There’s cake, and nobody’s going anywhere.", on: [PUP + "mack-explain.webp", PEAK + "tree/5.webp", PUP + "pooch-explain.webp"]}
    ],
    end: [
      {title: "The star", text: "Ember flies the star up and sets it on the very top. The whole tree shines. Down on the ground, forty mittens clap, and not one of them matches.", on: [PEAK + "ember/fly-2.webp", PEAK + "tree/8.webp", PUP + "pooch-cheer.webp"]},
      {title: "A very long table", text: "Bo pours the tea. There are three cups. There are thirty cups. Bo has to go and find more cups. “This,” says Bo, “is what I was keeping it warm for.”", on: [PEAK + "long-table.webp"]},
      {title: "Mountain Hero", text: "“You lit a town,” says Magnus. “You found a harbor. You woke up a mountain.” Magnus has a medal, and has to stop talking for a minute. It’s for you.", on: [M.tycoon2.img, PEAK + "medal.webp"]},
      {title: "Kiki has been busy", text: "There’s a bobble hat each for Mack and Pooch, finished just in time. They match! Kiki looks at them for a long while. “I don’t know how that happened,” says Kiki.", on: ["/images/closet/hat-bobble.webp", M.match.img, "/images/closet/hat-bobble-ruby.webp"]},
      {title: "Three lights", text: "Later, when it’s quiet, Mack and Pooch climb up to the summit. One light on the mountain. One in the harbor. And far away, very small, the one they lit first. Home.", lights: true, on: []}
    ]}
};
export const SAYS_THREE = {15: {
  starlight: "I wasn’t asleep. I was studying the inside of my eyelids. The stars in there are terrible.",
  paws: "I’m right here. No, here. Left a bit. That’s a snowball. That’s also a snowball. Hello!",
  flow: "Hot water in every pipe! First bath in eleven winters. Please form a line. A long line.",
  match: "Somebody found my mittens! I have forty now, and not one of them matches. I’m so happy.",
  tinker: "Is it morning? Is there breakfast? Is anybody using that doorknob?",
  rescue: "Three cups! I need three cups! I’ve only ever needed one. Oh, this is the best day.",
  tangle: "I slept in my own wool and now I can’t find my feet. They were here in autumn.",
  tycoon2: "As mayor, I declare this village awake! As a moose, I’d like some help with this door."
}, 16: {
  starlight: "From up there I could nap a whole mile closer to the stars. For science.",
  paws: "I helped carry the planks. You didn’t see me? Nobody ever sees me. It’s a gift.",
  flow: "I’ve oiled the wheel with my best bath oil. It turns nicely. It smells of lavender.",
  match: "I’ve knitted a cozy for every car. They’re all different. That’s how you know they’re mine.",
  tinker: "Every bolt is in. I counted them. I looked at them for a while. Then I went home.",
  rescue: "I’ve put a blanket and a flask in each car. It’s a four minute ride, but you never know.",
  tangle: "They let me hold the rope! I’m part of the rope now. Please don’t start the wheel yet.",
  tycoon2: "The sign says four riders, or one moose. I’ve read it twice. I think it’s very fair."
}, 17: {
  starlight: "I carved the moon. I sat down to admire it, and that was about an hour ago.",
  paws: "I carved a paw. It’s mine, but bigger. Finally, something of mine that people can see.",
  flow: "It’s a fountain, and it doesn’t drip. I’ve never made one that doesn’t drip before.",
  match: "Two mittens, and they don’t match! I did it on purpose this time.",
  tinker: "It’s a cog. I only licked it twice. My tongue got stuck once. It was worth it.",
  rescue: "A teapot! I know, I know. But it’s the only one I own that stays cold.",
  tangle: "I carved a ball of wool. It’s the first one I’ve ever had that isn’t wrapped round me.",
  tycoon2: "They made it look like me. I said the antlers were too big. They measured. They weren’t."
}, 18: {
  starlight: "Mine’s the blue one, with stars. I tested it for naps first. Eleven times.",
  paws: "I did the red one. When I sat on it, somebody could see me. It was a bit much, honestly.",
  flow: "Teal, straight from the drying room. It’s still warm. Tuck it right under the chin.",
  match: "Pink, with a double stitch. I dropped one stitch and I’ve decided it’s a feature.",
  tinker: "Green. I made it with a machine. The machine is also green now. Don’t ask.",
  rescue: "Brown’s a cozy color. I put a biscuit in the corner, for later. Don’t tell Ember.",
  tangle: "The purple came right off my left side. I’m a bit drafty. It’s for a good cause.",
  tycoon2: "Gold, from my best curtains. The town hall can do without. That’s what being mayor is for."
}, 19: {
  starlight: "I’ve put a pillow on mine. If I nod off on the way down, just point me at the finish.",
  paws: "Mine’s bright red, so everyone will see me coming. Well. They’ll see a sled coming.",
  flow: "It’s a bath on runners. Why would I go down a mountain in anything else?",
  match: "One runner’s striped and one’s spotted. It only ever turns left. I’ve planned for that.",
  tinker: "It has a propeller. I haven’t eaten any of it. I’ve had one small look at a cog.",
  rescue: "Blankets, a kettle and a cake tin. It’s a three minute race, but you never know.",
  tangle: "I’m tied to the sled. I didn’t mean to be. I’m going to call it a seat belt.",
  tycoon2: "It fitted me when I was a calf. If I breathe in, it fits me now."
}, 20: {
  starlight: "The longest night of the year! I’ve waited for this. I’m going to be awake for all of it. Mostly.",
  paws: "I carried a whole post up there on my own. Ask anyone. No, nobody saw.",
  flow: "I’ve polished that bowl until I could see my whiskers in it. I’ve got very good whiskers.",
  match: "I tied the glass up in scarves for the ride. Not one crack! Well, one. It was there before.",
  tinker: "Four brass bands and thirty rivets, and I’m giving back all thirty. I want that written down.",
  rescue: "I took a flask up to the top. It’s a bit chilly for a kettle, but it’s got a lovely view.",
  tangle: "They asked for a string of bulbs. I had one on already. I’d wondered why I was glowing.",
  tycoon2: "I used to look up at that light from my window. I’ve kept the curtains open ever since."
}, 21: {
  starlight: "We need a star for the top. I know a few. I’ll ask which of them is free tonight.",
  paws: "There’s one white bauble near the bottom that sneezes. Leave it there. It’s happy.",
  flow: "I’ve watered the tree. I’ve also given it a warm bath. It’s never looked better.",
  match: "Every odd mitten I own is on that tree. It turns out they were a set all along.",
  tinker: "I’m not allowed within two sleds of the biscuits. That’s fair. I asked for three.",
  rescue: "I counted the cups. Then I counted the friends. We’re out of cups! Isn’t that wonderful?",
  tangle: "I walked round the tree once, and now it has a garland and I have a cold tummy.",
  tycoon2: "I had a speech. It was very long. Then I saw everybody’s faces. So: thank you."
}};

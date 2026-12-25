// Story three, Kettle Peak (home story chapters 15 on, design/mountain-story.md): its pages and what its neighbors say when their stop is
// cleared. Fetched only by the story book (public/story.js) and by the celebration in the games (public/stop-cleared.js) once somebody is there.
import {neighbors} from "./story-lines.js";

const PUP = "/images/companions/", PEAK = "/images/mountain/", BAY = "/images/harbor/", FEST = "/images/town/festival/", EMBER = PEAK + "pals/ember.webp", M = neighbors({place: "mountain"});
export const TALES_THREE = {
  15: {tale: "The train climbs into snow so deep that there’s a village under it. Everyone’s been asleep for eleven winters except Bo, who’s minding the kettle. Every stop wakes a neighbor.",
    open: [
      {title: "End of the line", text: "The train puffs up and up until the snow reaches the windows. “This must be the village,” says Mack. Pooch looks out at a lot of round white hills. “Must it?”", on: [PUP + "mack-explain.webp", FEST + "train.webp", PUP + "pooch-explain.webp"]},
      {title: "Oh! Visitors!", text: "A door flies open in one of the hills. “You’re here!” cries Bo. “Sit down, I’ve poured the tea! I pour it every day, just in case. Today I was right!”", on: [M.rescue.img, PEAK + "thumb/rescue-on.webp"]},
      {title: "Eleven winters", text: "“One night the summit light went out,” says Bo. “Nobody could find us, so everyone lay down for a quick nap. That was eleven winters ago.”", on: [M.rescue.img, PUP + "pooch-explain.webp"]},
      {title: "Somebody came", text: "Pooch looks at the hills. They all have chimneys. “Those are houses!” Every stop you clear digs one out and wakes whoever’s inside.", on: [PEAK + "thumb/tycoon2-off.webp", PUP + "pooch-cheer.webp", PEAK + "thumb/match-off.webp"]},
      {title: "Two ways up", text: "Every mountain stop has a gentle path and a steep one. Take whichever you like, both count at once. The steep path is shorter, trickier and pays 25 biscuits. Pooch votes steep.", on: [PUP + "mack-explain.webp", M.tinker.img, PUP + "pooch-explain.webp"]}
    ],
    end: [
      {title: "Good morning, everybody", text: "Smoke curls from every chimney. The village yawns, stretches and asks what year it is. Bo would love to say, but Bo’s busy crying into the teapot.", on: [M.rescue.img, M.tycoon2.img, M.match.img]},
      {title: "Eleven years of tea", text: "“You kept it warm all this time?” asks Suki. “Somebody had to,” says Bo. Everyone has a cup, then another. By the ninth, nobody’s ever going to sleep again.", on: [M.starlight.img, M.rescue.img, M.flow.img]},
      {title: "What happened up there?", text: "Mack looks up at the dark summit. “Why did the light go out?” Nobody knows. “We’d go and see,” says Rolf, “but the cable car’s a bit broken.” “How broken?” Rolf swallows. “A bit eaten.”", on: [PUP + "mack-explain.webp", M.tinker.img, PUP + "pooch-explain.webp"]}
    ]},
  16: {tale: "The rope still runs up the mountain, but the cable car station fell down years ago. Rolf swears it was only two bolts. Every stop puts another part back.",
    open: [
      {title: "A bit eaten", text: "Rolf leads everyone to one old stone step in the snow. “Here’s the cable car station.” “Where’s the rest of it?” asks Mack. “It was here at bedtime. I had a small snack.”", on: [M.tinker.img, PEAK + "station/1.webp"]},
      {title: "The bolts", text: "“How many did you eat?” asks Magnus. “Two,” says Rolf. Everyone waits. “Two buckets.” Marta brings more bolts, and a biscuit to keep Rolf busy.", on: [M.tycoon2.img, M.tinker.img, M.flow.img]},
      {title: "Going up", text: "Each stop you clear puts back another part of the station. Six will get the wheel turning and the little red cars flying again. Gentle path or steep, it’s up to you.", on: [PUP + "mack-explain.webp", PEAK + "station/5.webp", PUP + "pooch-explain.webp"]}
    ],
    end: [
      {title: "It’s turning!", text: "The wheel creaks, groans and goes round. A little red car wobbles into the air and sails off over the rooftops. “It’s beautiful,” sniffs Rolf. “And I didn’t eat any of it.”", on: [PEAK + "cable-car.webp", M.tinker.img, PUP + "pooch-cheer.webp"]},
      {title: "All aboard", text: "Nib takes the first ride. At least, everyone thinks so. There’s a white patch on the seat, asking to go again.", on: [M.paws.img, PEAK + "station/8.webp", PUP + "mack-cheer.webp"]},
      {title: "What the car can see", text: "Pooch rides next, nose over the edge. “The pond’s frozen all the way across!” Kiki drops eleven winters of knitting. “Does anybody still have skates?”", on: [PUP + "pooch-cheer.webp", PEAK + "cable-car.webp", M.match.img]},
      {title: "Did you hear that?", text: "That night the village is quiet. Then a long, low rumble comes from somewhere under the ice. Zzzzz. Everybody looks at Suki. “I’m awake!” says Suki. Zzzzz.", on: [M.rescue.img, PUP + "mack-explain.webp", M.tangle.img]}
    ]},
  17: {tale: "The pond is frozen and the skates are out. Every neighbor carves something in ice for the edge. The ice is humming, and nobody likes to mention it.",
    open: [
      {title: "Skates on!", text: "The whole village gathers round the pond. Magnus steps onto the ice with great dignity. “It’s perfectly safe,” says Magnus, now sitting on it.", on: [M.tycoon2.img, PEAK + "skate/moose.webp"]},
      {title: "It needs something", text: "“Every winter we carved ice for the pond,” says Kiki. “One each.” Rolf is already nibbling a snowball into shape. “Is it a cog?” asks Mack. It’s always a cog.", on: [M.match.img, PEAK + "ice/tinker.webp", M.tinker.img]},
      {title: "Eight pieces of ice", text: "Each stop you clear adds that neighbor’s sculpture to the pond. “Is the ice humming?” asks Pooch. “Ice does that,” says Magnus, walking a little faster.", on: [PUP + "mack-explain.webp", PEAK + "ice/paws.webp", PUP + "pooch-explain.webp"]}
    ],
    end: [
      {title: "Round and round", text: "The sculptures sparkle and everybody skates. Bo glides past with a full cup of tea and doesn’t spill a drop. “I’ve had eleven winters with nobody to bump into!”", on: [PEAK + "skate/red-panda.webp", PEAK + "skate/yak.webp", PEAK + "skate/ermine.webp"]},
      {title: "Shh. Listen.", text: "The music stops, but the humming doesn’t. Pooch puts one ear to the ice. “That isn’t humming. That’s snoring.” Everybody looks at Suki again. “Oh, come on,” says Suki.", on: [PUP + "pooch-explain.webp", M.paws.img, PUP + "mack-explain.webp"]},
      {title: "Down there", text: "Everyone rubs a clear spot in the ice. Far below, in a warm little cave, somebody small and red is asleep. “Are those wings?” whispers Nib. They’re definitely wings.", on: [M.flow.img, PEAK + "ember/quilt-0.webp", M.starlight.img]}
    ]},
  18: {tale: "It’s Ember, a very small dragon with a very big cold. Kiki’s cure is a quilt, so everyone is being very nice to Lumi, who has the wool. Every stop adds a patch.",
    open: [
      {title: "Who’s this?", text: "Rolf’s winch lifts the sleeper up, ever so gently, and sets it down on the ice. “That’s Ember!” cries Bo. “I thought Ember had flown away! I’ve been saving a cup.”", on: [M.tinker.img, PEAK + "ember/quilt-0.webp", M.rescue.img]},
      {title: "Achoo", text: "The little dragon sneezes, asleep, and one tiny spark goes pop. Marta feels Ember’s nose. “Freezing! You can’t wake up a dragon until you’ve warmed up the boiler.”", on: [M.flow.img, PEAK + "pals/ember-sneeze.webp"]},
      {title: "Kiki’s idea", text: "“We’ll make a quilt,” says Kiki. “One square each. All we need is wool.” Everyone looks at Lumi. Lumi looks behind Lumi. “Oh,” says Lumi. “I’m the wool.”", on: [M.match.img, M.tangle.img]},
      {title: "One patch at a time", text: "Each stop you clear adds a square to Ember’s quilt. Six will tuck in a small dragon, and eight will cover the tail. Gentle path or steep, please tiptoe.", on: [PUP + "mack-explain.webp", PEAK + "ember/quilt-4.webp", PUP + "pooch-explain.webp"]}
    ],
    end: [
      {title: "One eye opens", text: "The last square goes on and the snoring stops. One amber eye opens, then the other. “Is it tomorrow?” asks Ember. “It’s one of them,” says Magnus.", on: [PUP + "mack-cheer.webp", PEAK + "ember/quilt-8.webp", PUP + "pooch-cheer.webp"]},
      {title: "So that’s why", text: "“I light the lamp on the summit,” says Ember. “Then I caught a cold, sneezed and blew it out. I only lay down for a minute.” “So did we,” says everyone. Bo gives Ember a very long hug.", on: [EMBER, M.rescue.img]},
      {title: "Up, up, up", text: "Kiki turns the leftover wool into a scarf, and Ember goes looping round the peaks, whooping all the way. A minute later, Ember’s back. “Who locked my door?”", on: [PEAK + "ember/fly-1.webp", M.match.img]},
      {title: "The key", text: "Everybody looks at Magnus. “The key’s perfectly safe,” says Magnus. “It’s first prize in the great sled race.” “When’s the race?” asks Mack. “We’re running about eleven years late.”", on: [EMBER, M.tycoon2.img, PUP + "pooch-cheer.webp"]}
    ]},
  19: {tale: "The key to the summit is first prize in the great sled race, so there’ll have to be a great sled race. Every stop puts another neighbor on a sled.",
    open: [
      {title: "First prize", text: "Magnus brings out a big brass key on a velvet cushion. “Could we just borrow it?” asks Mack. “There are rules!” says Magnus. “I wrote them myself. Some of them rhyme.”", on: [M.tycoon2.img, PEAK + "key.webp"]},
      {title: "Visitors!", text: "The train pulls in, full to the roof. Out come Pip, Captain Bristle and Bruno with a very large cake. “We heard there was a race. We brought cheering.”", on: [FEST + "pip-cheer.webp", FEST + "train.webp", BAY + "pals/badger.webp"]},
      {title: "Eight sleds", text: "The sleds have been in the shed since the last race. Now and then, so has Rolf. Each stop you clear gets one fixed, waxed and parked at its neighbor’s door.", on: [M.tinker.img, PEAK + "sled/tinker.webp", PUP + "pooch-explain.webp"]}
    ],
    end: [
      {title: "Ready, steady", text: "Eight sleds line up at the top. Marta’s is a bath, and Magnus’s is somewhere under Magnus. Suki’s already asleep. Ember takes a deep breath to blow the whistle. Everyone ducks.", on: [PEAK + "sled/flow.webp", PEAK + "pals/ember.webp", PEAK + "sled/tycoon2.webp"]},
      {title: "Downhill all the way", text: "They fly past the cable car and the pond. Lumi’s wool catches on Kiki, who catches on Bo. By halfway down, it’s one very long sled.", on: [PEAK + "sled/tangle.webp", PEAK + "sled/paws.webp", PEAK + "sled/match.webp"]},
      {title: "And the winner is", text: "Suki, by a whisker! “Did I miss it?” asks Suki, waking up. Suki holds the key out to you. “You go. It looks like a lot of stairs.”", on: [PEAK + "sled/starlight.webp", PEAK + "key.webp", PUP + "mack-cheer.webp"]},
      {title: "The top of the mountain", text: "The sun sets early on the longest night of the year. High on the summit is a small round door with a flame on it. “After you,” says everyone.", on: [PUP + "mack-explain.webp", PEAK + "summit-door.webp", PUP + "pooch-explain.webp"]}
    ]},
  20: {tale: "The summit light went out eleven winters ago, and the weather’s been at it ever since. Every stop puts back another part. Luckily, it’s the longest night of the year.",
    open: [
      {title: "Click", text: "The key turns, the door creaks open and a heap of snow falls out. “Oof,” it says. It’s Nib, who wanted to be first. “How?” asks Magnus.", on: [PEAK + "key.webp", PEAK + "summit-door.webp", M.paws.img]},
      {title: "Oh dear", text: "The posts are down, the glass is gone and all that’s left is a ring of old stones. Ember’s ears droop. “But I was only gone a minute.”", on: [PEAK + "beacon/1.webp", PEAK + "pals/ember.webp"]},
      {title: "Everybody carry something", text: "“We’ve got all night,” says Mack. “It’s the longest one there is.” Each stop you clear sends another part up in the cable car. Rolf rides separately from the bolts.", on: [PUP + "mack-explain.webp", PEAK + "beacon/4.webp", PUP + "pooch-explain.webp"]}
    ],
    end: [
      {title: "It’s ready", text: "Everybody looks at the big golden bowl, then at Ember. “What if I sneeze again?” whispers Ember. Kiki hands over a hanky, just in case.", on: [PEAK + "beacon/8.webp", PEAK + "pals/ember.webp"]},
      {title: "Then we’ll light it again", text: "“Then we’ll come up and light it again,” says Bo. “All of us. I’ll bring tea.” “Every time?” asks Ember. “It’s a big kettle.” Ember takes a small, careful breath.", on: [M.rescue.img, PEAK + "pals/ember.webp", PUP + "pooch-explain.webp"]},
      {title: "Whoosh", text: "The fire leaps up, gold and warm. Light pours over the village, over the clouds and down to the sea. Nobody says a word, not even Magnus, who’d prepared some.", on: [PUP + "mack-cheer.webp", PEAK + "ember/fly-1.webp", PUP + "pooch-cheer.webp"]},
      {title: "Look! Down there!", text: "Far below, a tiny light turns, stops and blinks. Blink. Blink, blink. “That’s Wick, saying hello!” shouts Pip. “In the dark! With both eyes open!”", on: [BAY + "lighthouse/lit.webp", BAY + "pals/bat.webp", FEST + "pip-cheer.webp"]},
      {title: "One more thing to do", text: "“If they can see us, we should look nice,” says Kiki. “I know a tree,” says Magnus. “It’s tall, it’s handsome and it only just fits in the village.” “Is it you?” asks Nib.", on: [M.match.img, PEAK + "tree/1.webp", M.tycoon2.img]}
    ]},
  21: {tale: "One tree, three places and no shortage of opinions. The town brings biscuits, the harbor brings shells and the mountain brings odd mittens. It’s the last chapter, and the brightest.",
    open: [
      {title: "The great tree", text: "It takes nine neighbors to stand it up and a moose to say “left a bit.” The town brings flags, the harbor brings shells and Kiki brings forty mittens. “Any pairs?” asks Mack. “Why?”", on: [M.tycoon2.img, PEAK + "tree/1.webp", M.match.img]},
      {title: "Everybody’s here", text: "Olive and Suki are comparing telescopes. Gus and Rolf are comparing lunches. Westley’s found the warmest cushion in three places. It already has a Westley-shaped dent.", on: ["/match/art/cheer/owl.webp", M.starlight.img, BAY + "pals/gull.webp"]},
      {title: "The last stops", text: "Each stop you clear adds something new. Six will light the tree, and eight will make it lean. These are the steepest paths yet, but there’s no hurry. There’s cake.", on: [PUP + "mack-explain.webp", PEAK + "tree/5.webp", PUP + "pooch-explain.webp"]}
    ],
    end: [
      {title: "The star", text: "Ember flies the star up to the very top, and the whole tree shines. Forty mittens clap, and not one of them matches. “Nobody sneeze,” whispers Ember.", on: [PEAK + "ember/fly-2.webp", PEAK + "tree/8.webp", PUP + "pooch-cheer.webp"]},
      {title: "A very long table", text: "Bo pours three cups, then thirty, then starts on the vases. “Is this what you were keeping it warm for?” asks Mack. “Yes,” says Bo. “I just hadn’t met you all yet.”", on: [PEAK + "long-table.webp"]},
      {title: "Mountain Hero", text: "“You lit a town, you found a harbor and you woke up a mountain,” says Magnus, holding out a medal. “The rest of my speech is mostly sniffling. This is for you.”", on: [M.tycoon2.img, PEAK + "medal.webp"]},
      {title: "Kiki has been busy", text: "Kiki finishes bobble hats for Mack and Pooch just in time, looks from one to the other and gasps. “They match! I’m so sorry. I can fix that.”", on: ["/images/closet/hat-bobble.webp", M.match.img, "/images/closet/hat-bobble-ruby.webp"]},
      {title: "Three lights", text: "Later, Mack and Pooch climb to the summit. There’s one light on the mountain, one in the harbor and, far away, the first one they ever lit. “Somebody did something,” says Mack.", lights: true, on: []}
    ]}
};
export const SAYS_THREE = {15: {
  starlight: "I wasn’t asleep. I was studying the backs of my eyelids. I may need another eleven winters.",
  paws: "Thanks for digging me out! I’m over here. No, that’s a snowball. So is that. Hello!",
  flow: "Hot water, after eleven winters! Please form a line for the bath. I’ll be the front of it.",
  match: "You found my mittens! All forty, and not one matches. It’s even better than I remembered.",
  tinker: "Is it morning? What’s for breakfast? Is anybody using this doorknob?",
  rescue: "Three cups! I’ve only ever needed one. The other two have been waiting so patiently.",
  tangle: "I slept in my own wool, and now I can’t find my feet. Could you look? There should be four.",
  tycoon2: "As mayor, I declare this village awake! As a moose, I declare myself stuck. Could somebody push?"
}, 16: {
  starlight: "Up there I’ll be a whole mile closer to the stars. Wake me when we arrive.",
  paws: "I carried planks all morning, and everyone clapped! They thought the planks were doing it themselves.",
  flow: "I oiled the wheel with my best bath oil. Now it smells of lavender. So does Rolf.",
  match: "I knitted every car its own cozy! You’ll know which is yours. It’s the odd one.",
  tinker: "Every bolt is in! I counted them all and didn’t eat one. I did smell a few.",
  rescue: "Each car has a blanket, a flask and a pie. It’s a four-minute ride, but you may get peckish.",
  tangle: "They let me hold the rope! Now I can’t tell which part’s rope and which part’s me.",
  tycoon2: "The sign says four riders or one moose. I’ve never been a unit of measurement before!"
}, 17: {
  starlight: "I carved the moon, then sat down to admire it. What time is it? What day is it?",
  paws: "I carved my own paw, only much bigger. Now everyone can see what I’ve been waving!",
  flow: "I made a fountain that doesn’t drip! It doesn’t do anything else, either.",
  match: "Two mittens that don’t match! It’s much harder when you do it on purpose.",
  tinker: "It’s a cog! I only licked it twice. The second time was to get my tongue back.",
  rescue: "It’s a teapot! It’s the first one I’ve ever let go cold. I keep wanting to apologize.",
  tangle: "I carved a ball of wool. Isn’t it lovely? It just sits there and doesn’t follow me home.",
  tycoon2: "I said they’d made my antlers too big. Then somebody fetched a ruler. Lovely weather, isn’t it?"
}, 18: {
  starlight: "Mine’s the blue one with stars. I tested it for naps, eleven times.",
  paws: "I made the red one! When I sat on it, three people said hello. Is it always like that?",
  flow: "Tuck this one under the chin. It’s still warm. Dragons pretend they hate that.",
  match: "Mine’s pink with a double stitch. I dropped one, so there’s also a little window.",
  tinker: "Mine’s green! I made it with a machine. The machine’s green now too. So’s my tongue.",
  rescue: "I chose brown so the tea won’t show. There’s a biscuit in the corner for emergencies.",
  tangle: "The purple came off my left side. It’s for a good cause, but am I leaning?",
  tycoon2: "Mine’s gold, from my best curtains. Now everyone can see into the town hall, so I’ve started waving."
}, 19: {
  starlight: "I’ve put a pillow on mine. If I nod off, just point me downhill and wish me luck.",
  paws: "Mine’s bright red, so everyone will see me coming! Well, they’ll see a sled coming. Wave anyway.",
  flow: "Mine’s a bath on runners. If I’m going down a mountain, I’m going down clean.",
  match: "One runner’s striped and one’s spotted. It only turns left, so I’m starting on the right.",
  tinker: "Mine has a propeller, and I haven’t eaten any of it. Could we start the race soon?",
  rescue: "I’ve packed blankets, a kettle and a cake tin. Does anyone mind if we stop halfway?",
  tangle: "I’m tied to my sled. I didn’t mean to be, but everyone’s admiring my seat belt.",
  tycoon2: "It fitted me when I was a calf. It still does, as long as I don’t breathe."
}, 20: {
  starlight: "I’ve waited all year for the longest night! I’ll stay awake for every minute. Starting in a minute.",
  paws: "I carried a whole post up there by myself! Ask anyone. No? Ask the post.",
  flow: "I polished the bowl until I could see my whiskers in it. That’s when I slowed down.",
  match: "I wrapped the glass in scarves, and it rode up without a crack! Except that one. I’ve named it.",
  tinker: "Here are four brass bands and thirty rivets. That’s all of them! Would you count them again, please? Slowly?",
  rescue: "I took a flask up to the top. The view’s lovely! I poured a cup for whoever’s looking back.",
  tangle: "They asked for a string of bulbs, and I was wearing one! I thought I just looked nice.",
  tycoon2: "I always watched that light from my window. It’s lucky I gave you the curtains. I’d hate to miss this."
}, 21: {
  starlight: "We need a star for the top. I’ll ask who’s free tonight, and good with heights.",
  paws: "That white bauble has had compliments all day! Don’t tell anyone it’s me.",
  flow: "I watered the tree and ran it a warm bath. Knock before you decorate.",
  match: "Every odd mitten I own is on that tree. It turns out they were a set all along!",
  tinker: "I’m not allowed within two sleds of the decorations. That’s fair. The bells looked delicious.",
  rescue: "I counted the cups, then I counted the friends. We’ve run out of cups! Isn’t that wonderful?",
  tangle: "I walked round the tree once to admire it. Now it has a garland and I have a cold tummy.",
  tycoon2: "I wrote a very long speech. Then I looked up and saw everybody’s faces. So, thank you."
}};

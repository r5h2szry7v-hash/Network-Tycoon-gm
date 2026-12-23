// Story three, Kettle Peak (home story chapters 15 on, design/mountain-story.md): its pages and what its neighbors say when their stop is
// cleared. Fetched only by the story book (public/story.js) and by the celebration in the games (public/stop-cleared.js) once somebody is there.
import {neighbors} from "./story-lines.js";

const PUP = "/images/companions/", PEAK = "/images/mountain/", M = neighbors({place: "mountain"});
export const TALES_THREE = {
  15: {tale: "The train climbs into deep, quiet snow. A whole village is asleep under it, and only Bo stayed up to keep the kettle on. Every stop digs out a house and wakes a neighbor.",
    open: [
      {title: "End of the line", text: "The train puffs up, and up, and stops where the snow is as high as the windows. There’s no village here. There’s just a lot of round white hills.", on: [PUP + "mack-explain.webp", "/images/town/festival/train.webp", PUP + "pooch-explain.webp"]},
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
}};

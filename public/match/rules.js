// Match Garden rules, shared by the page (match/index.html) and the tests (tests/match-rules.test.mjs).
// Pure functions and data only: no page, no clock, no saved state. Randomness is passed in (Math.random in
// play, the Daily Pack's seeded random for the daily board), so the same inputs always give the same result.
// A plain script, not a module: the page's own script is a classic script whose buttons call its functions by
// name, so this sets window.MatchRules before it runs; Node loads it with require.
/* global module */
(function (root) {
  "use strict";

  // Card decks. Every deck has at least 18 faces, the pairs on the biggest (6 x 6) board. `art` (painted decks,
  // art batch 14) names each face's picture under /match/art/, in the same order as `items`; unpainted decks show emoji.
  const categories = [{id:'garden',name:'Sunny Garden',icon:'🌼',items:['🍋','🍓','🌼','🌻','🍒','🌷','🥝','🫐','🍉','🍊','🌸','🍇','🍑','🍐','🥑','🌹','🍍','🌺','🥕','🍏','🌱','🍈','🍎','🍄'],art:['garden/lemon', 'garden/strawberry', 'garden/daisy', 'garden/sunflower', 'garden/cherries', 'garden/tulip', 'garden/kiwi', 'garden/blueberries', 'garden/watermelon', 'garden/orange', 'garden/blossom', 'garden/grapes', 'garden/peach', 'garden/pear', 'garden/avocado', 'garden/rose', 'garden/pineapple', 'garden/hibiscus', 'garden/carrot', 'garden/green-apple', 'garden/seedling', 'garden/melon', 'garden/red-apple', 'garden/mushroom']},{id:'ocean',name:'Ocean Pals',icon:'🐳',items:['🐳','🐠','🐙','🦀','🐬','🐚','🪼','🦈','🐢','🦭','🦑','🪸','🐡','🦞','🐟','🦐','🌊','⚓','🏝️','🦦'],art:['ocean/whale', 'ocean/tropical-fish', 'ocean/octopus', 'ocean/crab', 'ocean/dolphin', 'ocean/shell', 'ocean/jellyfish', 'ocean/shark', 'ocean/turtle', 'ocean/seal', 'ocean/squid', 'ocean/coral', 'ocean/pufferfish', 'ocean/lobster', 'ocean/fish', 'ocean/shrimp', 'ocean/wave', 'ocean/anchor', 'ocean/island', 'ocean/otter']},{id:'critters',name:'Woodland Friends',icon:'🦊',items:['🦊','🐻','🦉','🐿️','🦌','🦔','🐰','🦝','🐸','🦋','🐝','🐞','🐌','🐛','🦎','🐦','🦇','🐺','🐼','🐨'],art:['woodland/fox', 'woodland/bear', 'woodland/owl', 'woodland/squirrel', 'woodland/deer', 'woodland/hedgehog', 'woodland/bunny', 'woodland/raccoon', 'woodland/frog', 'woodland/butterfly', 'woodland/bee', 'woodland/ladybug', 'woodland/snail', 'woodland/caterpillar', 'woodland/lizard', 'woodland/bird', 'woodland/bat', 'woodland/wolf', 'woodland/panda', 'woodland/koala']},{id:'treats',name:'Sweet Treats',icon:'🍩',items:['🍩','🧁','🍦','🍪','🍰','🍭','🍬','🍫','🥨','🧇','🍯','🥐','🍮','🍡','🍧','🥞','🍿','🧋','🍨','🥧'],art:['treats/doughnut', 'treats/cupcake', 'treats/ice-cream', 'treats/cookie', 'treats/cake', 'treats/lollipop', 'treats/candy', 'treats/chocolate', 'treats/pretzel', 'treats/waffle', 'treats/honey', 'treats/croissant', 'treats/pudding', 'treats/dango', 'treats/shaved-ice', 'treats/pancakes', 'treats/popcorn', 'treats/bubble-tea', 'treats/sundae', 'treats/pie']},{id:'weather',name:'Sky & Weather',icon:'🌈',items:['🌈','☀️','🌙','⭐','☁️','🌧️','❄️','⚡','🌪️','🌤️','🌻','🌌','☄️','🌠','🌫️','🌬️','🌦️','🌛','🪐','🌊'],art:['weather/rainbow', 'weather/sun', 'weather/moon', 'weather/star', 'weather/cloud', 'weather/rain', 'weather/snowflake', 'weather/lightning', 'weather/tornado', 'weather/sun-cloud', 'garden/sunflower', 'weather/galaxy', 'weather/comet', 'weather/shooting-star', 'weather/fog', 'weather/wind', 'weather/sun-shower', 'weather/moon-face', 'weather/planet', 'ocean/wave']},{id:'space',name:'Outer Space',icon:'🪐',items:['🪐','🚀','👽','🌌','🌠','🛰️','☄️','🌕','🌑','⭐','🌍','🌟','🛸','👾','🌞','🌙','🔭','🪨','💫','🌈'],art:['space/ringed-planet', 'space/rocket', 'space/alien', 'space/galaxy', 'space/shooting-star', 'space/satellite', 'space/comet', 'space/full-moon', 'space/new-moon', 'space/star', 'space/earth', 'space/glowing-star', 'space/flying-saucer', 'space/space-invader', 'space/sun-face', 'space/crescent-moon', 'space/telescope', 'space/moon-rock', 'space/sparkle-swirl', 'space/rainbow']},{id:'sports',name:'Game Day',icon:'🏀',items:['🏀','⚽','🏈','⚾','🎾','🏐','🥎','🏉','🏓','🏸','🥊','⛳','🏒','🎳','🥇','🏆','🛹','🚴','🤸','🏁'],art:['sports/basketball', 'sports/soccer-ball', 'sports/football', 'sports/baseball', 'sports/tennis-ball', 'sports/volleyball', 'sports/softball', 'sports/rugby-ball', 'sports/ping-pong', 'sports/badminton', 'sports/boxing-glove', 'sports/golf-flag', 'sports/hockey-stick', 'sports/bowling', 'sports/gold-medal', 'sports/trophy', 'sports/skateboard', 'sports/bike', 'sports/cartwheel', 'sports/finish-flag']},{id:'shapes',name:'Shapes & Symbols',icon:'🔷',items:['◆','●','▲','★','♥','✦','♣','☯','☀','♠','✿','♫','☂','∞','❖','✚','⬟','☘','☾','⚙'],art:['shapes/diamond', 'shapes/circle', 'shapes/triangle', 'shapes/star', 'shapes/heart', 'shapes/four-star', 'shapes/club', 'shapes/yin-yang', 'shapes/sun', 'shapes/spade', 'shapes/flower', 'shapes/notes', 'shapes/umbrella', 'shapes/infinity', 'shapes/fancy-diamond', 'shapes/plus', 'shapes/pentagon', 'shapes/clover', 'shapes/moon', 'shapes/cog']},{id:'words',name:'Word Pairs',icon:'📚',items:['SUN','MOON','DAY','NIGHT','UP','DOWN','IN','OUT','BIG','SMALL','HOT','COLD','FAST','SLOW','HAPPY','CALM','OPEN','CLOSE','NEAR','FAR']},{id:'numbers',name:'Number Pairs',icon:'🔢',items:['1','2','3','4','5','6','7','8','9','10','11','12','13','14','15','16','17','18','19','20']},{id:'dinosaurs',name:'Prehistoric Park',icon:'🦖',items:['🦖','🦕','🥚','🪺','🦴','🌋','🪨','🦎','🐊','🌿','🪵','🦅','🌴','🐚','🦷','🦣','🪲','🐾','🌧️','🌰'],art:['dinosaurs/t-rex', 'dinosaurs/long-neck', 'dinosaurs/dino-egg', 'dinosaurs/nest', 'dinosaurs/bone', 'dinosaurs/volcano', 'dinosaurs/boulder', 'dinosaurs/lizard', 'dinosaurs/crocodile', 'dinosaurs/fern', 'dinosaurs/log', 'dinosaurs/pterodactyl', 'dinosaurs/palm-tree', 'dinosaurs/ammonite', 'dinosaurs/dino-tooth', 'dinosaurs/mammoth', 'dinosaurs/beetle', 'dinosaurs/footprint', 'dinosaurs/rain-cloud', 'dinosaurs/nut']},{id:'mythical',name:'Mythical Menagerie',icon:'🐉',items:['🐉','🦄','🧚','🧙‍♂️','🧜‍♀️','🧞','🧛','🧟','🧌','🧝','🐲','🪽','🪄','🧿','🗝️','🏰','🔮','🦅','🌙','🪷'],art:['mythical/dragon', 'mythical/unicorn', 'mythical/fairy', 'mythical/wizard-hat', 'mythical/mermaid-tail', 'mythical/genie-lamp', 'mythical/vampire-cape', 'mythical/jack-o-lantern', 'mythical/troll', 'mythical/elf-ears', 'mythical/dragon-head', 'mythical/wings', 'mythical/magic-wand', 'mythical/charm', 'mythical/old-key', 'mythical/castle', 'mythical/crystal-ball', 'mythical/phoenix', 'mythical/moon-charm', 'mythical/lotus']},{id:'robots',name:'Robot Workshop',icon:'🤖',items:['🤖','🦾','🦿','⚙️','🔩','🔧','🛠️','💡','🔋','🪫','🖥️','👾','🕹️','🧰','🔌','🧲','📟','📡','🪛','🧪'],art:['robots/robot', 'robots/robot-arm', 'robots/robot-leg', 'robots/gear', 'robots/bolt', 'robots/wrench', 'robots/toolkit', 'robots/light-bulb', 'robots/battery', 'robots/low-battery', 'robots/computer', 'robots/robot-critter', 'robots/joystick', 'robots/toolbox', 'robots/plug', 'robots/magnet', 'robots/pager', 'robots/satellite-dish', 'robots/screwdriver', 'robots/test-tube']},{id:'roadtrip',name:'Around the World',icon:'🧭',items:['🗼','🗽','🗿','🏰','🕌','⛩️','🛕','🏯','🏛️','🗻','🏟️','🎡','🎢','🌉','🧭','✈️','🛳️','🚆','🧳','🗺️'],art:['roadtrip/tower', 'roadtrip/statue', 'roadtrip/stone-head', 'roadtrip/castle', 'roadtrip/domed-palace', 'roadtrip/shrine-gate', 'roadtrip/temple', 'roadtrip/pagoda', 'roadtrip/columns', 'roadtrip/snowy-mountain', 'roadtrip/stadium', 'roadtrip/ferris-wheel', 'roadtrip/roller-coaster', 'roadtrip/bridge', 'roadtrip/compass', 'roadtrip/airplane', 'roadtrip/cruise-ship', 'roadtrip/train', 'roadtrip/suitcase', 'roadtrip/map']},{id:'music',name:'Music Jam',icon:'🎸',items:['🎸','🎤','🥁','🎹','🎺','🎻','🪇','🪘','🎷','🪈','🎼','🎧','🎵','🎶','📻','💿','🪕','🔔','🪩','🪗'],art:['music/guitar', 'music/microphone', 'music/drum', 'music/piano', 'music/trumpet', 'music/violin', 'music/maracas', 'music/hand-drum', 'music/saxophone', 'music/flute', 'music/music-sheet', 'music/headphones', 'music/note', 'music/two-notes', 'music/radio', 'music/record', 'music/banjo', 'music/bell', 'music/disco-ball', 'music/accordion']},{id:'cozy',name:'Cozy Corners',icon:'🛋️',items:['🛋️','🛏️','🪞','🪴','🕯️','📚','🧶','🧸','🫖','🍵','🧦','🧣','🪟','🪑','🧺','🪵','🧼','🧽','🪥','🧵'],art:['cozy/sofa', 'cozy/bed', 'cozy/mirror', 'cozy/plant', 'cozy/candle', 'cozy/books', 'cozy/yarn', 'cozy/teddy', 'cozy/teapot', 'cozy/tea-cup', 'cozy/socks', 'cozy/scarf', 'cozy/window', 'cozy/chair', 'cozy/basket', 'cozy/firewood', 'cozy/soap', 'cozy/sponge', 'cozy/toothbrush', 'cozy/thread']},{id:'art',name:'Art Studio',icon:'🎨',items:['🎨','🖌️','🖍️','🖊️','✏️','📝','📐','📏','🧵','🧶','🎭','🎬','📷','🎞️','🖼️','🪡','🪆','🧩','🪄','🗒️'],art:['art/palette', 'art/paintbrush', 'art/crayon', 'art/pen', 'art/pencil', 'art/notepad', 'art/triangle-ruler', 'art/ruler', 'art/thread-spool', 'art/yarn-ball', 'art/masks', 'art/clapper', 'art/camera', 'art/film-reel', 'art/frame', 'art/needle', 'art/nesting-doll', 'art/puzzle', 'art/star-wand', 'art/sketchbook']},{id:'wonders',name:'Ancient Wonders',icon:'🏺',items:['🏺','🪙','📜','🗿','🪬','🗡️','🏹','🛡️','⚱️','🧱','🔱','🪶','🪭','🧿','🪷','🗝️','⏳','🧭','🪵','🧰'],art:['wonders/amphora', 'wonders/coin', 'wonders/scroll', 'wonders/stone-head', 'wonders/hamsa', 'wonders/dagger', 'wonders/bow', 'wonders/shield', 'wonders/urn', 'wonders/bricks', 'wonders/trident', 'wonders/feather', 'wonders/fan', 'wonders/eye-charm', 'wonders/lotus', 'wonders/skeleton-key', 'wonders/hourglass', 'wonders/compass', 'wonders/wood-plank', 'wonders/chest']},{id:'camping',name:'Campfire Quest',icon:'🏕️',items:['🏕️','⛺','🔥','🪵','🥾','🎒','🧭','🪓','🏞️','🌲','🦌','🦉','🪶','🥪','🍫','🪕','🌌','🔦','🧤','🗺️'],art:['camping/campsite', 'camping/tent', 'camping/campfire', 'camping/logs', 'camping/boots', 'camping/backpack', 'camping/camp-compass', 'camping/axe', 'camping/lake-view', 'camping/pine', 'camping/deer', 'camping/owl', 'camping/camp-feather', 'camping/sandwich', 'camping/chocolate', 'camping/banjo', 'camping/night-sky', 'camping/flashlight', 'camping/mittens', 'camping/trail-map']},{id:'inventions',name:'Inventor’s Lab',icon:'🧪',items:['🔬','🧪','⚗️','🧬','🧫','🧯','🧠','🧰','📡','🔭','🪄','🧲','⚖️','🪛','🗜️','🔍','📐','🧷','🛠️','💭'],art:['inventions/microscope', 'inventions/flask', 'inventions/still', 'inventions/dna', 'inventions/petri-dish', 'inventions/extinguisher', 'inventions/brain', 'inventions/kit', 'inventions/antenna', 'inventions/star-scope', 'inventions/wand', 'inventions/horseshoe-magnet', 'inventions/scales', 'inventions/screwdriver', 'inventions/clamp', 'inventions/magnifier', 'inventions/protractor', 'inventions/safety-pin', 'inventions/tools', 'inventions/idea-cloud']}];

  // Decks unlocked by total XP earned, and by reaching a level (their introduction round).
  const unlockXp = {space:250,sports:500,dinosaurs:1600,mythical:1900,robots:2200,roadtrip:2500,music:2800,cozy:3200,art:3600,wonders:4000,camping:4500,inventions:5000};
  const unlockLevel = {shapes:13,words:16,numbers:19};
  // A new title every 3 levels completed.
  const titles = ['Curious Clicker','Pair Scout','Memory Sprout','Match Maker','Pattern Pro','Flip Wizard','Brain Blossom','Quick Thinker','Master Matcher','Match Garden Legend'];
  const HELPER_COSTS = {hint: 4, reveal: 8, time: 6}; // biscuits (public/treats.js)
  const ROUND_SECONDS = 120;

  // Board size [cols, rows] for a level: it grows over the first ten levels, then cycles.
  function levelShape(n) {
    const progression = n <= 2 ? [4, 4] : n <= 4 ? [4, 5] : n <= 6 ? [5, 5] : [5, 6];
    if (n <= 10) return progression;
    const block = [[5, 6], [6, 6], [5, 5], [6, 6], [5, 6]];
    return block[(n - 11) % block.length];
  }
  const pairsFor = (cols, rows) => Math.floor(cols * rows / 2);

  // Seconds for three stars and for two stars.
  function starTargets(pairs) {
    return [Math.max(40, Math.ceil(3.5 * pairs)), Math.min(110, Math.max(80, Math.ceil(7 * pairs)))];
  }
  function starsFor(seconds, pairs) {
    const [three, two] = starTargets(pairs);
    return seconds <= three ? 3 : seconds <= two ? 2 : 1;
  }
  // Points for a pair: 30, less for each miss so far, never under 10.
  const pairScore = (moves, matches) => Math.max(10, 30 - Math.floor((moves - matches) * .6));
  // XP for winning a round, and for losing one.
  const winReward = (remainingSeconds, level) => 20 + Math.max(0, Math.floor(remainingSeconds / 3)) + Math.floor(level / 2) * 3;
  const loseConsolation = matches => matches * 2;
  // The Daily Pack's penalty: extra flips and seconds over the three-star time.
  const dailyPenalty = (moves, pairs, seconds) => Math.max(0, moves - pairs) * 14 + Math.max(0, seconds - starTargets(pairs)[0]) * 2;
  const rankName = completed => titles[Math.min(titles.length - 1, Math.floor(completed / 3))];

  // Deck ids that become unlocked (not already in `unlocked`).
  const decksUnlockedAtLevel = (level, unlocked) =>
    Object.entries(unlockLevel).filter(([id, lv]) => level >= lv && !unlocked.includes(id)).map(([id]) => id);
  const decksUnlockedByXp = (xpEarned, unlocked) =>
    Object.entries(unlockXp).filter(([id, xp]) => xpEarned >= xp && !unlocked.includes(id)).map(([id]) => id);

  // The deck for a level: a deck's introduction level plays that deck; otherwise the unlocked decks take
  // turns, never the same one twice in a row.
  function pickCategory(level, unlocked, lastCategoryId) {
    const intro = Object.entries(unlockLevel).find(([, lv]) => lv === level);
    const introCat = intro && categories.find(c => c.id === intro[0]);
    if (introCat && unlocked.includes(introCat.id)) return introCat;
    const available = categories.filter(c => unlocked.includes(c.id));
    let index = (level - 1) % available.length;
    if (available.length > 1 && available[index].id === lastCategoryId) index = (index + 1) % available.length;
    return available[index];
  }

  // Fisher-Yates shuffle into a new array.
  function shuffle(items, random) {
    const out = items.slice();
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [out[i], out[j]] = [out[j], out[i]];
    }
    return out;
  }
  // The faces for a level's board: `pairs` different faces from the deck, each twice, shuffled.
  function levelFaces(items, pairs, random) {
    const pool = items.slice();
    while (pool.length < pairs) pool.push(...items);
    const chosen = shuffle(pool, random).slice(0, pairs);
    return shuffle([...chosen, ...chosen], random);
  }
  // Cards for the board, in order. An odd board gets a free wildflower in the middle, already matched.
  function layDeck(faces, cols, rows) {
    const deck = faces.map((value, id) => ({id, value, matched: false}));
    if (cols * rows % 2) deck.splice(Math.floor(deck.length / 2), 0, {id: deck.length, value: '🌼', matched: true, wildflower: true});
    return deck;
  }

  // The Daily Pack's board for a day (mode: the Daily Pack's seeded mode, public/daily/native.js).
  function dailyMatchDeck(mode) {
    const [cols, rows] = [[4,4],[4,5],[5,5],[5,6],[5,6],[6,6],[6,6]][mode.tier];
    const pairs = Math.floor(cols * rows / 2), eligible = categories.filter(category => category.items.length >= pairs);
    const category = eligible[mode.seed("deck") % eligible.length], random = mode.random("cards");
    const chosen = mode.shuffle(category.items, random).slice(0, pairs);
    return {cols, rows, category, faces: mode.shuffle([...chosen, ...chosen], random), time: [120,120,115,105,95,90,80][mode.tier]};
  }

  // ---- The garden (Dec 2026, design/refinement-campaign.md Phase 3) ----
  // Every pair found plants a flower beside the board, and the garden stays between visits. Numbered levels have no clock. Calm levels
  // (even ones, and level 1) can't be lost. Careful levels give a flower with `petals`: one falls only on a miss with a card that was
  // already turned over earlier, so looking at new cards is always free and a level is won by remembering, not by speed.
  // One twist at a time: "together" (two different pictures that belong together), "breeze" (on every third miss, one of the two cards trades
  // places with a face-down card right beside it, in plain sight, and both are free to look at again) and "vines" (a wrapped card can't be turned until a card right beside it is matched).

  // What grows: pictures of the Sunny Garden deck that stand on their own leaves. A garden is saved as letters, a for the first, so only add to the end.
  const FLOWERS = ["daisy", "tulip", "sunflower", "rose", "blossom", "hibiscus", "wildflower", "mushroom", "strawberry", "carrot", "blueberries", "pineapple", "melon", "seedling", "grapes", "lavender"];
  // Pairs that belong together: the two pictures (under /match/art/) and what to call them. No picture is in two pairs.
  const TOGETHER = [
    ["weather/sun", "weather/moon-face", "the sun and the moon"], ["woodland/bee", "treats/honey", "the bee and its honey"], ["woodland/bunny", "garden/carrot", "the bunny and its carrot"],
    ["woodland/caterpillar", "woodland/butterfly", "the caterpillar and the butterfly"], ["cozy/teapot", "cozy/tea-cup", "the teapot and the cup"], ["weather/rain", "weather/rainbow", "the rain and the rainbow"],
    ["mythical/dragon", "mythical/castle", "the dragon and its castle"], ["cozy/soap", "cozy/sponge", "the soap and the sponge"], ["space/rocket", "space/ringed-planet", "the rocket and its planet"], ["cozy/teddy", "cozy/bed", "the teddy and its bed"],
    ["art/palette", "art/paintbrush", "the paint and its brush"], ["dinosaurs/nest", "dinosaurs/dino-egg", "the nest and its egg"], ["camping/tent", "camping/campfire", "the tent and the campfire"], ["robots/plug", "robots/light-bulb", "the plug and the light"],
    ["mythical/old-key", "wonders/chest", "the key and the treasure chest"], ["music/record", "music/headphones", "the record and the headphones"], ["roadtrip/cruise-ship", "ocean/anchor", "the ship and its anchor"], ["art/pencil", "art/notepad", "the pencil and the notepad"],
    ["weather/snowflake", "camping/mittens", "the snow and the mittens"], ["woodland/squirrel", "dinosaurs/nut", "the squirrel and its nut"]
  ];
  // The twist of each level, in turns of eight; a level that introduces a deck has none, so the new deck is the news.
  const TWISTS = [null, "together", "together", "breeze", "breeze", "vines", "vines", null];
  const TWIST_NAMES = {together: "Better together", breeze: "A little breeze", vines: "Climbing vines"};
  const TWIST_TIPS = {together: "Match what belongs together, like the sun and the moon.", breeze: "Every third miss, the wind swaps two neighbors. Both are free to look at again.", vines: "Match a card right beside a vine to set it free."};
  // Petals on a careful level: 8, 12, 18 and 26 for the four board sizes. A bigger board is harder to hold in mind, so petals grow faster than pairs do. Tuned with
  // tools/match/measure-garden.mjs so that even a forgetful player wins about half the time, and most of the time with
  // the petals Pooch brings; the stars are what a sharper memory plays for. The twists cost about the same, so they share the numbers.
  const petalsFor = pairs => Math.round(pairs * pairs / 12.5);
  // A level's plan: {cols, rows, pairs, twist, vines, petals, more, slips}. `more`: how many petals the helper adds, and Pooch brings when the last one falls (free once a level). `slips`: misses with a seen card that still earn three and two stars.
  function levelPlan(n) {
    const [cols, rows] = levelShape(n), pairs = pairsFor(cols, rows), twist = Object.values(unlockLevel).includes(n) ? null : TWISTS[(n - 1) % 8], careful = n > 2 && n % 2 === 1;
    const size = petalsFor(pairs), petals = careful ? size : 0;
    return {cols, rows, pairs, twist, vines: twist === "vines" ? Math.round(pairs * .5) : 0, petals, more: Math.round(petals / 2), slips: [Math.max(1, Math.round(pairs * pairs / 45)), Math.round(pairs * pairs / 23)]};
  }
  const slipStars = (slips, plan) => slips <= plan.slips[0] ? 3 : slips <= plan.slips[1] ? 2 : 1;
  // The spots right beside a spot (up, down, left, right).
  function beside(plan, at) {
    const {cols, rows} = plan, x = at % cols, y = Math.floor(at / cols);
    return [y > 0 && at - cols, y < rows - 1 && at + cols, x > 0 && at - 1, x < cols - 1 && at + 1].filter(n => n !== false);
  }
  // The vines that let go now: wrapped cards with a matched card right beside them.
  const freed = (plan, cards) => cards.filter((c, at) => c.vine && beside(plan, at).some(n => cards[n].matched && !cards[n].wildflower));
  // Vines let go only as cards are matched, so finding any open pair never hurts: match every open pair until none is left and see if the board is empty.
  function solvable(plan, cards) {
    const b = cards.map(c => ({...c}));
    for (;;) {
      const open = b.filter(c => !c.matched && !c.vine), one = open.find(c => open.some(d => d !== c && d.pair === c.pair));
      if (!one) return b.every(c => c.matched);
      b.forEach(c => { if (c.pair === one.pair) c.matched = true; }); freed(plan, b).forEach(c => { c.vine = false; });
    }
  }
  // A level's cards in spot order: {id, value, pair, matched, vine, seen}, and `art` and `says` for pairs that belong together. Two cards match when their `pair` is the
  // same. Boards with vines are dealt again until every card can be reached, whatever order the pairs are found in.
  function gardenDeck(plan, items, random) {
    for (;;) {
      const faces = plan.twist === "together"
        ? shuffle(shuffle(TOGETHER, random).slice(0, plan.pairs).flatMap(([a, b, says], pair) => [a, b].map(art => ({value: art, pair, art, says}))), random)
        : levelFaces(items, plan.pairs, random).map(value => ({value, pair: value}));
      const cards = layDeck(faces.map(f => f.value), plan.cols, plan.rows).map(c => ({...c, ...faces[c.id], vine: false, seen: false}));
      if (plan.vines) shuffle(cards.filter(c => !c.wildflower), random).slice(0, plan.vines).forEach(c => { c.vine = true; });
      if (!plan.vines || solvable(plan, cards)) return cards;
    }
  }
  // The wind blows on every third miss. It used to blow on every miss and to any spot, and a card it had moved still cost a petal, which made these levels close to
  // impossible for a person: a first look at a spot could cost a petal because of what the wind had put there.
  const GUST = 3;
  // Turn over two cards (spots a then b) and change the board. Says what happened: {hit, freed, slip (a miss with a card already seen), swap: [spot, spot]}.
  function turn(plan, cards, a, b, random) {
    const x = cards[a], y = cards[b], known = x.seen || y.seen; x.seen = y.seen = true;
    if (x.pair === y.pair) { x.matched = y.matched = true; const open = freed(plan, cards); open.forEach(c => { c.vine = false; }); return {hit: true, freed: open, slip: false, swap: null}; }
    let swap = null;
    if (plan.twist === "breeze" && (plan.misses = (plan.misses || 0) + 1) % GUST === 0) {
      const near = [a, b].flatMap(from => beside(plan, from).filter(to => to !== a && to !== b && !cards[to].matched).map(to => [from, to]));
      if (near.length) { swap = near[Math.floor(random() * near.length)]; const [from, to] = swap; [cards[from], cards[to]] = [cards[to], cards[from]]; cards[from].seen = cards[to].seen = false; }
    }
    return {hit: false, freed: [], slip: known, swap};
  }

  // The garden in the save: {f: one letter for each plant in planting order, d: [[first plant of that day, day], ...] for the last three planting days}.
  // Each lawn holds GARDEN_SIZE plants; when it is full, a new lawn opens and the full one stays to visit.
  const GARDEN_SIZE = 77;
  function plantFlower(garden, flower, day) {
    const last = garden.d[garden.d.length - 1]; if (!last || day > last[1]) { garden.d.push([garden.f.length, day]); garden.d.splice(0, garden.d.length - 3); }
    garden.f += String.fromCharCode(97 + flower); return garden.f.length - 1;
  }
  // How grown plant `i` is: a fresh one is small, and it has grown a little more each day you come back, up to full size on the third.
  function grown(garden, i, day) { let from = null; for (const [first, d] of garden.d) if (i >= first) from = d; return from === null ? 1 : Math.min(1, .72 + .14 * Math.max(0, day - from)); }
  // The garden of a player from before the garden: a grown flower for every pair they have already found in cleared levels, up to three full lawns.
  function firstGarden(completed) {
    let pairs = 0; for (let n = 1; n <= completed && pairs < GARDEN_SIZE * 3; n++) { const [cols, rows] = levelShape(n); pairs += pairsFor(cols, rows); }
    return {f: Array.from({length: Math.min(pairs, GARDEN_SIZE * 3)}, (_, i) => String.fromCharCode(97 + i * 7 % FLOWERS.length)).join(""), d: []};
  }

  const MatchRules = {categories, unlockXp, unlockLevel, titles, HELPER_COSTS, ROUND_SECONDS, levelShape, pairsFor,
    starTargets, starsFor, pairScore, winReward, loseConsolation, dailyPenalty, rankName, decksUnlockedAtLevel,
    decksUnlockedByXp, pickCategory, shuffle, levelFaces, layDeck, dailyMatchDeck,
    FLOWERS, TOGETHER, TWIST_NAMES, TWIST_TIPS, GUST, GARDEN_SIZE, levelPlan, slipStars, beside, freed, solvable, gardenDeck, turn, plantFlower, grown, firstGarden};
  root.MatchRules = MatchRules;
  if (typeof module === "object" && module.exports) module.exports = MatchRules;
})(typeof window === "undefined" ? globalThis : window);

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
  const categories = [{id:'garden',name:'Sunny Garden',icon:'🌼',items:['🍋','🍓','🌼','🌻','🍒','🌷','🥝','🫐','🍉','🍊','🌸','🍇','🍑','🍐','🥑','🌹','🍍','🌺','🥕','🍏','🌱','🍈','🍎','🍄'],art:['garden/lemon', 'garden/strawberry', 'garden/daisy', 'garden/sunflower', 'garden/cherries', 'garden/tulip', 'garden/kiwi', 'garden/blueberries', 'garden/watermelon', 'garden/orange', 'garden/blossom', 'garden/grapes', 'garden/peach', 'garden/pear', 'garden/avocado', 'garden/rose', 'garden/pineapple', 'garden/hibiscus', 'garden/carrot', 'garden/green-apple', 'garden/seedling', 'garden/melon', 'garden/red-apple', 'garden/mushroom']},{id:'ocean',name:'Ocean Pals',icon:'🐳',items:['🐳','🐠','🐙','🦀','🐬','🐚','🪼','🦈','🐢','🦭','🦑','🪸','🐡','🦞','🐟','🦐','🌊','⚓','🏝️','🦦'],art:['ocean/whale', 'ocean/tropical-fish', 'ocean/octopus', 'ocean/crab', 'ocean/dolphin', 'ocean/shell', 'ocean/jellyfish', 'ocean/shark', 'ocean/turtle', 'ocean/seal', 'ocean/squid', 'ocean/coral', 'ocean/pufferfish', 'ocean/lobster', 'ocean/fish', 'ocean/shrimp', 'ocean/wave', 'ocean/anchor', 'ocean/island', 'ocean/otter']},{id:'critters',name:'Woodland Friends',icon:'🦊',items:['🦊','🐻','🦉','🐿️','🦌','🦔','🐰','🦝','🐸','🦋','🐝','🐞','🐌','🐛','🦎','🐦','🦇','🐺','🐼','🐨'],art:['woodland/fox', 'woodland/bear', 'woodland/owl', 'woodland/squirrel', 'woodland/deer', 'woodland/hedgehog', 'woodland/bunny', 'woodland/raccoon', 'woodland/frog', 'woodland/butterfly', 'woodland/bee', 'woodland/ladybug', 'woodland/snail', 'woodland/caterpillar', 'woodland/lizard', 'woodland/bird', 'woodland/bat', 'woodland/wolf', 'woodland/panda', 'woodland/koala']},{id:'treats',name:'Sweet Treats',icon:'🍩',items:['🍩','🧁','🍦','🍪','🍰','🍭','🍬','🍫','🥨','🧇','🍯','🥐','🍮','🍡','🍧','🥞','🍿','🧋','🍨','🥧'],art:['treats/doughnut', 'treats/cupcake', 'treats/ice-cream', 'treats/cookie', 'treats/cake', 'treats/lollipop', 'treats/candy', 'treats/chocolate', 'treats/pretzel', 'treats/waffle', 'treats/honey', 'treats/croissant', 'treats/pudding', 'treats/dango', 'treats/shaved-ice', 'treats/pancakes', 'treats/popcorn', 'treats/bubble-tea', 'treats/sundae', 'treats/pie']},{id:'weather',name:'Sky & Weather',icon:'🌈',items:['🌈','☀️','🌙','⭐','☁️','🌧️','❄️','⚡','🌪️','🌤️','🌻','🌌','☄️','🌠','🌫️','🌬️','🌦️','🌛','🪐','🌊'],art:['weather/rainbow', 'weather/sun', 'weather/moon', 'weather/star', 'weather/cloud', 'weather/rain', 'weather/snowflake', 'weather/lightning', 'weather/tornado', 'weather/sun-cloud', 'garden/sunflower', 'weather/galaxy', 'weather/comet', 'weather/shooting-star', 'weather/fog', 'weather/wind', 'weather/sun-shower', 'weather/moon-face', 'weather/planet', 'ocean/wave']},{id:'space',name:'Outer Space',icon:'🪐',items:['🪐','🚀','👽','🌌','🌠','🛰️','☄️','🌕','🌑','⭐','🌍','🌟','🛸','👾','🌞','🌙','🔭','🪨','💫','🌈']},{id:'sports',name:'Game Day',icon:'🏀',items:['🏀','⚽','🏈','⚾','🎾','🏐','🥎','🏉','🏓','🏸','🥊','⛳','🏒','🎳','🥇','🏆','🛹','🚴','🤸','🏁']},{id:'shapes',name:'Shapes & Symbols',icon:'🔷',items:['◆','●','▲','★','♥','✦','♣','☯','☀','♠','✿','♫','☂','∞','❖','✚','⬟','☘','☾','⚙']},{id:'words',name:'Word Pairs',icon:'📚',items:['SUN','MOON','DAY','NIGHT','UP','DOWN','IN','OUT','BIG','SMALL','HOT','COLD','FAST','SLOW','HAPPY','CALM','OPEN','CLOSE','NEAR','FAR']},{id:'numbers',name:'Number Pairs',icon:'🔢',items:['1','2','3','4','5','6','7','8','9','10','11','12','13','14','15','16','17','18','19','20']},{id:'dinosaurs',name:'Prehistoric Park',icon:'🦖',items:['🦖','🦕','🥚','🪺','🦴','🌋','🪨','🦎','🐊','🌿','🪵','🦅','🌴','🐚','🦷','🦣','🪲','🐾','🌧️','🌰']},{id:'mythical',name:'Mythical Menagerie',icon:'🐉',items:['🐉','🦄','🧚','🧙‍♂️','🧜‍♀️','🧞','🧛','🧟','🧌','🧝','🐲','🪽','🪄','🧿','🗝️','🏰','🔮','🦅','🌙','🪷']},{id:'robots',name:'Robot Workshop',icon:'🤖',items:['🤖','🦾','🦿','⚙️','🔩','🔧','🛠️','💡','🔋','🪫','🖥️','👾','🕹️','🧰','🔌','🧲','📟','📡','🪛','🧪']},{id:'roadtrip',name:'Around the World',icon:'🧭',items:['🗼','🗽','🗿','🏰','🕌','⛩️','🛕','🏯','🏛️','🗻','🏟️','🎡','🎢','🌉','🧭','✈️','🛳️','🚆','🧳','🗺️']},{id:'music',name:'Music Jam',icon:'🎸',items:['🎸','🎤','🥁','🎹','🎺','🎻','🪇','🪘','🎷','🪈','🎼','🎧','🎵','🎶','📻','💿','🪕','🔔','🪩','🪗']},{id:'cozy',name:'Cozy Corners',icon:'🛋️',items:['🛋️','🛏️','🪞','🪴','🕯️','📚','🧶','🧸','🫖','🍵','🧦','🧣','🪟','🪑','🧺','🪵','🧼','🧽','🪥','🧵']},{id:'art',name:'Art Studio',icon:'🎨',items:['🎨','🖌️','🖍️','🖊️','✏️','📝','📐','📏','🧵','🧶','🎭','🎬','📷','🎞️','🖼️','🪡','🪆','🧩','🪄','🗒️']},{id:'wonders',name:'Ancient Wonders',icon:'🏺',items:['🏺','🪙','📜','🗿','🪬','🗡️','🏹','🛡️','⚱️','🧱','🔱','🪶','🪭','🧿','🪷','🗝️','⏳','🧭','🪵','🧰']},{id:'camping',name:'Campfire Quest',icon:'🏕️',items:['🏕️','⛺','🔥','🪵','🥾','🎒','🧭','🪓','🏞️','🌲','🦌','🦉','🪶','🥪','🍫','🪕','🌌','🔦','🧤','🗺️']},{id:'inventions',name:'Inventor’s Lab',icon:'🧪',items:['🔬','🧪','⚗️','🧬','🧫','🧯','🧠','🧰','📡','🔭','🪄','🧲','⚖️','🪛','🗜️','🔍','📐','🧷','🛠️','💭']}];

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

  const MatchRules = {categories, unlockXp, unlockLevel, titles, HELPER_COSTS, ROUND_SECONDS, levelShape, pairsFor,
    starTargets, starsFor, pairScore, winReward, loseConsolation, dailyPenalty, rankName, decksUnlockedAtLevel,
    decksUnlockedByXp, pickCategory, shuffle, levelFaces, layDeck, dailyMatchDeck};
  root.MatchRules = MatchRules;
  if (typeof module === "object" && module.exports) module.exports = MatchRules;
})(typeof window === "undefined" ? globalThis : window);

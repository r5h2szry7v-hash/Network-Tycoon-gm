// Tinker Factory (rebuild prototype): workshop 1, Mack's Garage, designed by hand. tools/tinker2/build-levels.mjs runs
// the solver on each and writes public/tinker2/levels.js with its par and answer.
// World 600 x 900, y down. segs: wooden planks [ax, ay, bx, by]. slots: spots for parts [x, y]. hand: parts given.
export default [
  {id: "1-1", name: "First roll", tip: "Get the ball into Pooch's bowl. Drag the ramp onto the glowing spot, then press Go.",
    start: {x: 70, y: 196, vx: 90}, goal: {x: 520, y: 790}, pooch: "left",
    segs: [[40, 210, 200, 240], [572, 520, 572, 800]], slots: [[310, 470]], hand: {ramp: 1}},
  {id: "1-2", name: "Turn it around", tip: "Tap a part on the machine to turn it around. Grab the golden bolt on the way for a star.",
    start: {x: 530, y: 196, vx: -90}, goal: {x: 80, y: 790}, pooch: "right", bolt: {x: 120, y: 540},
    segs: [[560, 210, 400, 240], [28, 520, 28, 800]], slots: [[290, 470]], hand: {ramp: 1}},
  {id: "1-3", name: "Catch and turn", tip: "A curve catches a falling ball and sends it zooming sideways.",
    start: {x: 300, y: 196, vx: -60}, goal: {x: 520, y: 790}, pooch: "left", bolt: {x: 300, y: 545},
    segs: [[360, 210, 110, 250], [36, 100, 36, 300], [150, 640, 430, 520], [572, 420, 572, 800]], slots: [[100, 560]], hand: {curve: 1, ramp: 1}},
  {id: "1-4", name: "Over the wall", tip: "A bumper bounces the ball away hard. Can it get over the wall?",
    start: {x: 70, y: 196, vx: 90}, goal: {x: 515, y: 790}, pooch: "behind", bolt: {x: 500, y: 470},
    segs: [[40, 210, 200, 240], [430, 620, 430, 840], [572, 420, 572, 800]], slots: [[360, 625]], hand: {bumper: 1, ramp: 1}},
  {id: "1-5", name: "Ball number two", tip: "The red button lets out a second ball. Both balls need a ramp.",
    start: {x: 70, y: 196, vx: 90}, goal: {x: 520, y: 790}, pooch: "left", bolt: {x: 190, y: 540},
    segs: [[40, 210, 200, 240], [28, 380, 28, 800], [28, 770, 160, 770], [160, 770, 160, 745]], slots: [[310, 470], [410, 680]],
    buttons: [{x: 90, y: 760, w: 64, drops: "d1"}], droppers: [{id: "d1", x: 430, y: 440}], hand: {ramp: 2}},
  {id: "1-6", name: "Down the stairs", tip: "Three spots, three parts. Which part goes where?",
    start: {x: 530, y: 150, vx: -90}, goal: {x: 470, y: 800}, pooch: "left", bolt: {x: 120, y: 470},
    segs: [[560, 165, 420, 190], [28, 300, 28, 640]], slots: [[370, 330], [150, 520], [350, 660]], hand: {ramp: 2, curve: 1}},
  {id: "1-7", name: "Lid on the bowl", tip: "Pooch's bowl has a lid. The red button opens it.",
    start: {x: 530, y: 150, vx: -90}, goal: {x: 300, y: 800}, pooch: "right", bolt: {x: 100, y: 520},
    segs: [[560, 165, 420, 190], [28, 380, 28, 600], [28, 560, 200, 600]], slots: [[370, 330], [230, 470]],
    buttons: [{x: 130, y: 570, w: 56, opens: "lid"}], gates: [{id: "lid", a: [252, 762], b: [348, 762]}], hand: {ramp: 1, bumper: 1}},
  {id: "1-8", name: "Mack's big machine", tip: "The big one! Ball one starts the machine, ball two finishes it.",
    start: {x: 530, y: 150, vx: -90}, goal: {x: 390, y: 800}, pooch: "left", bolt: {x: 250, y: 420},
    segs: [[560, 165, 420, 190], [28, 300, 28, 640], [466, 790, 572, 790], [466, 790, 466, 765], [572, 560, 572, 790]], slots: [[370, 330], [150, 520], [90, 300]],
    buttons: [{x: 525, y: 780, w: 56, drops: "d2"}], droppers: [{id: "d2", x: 90, y: 110}], hand: {ramp: 2, curve: 1}},
//END
];

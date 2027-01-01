const assert = require("node:assert/strict");
global.window = global;
for (const file of ["config","agent","buffs","debuffs","challenges","combo"]) require("../js/"+file);
const {AgentSystem: A, Challenges: C, DEBUFFS: D, BuffSystem: B} = Game;
const world = {w:360,h:520};
assert.deepEqual(Array.from({length:10}, (_, i) => Game.config.stageAt(i+1).level),
  [1,1,3,3,5,5,7,7,7,10]);
assert.deepEqual([0,29999,30000,69999,70000].map(ms => Game.config.paceAt(ms)),
  [1,1,1.05,1.05,1.10]);
let now = 0;
Game.elapsedMs = () => now;
A.init(world);
const start = type => {
  now = 0;
  Game.DebuffSystem.activeDebuffs = [{type, startTime:0, duration:Game.DEBUFF_INFO[type].duration}];
};
start(D.OVERTIME_MODE);
for (const [ms,expected] of [[0,0],[1625,0.5],[2200,1],[2970,0],[7200,1],[9999,0]]) {
  now=ms;
  assert.equal(C.eyelids,expected);
}
start(D.FOMO_SYNDROME);
for (const type of ["debt","tax"]) {
  now=0;
  assert.equal(C.disguise({x:0,type}).fake,false);
  now=400;
  assert.equal(C.disguise({x:0,type}).fake,true);
  assert.equal(C.disguise({x:0,type:"cash1000"}),null);
}
start(D.COFFEE_SHORTAGE);
const input = {mouseTargetX:null,direction:()=>1};
A.updatePosition(input,world,0.55,100);
assert.equal(A.agent.x,200.9);
now=3999;
assert(C.coffee);
A.updatePosition(input,world,0.55,100);
assert(A.agent.x>220);
input.mouseTargetX=50;
A.updatePosition(input,world,0.55,100);
assert(A.agent.x<210);
now=4000;
assert.equal(C.coffee,false);
A.updatePosition(input,world,1,100);
assert(A.agent.x<51);
start(D.REAL_ESTATE_BOOM);
A.init(world);
let hits=0;
const tick = t => {now=t; C.update(world,()=>hits++);};
tick(0);tick(1100);
assert.equal(hits,0);
tick(1250);tick(1350);
assert.equal(hits,1);
assert(C.protected);
A.updatePosition(input,world,1,100);
assert(A.agent.x<180);
tick(1750);
assert(!C.protected);
tick(3000);
A.agent.x=280;
tick(4250);
assert.equal(hits,1);
tick(6000);
B.activateBuff(Game.BUFFS.HALF,1500);
tick(7250);
assert.equal(hits,1);
tick(7500);
assert(!C.protected);
start(D.FIXED_EXPENSES);
Game.ItemSystem = {drops:[],addDrop(_,type){ this.drops.push({type}); }};
for(let i=0;i<12000;i+=50) tick(i);
assert.equal(Game.ItemSystem.drops.length,13);
assert.equal(new Set(Game.ItemSystem.drops.map(d=>d.title)).size,6);
assert(Game.ItemSystem.drops.every(d=>d.type==="expense"));
console.log("PASS eyelids, FOMO, keyboard, touch target, tower, immunity, expenses");

// Sample the center of each per-thousand interval, avoiding random test failures.
if (!global.navigator) global.navigator = { userAgent: "" };
require("../js/items");
const items = Game.ItemSystem;
const originalRandom = Math.random;
try {
  for (let level = 1; level <= 10; level++) {
    items.init();
    const counts = {};
    for (let i = -Game.config.INTRO_DROPS; i < 1000; i++) {
      Math.random = () => i < 0 ? 0 : (i + 0.5) / 1000;
      items.spawnOne(world, Game.config, null, level);
      const { type } = items.drops.pop();
      if (i < 0) assert(type.startsWith("cash"));
      if (type.startsWith("buff_")) counts[type] = (counts[type] || 0) + 1;
    }
    const expected = level < 3 ? {} : {
      buff_insurance: 15, buff_leave: 15, buff_half: 30, buff_stock_boom: 5,
    };
    if (level >= 3 && level <= 7) expected.buff_golden_time = 35;
    assert.deepEqual(counts, expected, "level " + level);
  }
} finally {
  Math.random = originalRandom;
}
console.log("PASS buff rates for levels 1-10, early leave only at levels 3-7");

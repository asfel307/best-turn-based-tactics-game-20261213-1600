// Emberfall Banner: shared state, unit classes and squad rosters.
'use strict';

var EF = {
  W: 1280, H: 800,
  COLS: 10, ROWS: 8, TILE: 72, BX: 16, BY: 68,
  screen: 'title',          // title | battle | victory | defeat
  phase: 'player',          // player | enemy
  stageIndex: 0,
  unlockedStage: 0,
  turn: 1,
  units: [],
  grid: [],
  selectedId: null,
  inspectId: null,
  mode: 'select',           // select | moved | fireball | heal
  cursor: { x: 1, y: 3 },
  hover: null,
  mouse: { x: -1, y: -1 },
  preview: null,            // { attackerId, defenderId }
  log: [],
  floaters: [],
  buttons: [],
  banner: null,             // { text, sub, until }
  help: false,
  muted: false,
  coverBanner: false,
  anim: null,
  enemyBusy: false,
  stats: { kills: 0, damage: 0, heals: 0, shotsFired: 0 },
  seed: 20261214,
  rngState: 20261214,
  startedAt: 0
};

function seedRandom(seed) {
  EF.seed = seed;
  EF.rngState = seed >>> 0;
}
// Deterministic mulberry-style generator so screenshot states stay stable.
function rand() {
  EF.rngState = (EF.rngState + 0x6D2B79F5) >>> 0;
  var t = EF.rngState;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
function tileKey(x, y) { return x + ',' + y; }
function manhattan(ax, ay, bx, by) { return Math.abs(ax - bx) + Math.abs(ay - by); }
function inBounds(x, y) { return x >= 0 && y >= 0 && x < EF.COLS && y < EF.ROWS; }

function unitById(id) {
  for (var i = 0; i < EF.units.length; i++) if (EF.units[i].id === id) return EF.units[i];
  return null;
}
function unitAt(x, y) {
  for (var i = 0; i < EF.units.length; i++) {
    var u = EF.units[i];
    if (u.hp > 0 && u.x === x && u.y === y) return u;
  }
  return null;
}
function aliveUnits(side) {
  return EF.units.filter(function (u) { return u.hp > 0 && (!side || u.side === side); });
}
function selectedUnit() { return EF.selectedId ? unitById(EF.selectedId) : null; }

function logMsg(text, color) {
  EF.log.push({ text: text, color: color || '#d7deea' });
  if (EF.log.length > 40) EF.log.shift();
}
function addFloater(x, y, text, color) {
  EF.floaters.push({ x: x, y: y, text: text, color: color || '#ffffff', born: performance.now() });
}
function showBanner(text, sub, ms) {
  EF.banner = { text: text, sub: sub || '', until: performance.now() + (ms || 1400) };
}

// Class templates: silhouette key, weapon reach and combat numbers.
var CLASSES = {
  knight: { label: 'Knight', icon: 'K', hp: 34, move: 4, minR: 1, maxR: 1, atk: 12, def: 6, spd: 5, skill: 8, evade: 4, ability: 'shield' },
  lancer: { label: 'Lancer', icon: 'L', hp: 28, move: 5, minR: 1, maxR: 2, atk: 10, def: 4, spd: 7, skill: 9, evade: 8, ability: null },
  archer: { label: 'Archer', icon: 'A', hp: 24, move: 4, minR: 2, maxR: 3, atk: 10, def: 3, spd: 8, skill: 11, evade: 10, ability: null },
  mage:   { label: 'Mage',   icon: 'M', hp: 22, move: 4, minR: 1, maxR: 2, atk: 12, def: 2, spd: 6, skill: 9, evade: 6, ability: 'fireball' },
  cleric: { label: 'Cleric', icon: 'C', hp: 24, move: 4, minR: 1, maxR: 1, atk: 6,  def: 3, spd: 6, skill: 7, evade: 7, ability: 'heal' },
  brigand:{ label: 'Brigand',icon: 'B', hp: 26, move: 4, minR: 1, maxR: 1, atk: 10, def: 3, spd: 6, skill: 7, evade: 7, ability: null },
  spearman:{label: 'Spearman',icon:'S', hp: 27, move: 4, minR: 1, maxR: 2, atk: 9,  def: 4, spd: 5, skill: 7, evade: 5, ability: null },
  bowman: { label: 'Bowman', icon: 'B', hp: 22, move: 4, minR: 2, maxR: 3, atk: 9,  def: 2, spd: 7, skill: 9, evade: 9, ability: null },
  hexer:  { label: 'Hexer',  icon: 'H', hp: 21, move: 4, minR: 1, maxR: 2, atk: 11, def: 2, spd: 6, skill: 8, evade: 6, ability: null },
  raider: { label: 'Raider', icon: 'R', hp: 29, move: 5, minR: 1, maxR: 1, atk: 11, def: 3, spd: 8, skill: 8, evade: 9, ability: null },
  guard:  { label: 'Guard',  icon: 'G', hp: 32, move: 3, minR: 1, maxR: 1, atk: 10, def: 6, spd: 4, skill: 7, evade: 3, ability: null },
  warlord:{ label: 'Warlord',icon: 'W', hp: 46, move: 4, minR: 1, maxR: 1, atk: 13, def: 6, spd: 6, skill: 10, evade: 5, ability: null }
};

var nextUnitId = 1;
function makeUnit(cls, name, side, x, y, bonus) {
  var c = CLASSES[cls];
  bonus = bonus || {};
  var u = {
    id: nextUnitId++, cls: cls, name: name, side: side, x: x, y: y,
    drawX: x, drawY: y,
    maxHp: c.hp + (bonus.hp || 0), hp: c.hp + (bonus.hp || 0),
    move: c.move, minR: c.minR, maxR: c.maxR,
    atk: c.atk + (bonus.atk || 0), def: c.def + (bonus.def || 0),
    spd: c.spd, skill: c.skill, evade: c.evade,
    ability: c.ability, cooldown: 0, acted: false, shieldBuff: 0,
    lord: !!bonus.lord, boss: !!bonus.boss
  };
  return u;
}

function makePlayerSquad(spots) {
  return [
    makeUnit('knight', 'Alden', 'player', spots[0][0], spots[0][1], { lord: true }),
    makeUnit('lancer', 'Mira', 'player', spots[1][0], spots[1][1]),
    makeUnit('archer', 'Bram', 'player', spots[2][0], spots[2][1]),
    makeUnit('mage', 'Sera', 'player', spots[3][0], spots[3][1]),
    makeUnit('cleric', 'Lina', 'player', spots[4][0], spots[4][1])
  ];
}

function makeEnemyForce(spots, stageIndex) {
  var hard = stageIndex > 0;
  var b = hard ? { hp: 6, atk: 2, def: 1 } : {};
  var bossBonus = hard ? { hp: 14, atk: 3, def: 1, boss: true } : { boss: true };
  return [
    makeUnit('brigand', 'Vex', 'enemy', spots[0][0], spots[0][1], b),
    makeUnit('spearman', 'Odo', 'enemy', spots[1][0], spots[1][1], b),
    makeUnit('bowman', 'Rook', 'enemy', spots[2][0], spots[2][1], b),
    makeUnit('hexer', 'Morg', 'enemy', spots[3][0], spots[3][1], b),
    makeUnit('raider', 'Skarn', 'enemy', spots[4][0], spots[4][1], b),
    makeUnit('guard', 'Baldric', 'enemy', spots[5][0], spots[5][1], b),
    makeUnit('warlord', hard ? 'Warlord Kargath' : 'Warlord Karg', 'enemy', spots[6][0], spots[6][1], bossBonus)
  ];
}

// Terrain rules and the two stage maps. One character per tile:
// . plains, F forest, H hills, W water, T fort.
'use strict';

var TERRAIN = {
  '.': { name: 'Plains', cost: 1, def: 0, evade: 0, heal: 0, passable: true },
  'F': { name: 'Forest', cost: 2, def: 2, evade: 20, heal: 0, passable: true },
  'H': { name: 'Hills', cost: 2, def: 1, evade: 10, heal: 0, passable: true },
  'W': { name: 'Water', cost: 99, def: 0, evade: 0, heal: 0, passable: false },
  'T': { name: 'Fort', cost: 1, def: 3, evade: 15, heal: 4, passable: true }
};

var STAGES = [
  {
    name: 'Stage 1: Emberford Crossing',
    objective: "Defeat the Warlord's force",
    map: [
      '..F....F..',
      '.F..WW..H.',
      '....W..F..',
      '.H......T.',
      '....W..F..',
      '.F..WW....',
      '..H.WW..F.',
      '....F.....'
    ],
    players: [[1, 3], [1, 4], [0, 2], [0, 5], [1, 5]],
    enemies: [[7, 1], [6, 4], [9, 2], [7, 6], [6, 2], [7, 3], [8, 3]]
  },
  {
    name: 'Stage 2: The Ashen Ford',
    objective: "Defeat the Warlord's force",
    map: [
      '.F..H...F.',
      '...WWWW...',
      '.H.W..W.F.',
      '....FF..T.',
      '..F....H..',
      '.W.WW.W...',
      '...W..W.F.',
      '.H..F...H.'
    ],
    players: [[0, 4], [1, 4], [0, 3], [1, 5], [0, 5]],
    enemies: [[6, 4], [7, 2], [9, 4], [6, 6], [8, 5], [7, 3], [8, 3]]
  }
];

function terrainChar(x, y) {
  if (!inBounds(x, y)) return 'W';
  return EF.grid[y][x];
}
function terrainAt(x, y) { return TERRAIN[terrainChar(x, y)]; }
function terrainOfUnit(unit) { return terrainAt(unit.x, unit.y); }

// Archers standing on hills shoot one tile farther.
function effectiveMaxRange(unit, x, y) {
  var bonus = (unit.cls === 'archer' || unit.cls === 'bowman') && terrainChar(x, y) === 'H' ? 1 : 0;
  return unit.maxR + bonus;
}

function loadStage(stageIndex) {
  var stage = STAGES[stageIndex];
  EF.stageIndex = stageIndex;
  EF.grid = stage.map.map(function (row) { return row.split(''); });
  nextUnitId = 1;
  EF.units = makePlayerSquad(stage.players).concat(makeEnemyForce(stage.enemies, stageIndex));
  EF.turn = 1;
  EF.phase = 'player';
  EF.selectedId = null;
  EF.inspectId = null;
  EF.mode = 'select';
  EF.preview = null;
  EF.floaters = [];
  EF.anim = null;
  EF.enemyBusy = false;
  EF.stats = { kills: 0, damage: 0, heals: 0, shotsFired: 0 };
  EF.log = [];
  EF.cursor = { x: stage.players[0][0], y: stage.players[0][1] };
  logMsg(stage.name + '. ' + stage.objective + '.', '#ffd98a');
  logMsg('Select a blue unit. Blue tiles: move. Red tiles: attack range.', '#9fb4d8');
  logMsg('If Alden the Knight falls, the banner falls with him.', '#9fb4d8');
}

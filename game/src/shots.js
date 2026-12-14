// Deterministic screenshot states (?shot=cover|battle|preview|victory).
// Fixed seed and hand-placed units so renders are stable between runs.
'use strict';

function shotUnit(name) {
  return EF.units.filter(function (u) { return u.name === name; })[0];
}
function placeUnit(name, x, y, hp) {
  var u = shotUnit(name);
  if (!u) return null;
  u.x = x; u.y = y; u.drawX = x; u.drawY = y;
  if (hp !== undefined) u.hp = hp;
  return u;
}

// Shared mid-battle tableau: heroes have crossed the river, both sides hurt.
function midBattleTableau() {
  seedRandom(20261214);
  loadStage(0);
  EF.screen = 'battle';
  EF.phase = 'player';
  placeUnit('Alden', 3, 3, 27);
  placeUnit('Mira', 4, 3, 21);
  placeUnit('Bram', 1, 3, 24);   // archer on hills: +1 range
  placeUnit('Sera', 2, 5, 18);
  placeUnit('Lina', 3, 5, 24);
  placeUnit('Vex', 6, 3, 14);
  placeUnit('Odo', 6, 4, 20);
  placeUnit('Rook', 9, 2, 22);
  placeUnit('Morg', 7, 6, 21);
  placeUnit('Skarn', 6, 2, 17);
  placeUnit('Baldric', 7, 4, 32);
  placeUnit('Warlord Karg', 8, 3, 46); // on the fort
  EF.log = [];
  logMsg('Bram shoots Vex for 7 from the hills (88% hit).', '#b8e6b0');
  logMsg('Counter misses: Vex cannot reach Bram at this range.', '#c9d4e8');
  logMsg('Sera\'s Fireball catches Skarn for 9.', '#ffb26b');
  logMsg('Mira is selected. Blue: move, red: spear reach 2.', '#ffd98a');
}

function applyShot(shot) {
  if (shot === 'cover') {
    midBattleTableau();
    EF.turn = 3;
    EF.coverBanner = true;
    var mira = shotUnit('Mira');
    EF.selectedId = mira.id;
    EF.inspectId = mira.id;
    EF.mode = 'select';
    EF.cursor = { x: mira.x, y: mira.y };
    EF.hover = { x: 5, y: 3 };
  } else if (shot === 'battle') {
    midBattleTableau();
    EF.turn = 4;
    placeUnit('Alden', 4, 4, 22);
    placeUnit('Mira', 5, 3, 16);
    placeUnit('Vex', 6, 3, 9);
    shotUnit('Bram').acted = true;
    shotUnit('Sera').cooldown = 2;
    var mira2 = shotUnit('Mira');
    EF.selectedId = mira2.id;
    EF.inspectId = mira2.id;
    EF.mode = 'select';
    EF.cursor = { x: mira2.x, y: mira2.y };
    EF.hover = { x: 5, y: 4 };
    EF.log = [];
    logMsg('Turn 4: player phase. Bram has acted (dimmed).', '#ffd98a');
    logMsg('Raider Skarn hits Mira for 7 (81% hit).', '#ffb3a3');
    logMsg('Lina heals Alden for 12 HP.', '#a8ecc0');
    logMsg('Mira can strike Vex or Odo with her spear (reach 2).', '#c9d4e8');
  } else if (shot === 'preview') {
    midBattleTableau();
    EF.turn = 6;
    placeUnit('Alden', 7, 3, 25);
    placeUnit('Mira', 5, 3, 19);
    placeUnit('Bram', 5, 2, 20);
    placeUnit('Sera', 3, 5, 18);
    placeUnit('Lina', 6, 5, 24);
    placeUnit('Vex', 6, 2, 8);
    placeUnit('Odo', 6, 4, 12);
    placeUnit('Baldric', 7, 4, 24);
    placeUnit('Warlord Karg', 8, 3, 31);
    var alden = shotUnit('Alden');
    var boss = shotUnit('Warlord Karg');
    EF.selectedId = alden.id;
    EF.inspectId = alden.id;
    EF.mode = 'moved';
    EF.cursor = { x: boss.x, y: boss.y };
    EF.hover = { x: boss.x, y: boss.y };
    EF.preview = { attackerId: alden.id, defenderId: boss.id };
    EF.log = [];
    logMsg('Alden advances to the fort gate.', '#c9d4e8');
    logMsg('The Warlord holds the fort: +3 DEF, 15% evade, heals 4/turn.', '#c9a3ff');
    logMsg('Preview the blow, then click the Warlord to attack.', '#ffd98a');
  } else if (shot === 'victory') {
    midBattleTableau();
    EF.turn = 8;
    placeUnit('Alden', 7, 3, 19);
    placeUnit('Mira', 7, 4, 14);
    placeUnit('Bram', 6, 2, 20);
    placeUnit('Sera', 6, 5, 12);
    placeUnit('Lina', 6, 4, 24);
    ['Vex', 'Odo', 'Rook', 'Morg', 'Skarn', 'Baldric', 'Warlord Karg'].forEach(function (name) {
      shotUnit(name).hp = 0;
    });
    EF.stats = { kills: 7, damage: 168, heals: 24, shotsFired: 31 };
    EF.selectedId = null;
    EF.preview = null;
    EF.screen = 'victory';
    EF.unlockedStage = 1;
    EF.log = [];
    logMsg('Alden hits Warlord Karg for 3 (79% hit).', '#b8e6b0');
    logMsg('Warlord Karg has fallen to Alden.', '#ff9a8a');
    logMsg('Victory! The Warlord\'s force is broken.', '#ffd98a');
  }
}

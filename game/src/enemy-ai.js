// Enemy phase AI: advance on the nearest hero, strike the weakest hero
// in reach, and the Warlord holds his fort until a hero comes close.
'use strict';

function weakestInRange(enemy, x, y) {
  var targets = enemiesInRangeFrom(enemy, x, y);
  if (!targets.length) return null;
  targets.sort(function (a, b) { return a.hp - b.hp; });
  return targets[0];
}

function nearestPlayer(unit) {
  var best = null, bestDist = 999;
  aliveUnits('player').forEach(function (p) {
    var d = manhattan(unit.x, unit.y, p.x, p.y);
    if (d < bestDist) { bestDist = d; best = p; }
  });
  return { unit: best, dist: bestDist };
}

// Pick the reachable tile that best sets up an attack, else closes distance.
function chooseEnemyMove(enemy) {
  var range = moveRangeTiles(enemy);
  var bestTile = { x: enemy.x, y: enemy.y };
  var bestScore = -Infinity;
  range.tiles.forEach(function (t) {
    if (!t.canStop) return;
    var near = nearestPlayer({ x: t.x, y: t.y });
    var score = -near.dist * 10 - t.cost;
    var target = weakestInRange(enemy, t.x, t.y);
    if (target) score += 100 + (40 - target.hp); // prefer hitting the weakest
    score += terrainAt(t.x, t.y).def * 3 + terrainAt(t.x, t.y).evade / 10;
    if (score > bestScore) { bestScore = score; bestTile = t; }
  });
  return bestTile;
}

function enemyAct(enemy) {
  if (enemy.hp <= 0 || EF.screen !== 'battle') return;
  EF.inspectId = enemy.id;
  var near = nearestPlayer(enemy);
  if (enemy.boss && near.dist > 4 && terrainChar(enemy.x, enemy.y) === 'T') {
    logMsg(enemy.name + ' holds the fort, waiting.', '#c9a3ff');
    return;
  }
  var target = weakestInRange(enemy, enemy.x, enemy.y);
  if (!target) {
    var dest = chooseEnemyMove(enemy);
    if (dest.x !== enemy.x || dest.y !== enemy.y) {
      logMsg(enemy.name + ' advances toward ' + (near.unit ? near.unit.name : 'the banner') + '.', '#c9d4e8');
      enemy.x = dest.x; enemy.y = dest.y;
      enemy.drawX = dest.x; enemy.drawY = dest.y;
      playSound('move');
    }
    target = weakestInRange(enemy, enemy.x, enemy.y);
  }
  if (target) resolveAttack(enemy, target);
  enemy.acted = true;
}

// Runs each living enemy in initiative order with a short pause between
// actions so the player can follow what happened.
function enemyPhase() {
  EF.phase = 'enemy';
  EF.selectedId = null;
  EF.preview = null;
  EF.mode = 'select';
  fortHealing('enemy');
  showBanner('ENEMY PHASE', "The Warlord's force moves", 1100);
  playSound('enemy');
  var queue = turnOrder().filter(function (u) { return u.side === 'enemy'; });
  EF.enemyBusy = true;
  var step = function () {
    if (EF.screen !== 'battle') { EF.enemyBusy = false; return; }
    var next = queue.shift();
    if (!next) {
      EF.enemyBusy = false;
      startPlayerPhase();
      return;
    }
    if (next.hp > 0) enemyAct(next);
    setTimeout(step, 520);
  };
  setTimeout(step, 650);
}

function startPlayerPhase() {
  EF.turn++;
  EF.phase = 'player';
  EF.units.forEach(function (u) { u.acted = false; });
  tickCooldowns();
  fortHealing('player');
  var first = aliveUnits('player').filter(function (u) { return !u.acted; })[0];
  if (first) EF.cursor = { x: first.x, y: first.y };
  showBanner('PLAYER PHASE', 'Turn ' + EF.turn + ' - move your banner', 1100);
  logMsg('--- Turn ' + EF.turn + ': player phase ---', '#ffd98a');
  playSound('player');
}

// Movement and weapon reach. Movement is Dijkstra over terrain costs:
// forest and hills cost 2, water is impassable, enemies block passage,
// allies may be passed through but nobody may stop on an occupied tile.
'use strict';

function moveRangeTiles(unit) {
  var best = {};   // key -> cheapest cost to enter
  var parent = {}; // key -> previous key, for path drawing/animation
  var startKey = tileKey(unit.x, unit.y);
  best[startKey] = 0;
  var frontier = [{ x: unit.x, y: unit.y, cost: 0 }];
  while (frontier.length) {
    frontier.sort(function (a, b) { return a.cost - b.cost; });
    var cur = frontier.shift();
    if (cur.cost > best[tileKey(cur.x, cur.y)]) continue;
    var dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    for (var i = 0; i < dirs.length; i++) {
      var nx = cur.x + dirs[i][0], ny = cur.y + dirs[i][1];
      if (!inBounds(nx, ny)) continue;
      var terr = terrainAt(nx, ny);
      if (!terr.passable) continue;
      var occupant = unitAt(nx, ny);
      if (occupant && occupant.side !== unit.side) continue; // enemies block
      var cost = cur.cost + terr.cost;
      if (cost > unit.move) continue;
      var k = tileKey(nx, ny);
      if (best[k] === undefined || cost < best[k]) {
        best[k] = cost;
        parent[k] = tileKey(cur.x, cur.y);
        frontier.push({ x: nx, y: ny, cost: cost });
      }
    }
  }
  var tiles = [];
  Object.keys(best).forEach(function (k) {
    var parts = k.split(',');
    var x = +parts[0], y = +parts[1];
    var occ = unitAt(x, y);
    tiles.push({
      x: x, y: y, cost: best[k],
      canStop: !occ || occ.id === unit.id
    });
  });
  return { tiles: tiles, cost: best, parent: parent };
}

function pathToTile(unit, range, tx, ty) {
  var path = [];
  var k = tileKey(tx, ty);
  var guard = 0;
  while (k && guard++ < 40) {
    var parts = k.split(',');
    path.unshift({ x: +parts[0], y: +parts[1] });
    if (k === tileKey(unit.x, unit.y)) break;
    k = range.parent[k];
  }
  return path;
}

// Every tile this unit could strike from position (x, y).
function attackRangeTiles(unit, x, y) {
  var maxR = effectiveMaxRange(unit, x, y);
  var tiles = [];
  for (var ty = 0; ty < EF.ROWS; ty++) {
    for (var tx = 0; tx < EF.COLS; tx++) {
      var d = manhattan(x, y, tx, ty);
      if (d >= unit.minR && d <= maxR) tiles.push({ x: tx, y: ty });
    }
  }
  return tiles;
}

function canAttackFrom(unit, x, y, target) {
  var d = manhattan(x, y, target.x, target.y);
  return d >= unit.minR && d <= effectiveMaxRange(unit, x, y);
}

function enemiesInRangeFrom(unit, x, y) {
  return aliveUnits().filter(function (u) {
    return u.side !== unit.side && canAttackFrom(unit, x, y, u);
  });
}

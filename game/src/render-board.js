// Battlefield rendering: terrain tiles with readable icons, the blue
// move-range and red attack-range overlays, cursor and path preview.
'use strict';

function tilePx(x) { return EF.BX + x * EF.TILE; }
function tilePy(y) { return EF.BY + y * EF.TILE; }

function drawTerrainTile(ctx, x, y, now) {
  var px = tilePx(x), py = tilePy(y), T = EF.TILE;
  var ch = terrainChar(x, y);
  var checker = (x + y) % 2 === 0;
  if (ch === '.') {
    ctx.fillStyle = checker ? '#5d7d43' : '#55753d';
    ctx.fillRect(px, py, T, T);
    ctx.fillStyle = 'rgba(255,255,220,0.10)';
    for (var i = 0; i < 3; i++) {
      var gx = px + 12 + ((x * 29 + y * 17 + i * 23) % 48);
      var gy = py + 14 + ((x * 13 + y * 31 + i * 19) % 44);
      ctx.fillRect(gx, gy, 2, 6); ctx.fillRect(gx + 4, gy + 2, 2, 5);
    }
  } else if (ch === 'F') {
    ctx.fillStyle = checker ? '#3e6338' : '#38602f';
    ctx.fillRect(px, py, T, T);
    drawTree(ctx, px + 20, py + 40, 1.0);
    drawTree(ctx, px + 48, py + 34, 0.85);
    drawTree(ctx, px + 35, py + 56, 0.7);
  } else if (ch === 'H') {
    ctx.fillStyle = checker ? '#8a7a52' : '#827149';
    ctx.fillRect(px, py, T, T);
    ctx.fillStyle = '#a08c5e';
    ctx.beginPath();
    ctx.moveTo(px + 6, py + 58); ctx.lineTo(px + 36, py + 16); ctx.lineTo(px + 66, py + 58);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#c9b98a';
    ctx.beginPath();
    ctx.moveTo(px + 27, py + 29); ctx.lineTo(px + 36, py + 16); ctx.lineTo(px + 45, py + 29);
    ctx.lineTo(px + 36, py + 34); ctx.closePath(); ctx.fill();
  } else if (ch === 'W') {
    ctx.fillStyle = checker ? '#2b5d8a' : '#28567f';
    ctx.fillRect(px, py, T, T);
    ctx.strokeStyle = 'rgba(190,225,255,0.55)';
    ctx.lineWidth = 2;
    for (var w = 0; w < 3; w++) {
      var wy = py + 18 + w * 18 + Math.sin(now / 700 + x + w) * 2;
      ctx.beginPath();
      ctx.moveTo(px + 10, wy);
      ctx.quadraticCurveTo(px + 24, wy - 5, px + 38, wy);
      ctx.quadraticCurveTo(px + 50, wy + 5, px + 62, wy);
      ctx.stroke();
    }
  } else if (ch === 'T') {
    ctx.fillStyle = '#6e6a63';
    ctx.fillRect(px, py, T, T);
    ctx.fillStyle = '#8d8880';
    ctx.fillRect(px + 8, py + 22, 56, 42);
    ctx.fillStyle = '#7a756d';
    for (var b = 0; b < 4; b++) ctx.fillRect(px + 8 + b * 15, py + 14, 9, 10);
    ctx.fillStyle = '#4c463f';
    ctx.fillRect(px + 29, py + 42, 14, 22);
    ctx.fillStyle = '#c0392b';
    ctx.beginPath();
    ctx.moveTo(px + 36, py + 2); ctx.lineTo(px + 52, py + 7); ctx.lineTo(px + 36, py + 12);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#3a352f'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(px + 36, py + 2); ctx.lineTo(px + 36, py + 16); ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(16,22,16,0.35)';
  ctx.lineWidth = 1;
  ctx.strokeRect(px + 0.5, py + 0.5, T - 1, T - 1);
}

function drawTree(ctx, cx, baseY, s) {
  ctx.fillStyle = '#5a4030';
  ctx.fillRect(cx - 2 * s, baseY - 8 * s, 4 * s, 9 * s);
  ctx.fillStyle = '#244d26';
  ctx.beginPath();
  ctx.moveTo(cx - 13 * s, baseY - 6 * s);
  ctx.lineTo(cx, baseY - 34 * s);
  ctx.lineTo(cx + 13 * s, baseY - 6 * s);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#2f6132';
  ctx.beginPath();
  ctx.moveTo(cx - 9 * s, baseY - 18 * s);
  ctx.lineTo(cx, baseY - 40 * s);
  ctx.lineTo(cx + 9 * s, baseY - 18 * s);
  ctx.closePath(); ctx.fill();
}

function overlayTile(ctx, x, y, fill, stroke) {
  var px = tilePx(x), py = tilePy(y);
  ctx.fillStyle = fill;
  ctx.fillRect(px + 2, py + 2, EF.TILE - 4, EF.TILE - 4);
  if (stroke) {
    ctx.strokeStyle = stroke; ctx.lineWidth = 2;
    ctx.strokeRect(px + 2.5, py + 2.5, EF.TILE - 5, EF.TILE - 5);
  }
}

function drawOverlays(ctx) {
  var unit = selectedUnit();
  if (!unit || EF.screen !== 'battle' || EF.phase !== 'player') return;
  if (EF.mode === 'fireball') {
    for (var y = 0; y < EF.ROWS; y++) for (var x = 0; x < EF.COLS; x++) {
      if (manhattan(unit.x, unit.y, x, y) <= ABILITIES.fireball.range) {
        overlayTile(ctx, x, y, 'rgba(255,140,40,0.20)', null);
      }
    }
    var h = EF.hover || EF.cursor;
    fireballArea(h.x, h.y).forEach(function (c) {
      overlayTile(ctx, c.x, c.y, 'rgba(255,90,20,0.45)', '#ffb26b');
    });
    return;
  }
  if (EF.mode === 'heal') {
    aliveUnits('player').forEach(function (ally) {
      if (manhattan(unit.x, unit.y, ally.x, ally.y) <= ABILITIES.heal.range) {
        overlayTile(ctx, ally.x, ally.y, 'rgba(90,230,140,0.35)', '#7be495');
      }
    });
    return;
  }
  if (EF.mode === 'select') {
    var range = moveRangeTiles(unit);
    range.tiles.forEach(function (t) {
      if (t.x === unit.x && t.y === unit.y) return;
      overlayTile(ctx, t.x, t.y,
        t.canStop ? 'rgba(70,150,255,0.30)' : 'rgba(70,150,255,0.14)',
        t.canStop ? 'rgba(160,205,255,0.8)' : null);
    });
    // Path dots toward the hovered reachable tile.
    var hov = EF.hover || EF.cursor;
    if (range.cost[tileKey(hov.x, hov.y)] !== undefined) {
      ctx.fillStyle = '#ffffff';
      pathToTile(unit, range, hov.x, hov.y).forEach(function (p) {
        ctx.beginPath();
        ctx.arc(tilePx(p.x) + 36, tilePy(p.y) + 36, 4, 0, Math.PI * 2);
        ctx.fill();
      });
    }
  }
  // Red attack range from the unit's current tile, always translucent.
  attackRangeTiles(unit, unit.x, unit.y).forEach(function (t) {
    var victim = unitAt(t.x, t.y);
    if (victim && victim.side !== unit.side) {
      overlayTile(ctx, t.x, t.y, 'rgba(255,60,50,0.34)', '#ff8a7a');
    } else if (!victim) {
      overlayTile(ctx, t.x, t.y, 'rgba(255,60,50,0.13)', null);
    }
  });
}

function drawBoard(ctx, now) {
  ctx.fillStyle = '#10151f';
  ctx.fillRect(EF.BX - 6, EF.BY - 6, EF.COLS * EF.TILE + 12, EF.ROWS * EF.TILE + 12);
  for (var y = 0; y < EF.ROWS; y++) {
    for (var x = 0; x < EF.COLS; x++) drawTerrainTile(ctx, x, y, now);
  }
  drawOverlays(ctx);
  // Cursor frame.
  var c = EF.hover || EF.cursor;
  if (EF.screen === 'battle') {
    ctx.strokeStyle = '#ffe27a';
    ctx.lineWidth = 3;
    ctx.strokeRect(tilePx(c.x) + 2, tilePy(c.y) + 2, EF.TILE - 4, EF.TILE - 4);
  }
  drawAllUnits(ctx, now);
  drawFloaters(ctx, now);
}

function drawFloaters(ctx, now) {
  EF.floaters = EF.floaters.filter(function (f) { return now - f.born < 1500; });
  ctx.textAlign = 'center';
  EF.floaters.forEach(function (f) {
    var age = (now - f.born) / 1500;
    ctx.globalAlpha = 1 - age * age;
    ctx.font = 'bold 24px system-ui, sans-serif';
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(10,10,16,0.85)';
    var fx = tilePx(f.x) + 36, fy = tilePy(f.y) + 22 - age * 26;
    ctx.strokeText(f.text, fx, fy);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, fx, fy);
    ctx.globalAlpha = 1;
  });
}

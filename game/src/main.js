// Emberfall Banner entry point: input (mouse + keyboard), selection and
// movement flow, phase control and the render loop.
'use strict';

var canvas = document.getElementById('game');
var ctx = canvas.getContext('2d');

function startBattle(stageIndex) {
  seedRandom(20261214 + stageIndex * 7919);
  loadStage(stageIndex);
  EF.screen = 'battle';
  EF.coverBanner = false;
  EF.startedAt = performance.now();
  showBanner('PLAYER PHASE', 'Turn 1 - ' + STAGES[stageIndex].objective, 1300);
  playSound('player');
}

function selectUnit(unit) {
  EF.selectedId = unit.id;
  EF.inspectId = unit.id;
  EF.mode = 'select';
  EF.preview = null;
  EF.cursor = { x: unit.x, y: unit.y };
  playSound('select');
  logMsg(unit.name + ' selected. Blue: move, red: attack range.', '#9fb4d8');
}

function finishUnit(unit) {
  unit.acted = true;
  EF.selectedId = null;
  EF.mode = 'select';
  EF.preview = null;
  if (EF.screen === 'battle' && aliveUnits('player').every(function (u) { return u.acted; })) {
    logMsg('All heroes have acted. Press E or END TURN.', '#ffd98a');
  }
}

function moveSelectedTo(unit, tx, ty) {
  var range = moveRangeTiles(unit);
  var path = pathToTile(unit, range, tx, ty);
  unit.x = tx; unit.y = ty;
  EF.mode = 'moved';
  EF.preview = null;
  playSound('move');
  if (path.length > 1) {
    EF.anim = { unit: unit, path: path, index: 0, t: 0 };
  } else {
    unit.drawX = tx; unit.drawY = ty;
  }
  var foes = enemiesInRangeFrom(unit, tx, ty);
  logMsg(unit.name + ' moves to ' + terrainAt(tx, ty).name + '.' +
    (foes.length ? ' Foes in range: ' + foes.map(function (f) { return f.name; }).join(', ') + '.'
                 : ' No foe in range: use an ability or Wait.'), '#c9d4e8');
}

function updatePreviewFor(x, y) {
  var unit = selectedUnit();
  EF.preview = null;
  if (!unit || EF.phase !== 'player' || EF.screen !== 'battle') return;
  if (EF.mode !== 'select' && EF.mode !== 'moved') return;
  var target = unitAt(x, y);
  if (target && target.side === 'enemy' && canAttackFrom(unit, unit.x, unit.y, target)) {
    EF.preview = { attackerId: unit.id, defenderId: target.id };
  }
}

function clickTile(x, y) {
  if (EF.screen !== 'battle' || EF.phase !== 'player' || EF.enemyBusy || EF.anim) return;
  EF.cursor = { x: x, y: y };
  var clicked = unitAt(x, y);
  var unit = selectedUnit();

  if (unit && EF.mode === 'fireball') {
    if (manhattan(unit.x, unit.y, x, y) <= ABILITIES.fireball.range) {
      castFireball(unit, x, y);
      finishUnit(unit);
    } else { playSound('deny'); logMsg('Fireball reaches 3 tiles. Pick a closer tile.', '#ff9a8a'); }
    return;
  }
  if (unit && EF.mode === 'heal') {
    if (clicked && clicked.side === 'player' &&
        manhattan(unit.x, unit.y, x, y) <= ABILITIES.heal.range) {
      healAlly(unit, clicked);
      finishUnit(unit);
    } else { playSound('deny'); logMsg('Choose an ally within 2 tiles to heal.', '#ff9a8a'); }
    return;
  }

  if (unit && EF.mode === 'moved') {
    if (clicked && clicked.side === 'enemy' && canAttackFrom(unit, unit.x, unit.y, clicked)) {
      resolveAttack(unit, clicked);
      finishUnit(unit);
    } else if (clicked && clicked.id === unit.id) {
      logMsg(unit.name + ' waits. (Or click a red foe / ability.)', '#9fb4d8');
    } else {
      playSound('deny');
    }
    return;
  }

  if (unit && EF.mode === 'select') {
    if (clicked && clicked.side === 'enemy' && canAttackFrom(unit, unit.x, unit.y, clicked)) {
      resolveAttack(unit, clicked);
      finishUnit(unit);
      return;
    }
    if (clicked && clicked.side === 'player' && !clicked.acted && clicked.id !== unit.id) {
      selectUnit(clicked);
      return;
    }
    if (clicked && clicked.id === unit.id) {
      EF.mode = 'moved';
      logMsg(unit.name + ' holds position. Attack, use an ability, or Wait.', '#c9d4e8');
      playSound('select');
      return;
    }
    var range = moveRangeTiles(unit);
    var tile = range.tiles.filter(function (t) { return t.x === x && t.y === y; })[0];
    if (tile && tile.canStop && !clicked) {
      moveSelectedTo(unit, x, y);
      return;
    }
    playSound('deny');
    if (clicked) EF.inspectId = clicked.id;
    return;
  }

  if (clicked && clicked.side === 'player' && !clicked.acted) {
    selectUnit(clicked);
  } else if (clicked) {
    EF.inspectId = clicked.id;
    playSound('select');
    if (clicked.side === 'player' && clicked.acted) {
      logMsg(clicked.name + ' has already acted this turn.', '#9fb4d8');
    }
  }
}

function handleAction(action) {
  ensureAudio();
  if (action === 'mute') { toggleMute(); return; }
  if (action === 'help') { EF.help = !EF.help; return; }
  if (action === 'start') { startBattle(0); return; }
  if (action === 'startStage2') { startBattle(1); return; }
  if (action === 'nextStage') { startBattle(1); return; }
  if (action === 'restart') { startBattle(EF.screen === 'victory' ? 0 : EF.stageIndex); return; }
  if (EF.screen !== 'battle' || EF.phase !== 'player' || EF.enemyBusy) return;
  if (action === 'endTurn') {
    EF.selectedId = null; EF.preview = null; EF.mode = 'select';
    logMsg('You end the turn.', '#ffd98a');
    enemyPhase();
    return;
  }
  if (action === 'wait') {
    var unit = selectedUnit();
    if (unit) { logMsg(unit.name + ' waits.', '#9fb4d8'); finishUnit(unit); }
    return;
  }
  if (action.indexOf('ability:') === 0) {
    var key = action.split(':')[1];
    var caster = selectedUnit();
    if (!caster || caster.ability !== key || !abilityReady(caster)) { playSound('deny'); return; }
    if (key === 'shield') {
      shieldWall(caster);
      finishUnit(caster);
    } else {
      EF.mode = key; // fireball | heal targeting
      EF.preview = null;
      logMsg(ABILITIES[key].name + ': ' + ABILITIES[key].blurb + '. Click a target, Esc cancels.', '#ffd98a');
      playSound('select');
    }
  }
}

function canvasPos(evt) {
  var rect = canvas.getBoundingClientRect();
  return {
    x: (evt.clientX - rect.left) * (EF.W / rect.width),
    y: (evt.clientY - rect.top) * (EF.H / rect.height)
  };
}

canvas.addEventListener('mousemove', function (evt) {
  var pos = canvasPos(evt);
  EF.mouse = pos;
  var tx = Math.floor((pos.x - EF.BX) / EF.TILE);
  var ty = Math.floor((pos.y - EF.BY) / EF.TILE);
  if (inBounds(tx, ty) && pos.x >= EF.BX && pos.y >= EF.BY) {
    EF.hover = { x: tx, y: ty };
    updatePreviewFor(tx, ty);
  } else {
    EF.hover = null;
  }
});

canvas.addEventListener('click', function (evt) {
  ensureAudio();
  var pos = canvasPos(evt);
  for (var i = EF.buttons.length - 1; i >= 0; i--) {
    var b = EF.buttons[i];
    if (pos.x >= b.x && pos.x < b.x + b.w && pos.y >= b.y && pos.y < b.y + b.h) {
      if (!b.disabled) handleAction(b.action);
      else playSound('deny');
      return;
    }
  }
  var tx = Math.floor((pos.x - EF.BX) / EF.TILE);
  var ty = Math.floor((pos.y - EF.BY) / EF.TILE);
  if (inBounds(tx, ty) && pos.x >= EF.BX && pos.y >= EF.BY) clickTile(tx, ty);
});

function cycleUnits() {
  var ready = aliveUnits('player').filter(function (u) { return !u.acted; });
  if (!ready.length) return;
  var idx = 0;
  if (EF.selectedId) {
    for (var i = 0; i < ready.length; i++) if (ready[i].id === EF.selectedId) idx = i + 1;
  }
  selectUnit(ready[idx % ready.length]);
}

document.addEventListener('keydown', function (evt) {
  var key = evt.key.toLowerCase();
  ensureAudio();
  if (key === 'm') { toggleMute(); return; }
  if (key === 'h') { EF.help = !EF.help; return; }
  if (EF.help) { if (key === 'escape') EF.help = false; return; }
  if (EF.screen === 'title') {
    if (key === 'enter' || key === ' ') { evt.preventDefault(); startBattle(0); }
    return;
  }
  if (EF.screen === 'victory' || EF.screen === 'defeat') {
    if (key === 'enter' || key === ' ') {
      evt.preventDefault();
      if (EF.screen === 'victory' && EF.stageIndex === 0) startBattle(1);
      else startBattle(EF.screen === 'victory' ? 0 : EF.stageIndex);
    }
    return;
  }
  if (key === 'tab') { evt.preventDefault(); cycleUnits(); return; }
  if (key === 'e') { handleAction('endTurn'); return; }
  if (key === 'escape') {
    if (EF.mode === 'fireball' || EF.mode === 'heal') {
      EF.mode = selectedUnit() ? 'select' : 'select';
      logMsg('Ability cancelled.', '#9fb4d8');
    } else {
      EF.selectedId = null; EF.preview = null; EF.mode = 'select';
    }
    return;
  }
  var dx = 0, dy = 0;
  if (key === 'arrowleft' || key === 'a') dx = -1;
  else if (key === 'arrowright' || key === 'd') dx = 1;
  else if (key === 'arrowup' || key === 'w') dy = -1;
  else if (key === 'arrowdown' || key === 's') dy = 1;
  if (dx || dy) {
    evt.preventDefault();
    EF.cursor.x = clamp(EF.cursor.x + dx, 0, EF.COLS - 1);
    EF.cursor.y = clamp(EF.cursor.y + dy, 0, EF.ROWS - 1);
    EF.hover = { x: EF.cursor.x, y: EF.cursor.y };
    updatePreviewFor(EF.cursor.x, EF.cursor.y);
    return;
  }
  if (key === 'enter' || key === ' ') {
    evt.preventDefault();
    if (!selectedUnit() && EF.phase === 'player') handleAction('endTurn');
    else clickTile(EF.cursor.x, EF.cursor.y);
  }
});

function stepAnimation(now) {
  if (!EF.anim) return;
  var anim = EF.anim;
  anim.t += 0.16;
  var from = anim.path[anim.index];
  var to = anim.path[Math.min(anim.index + 1, anim.path.length - 1)];
  if (anim.t >= 1) {
    anim.index++;
    anim.t = 0;
    if (anim.index >= anim.path.length - 1) {
      anim.unit.drawX = anim.unit.x;
      anim.unit.drawY = anim.unit.y;
      EF.anim = null;
      return;
    }
    from = anim.path[anim.index];
    to = anim.path[anim.index + 1];
  }
  anim.unit.drawX = from.x + (to.x - from.x) * anim.t;
  anim.unit.drawY = from.y + (to.y - from.y) * anim.t;
}

function render(now) {
  EF.buttons = [];
  ctx.fillStyle = '#0d1119';
  ctx.fillRect(0, 0, EF.W, EF.H);
  drawTopBar(ctx);
  drawBoard(ctx, now);
  drawRightPanel(ctx);
  drawLogPanel(ctx);
  drawPreviewPanel(ctx);
  drawCoverBanner(ctx);
  drawBanner(ctx, now);
  if (EF.screen === 'title') drawTitleScreen(ctx);
  if (EF.screen === 'victory' || EF.screen === 'defeat') drawEndScreen(ctx);
  drawHelpOverlay(ctx);
}

function frame(now) {
  stepAnimation(now);
  render(now);
  requestAnimationFrame(frame);
}

// Boot: title screen over a live battlefield, or a deterministic shot.
(function boot() {
  try {
    EF.unlockedStage = parseInt(localStorage.getItem('emberfall-unlocked') || '0', 10) || 0;
  } catch (e) { EF.unlockedStage = 0; }
  seedRandom(20261214);
  loadStage(0);
  EF.screen = 'title';
  var params = new URLSearchParams(window.location.search);
  var shot = params.get('shot');
  if (shot) applyShot(shot);
  requestAnimationFrame(frame);
})();

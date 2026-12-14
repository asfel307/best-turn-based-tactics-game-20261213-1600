// HUD: top bar, objective, initiative turn order, selected unit panel,
// ability buttons with cooldowns, damage preview panel, combat log,
// title / victory / defeat / help overlays and phase banners.
'use strict';

// Initiative: fastest first, heroes win ties.
function turnOrder() {
  return aliveUnits().slice().sort(function (a, b) {
    if (b.spd !== a.spd) return b.spd - a.spd;
    if (a.side !== b.side) return a.side === 'player' ? -1 : 1;
    return a.id - b.id;
  });
}

function panel(ctx, x, y, w, h, title) {
  ctx.fillStyle = 'rgba(24,31,45,0.96)';
  ctx.strokeStyle = '#8a6a3a';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 8);
  ctx.fill(); ctx.stroke();
  if (title) {
    ctx.fillStyle = '#ffd98a';
    ctx.font = 'bold 14px system-ui, sans-serif';
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    ctx.fillText(title, x + 12, y + 20);
  }
}

function addButton(x, y, w, h, label, action, opts) {
  opts = opts || {};
  EF.buttons.push({ x: x, y: y, w: w, h: h, label: label, action: action, disabled: !!opts.disabled });
  return EF.buttons[EF.buttons.length - 1];
}

function drawButton(ctx, btn, style) {
  var hover = EF.mouse.x >= btn.x && EF.mouse.x < btn.x + btn.w &&
              EF.mouse.y >= btn.y && EF.mouse.y < btn.y + btn.h;
  ctx.fillStyle = btn.disabled ? '#333c4d' : (hover ? '#a97c3f' : (style || '#5a4632'));
  ctx.strokeStyle = btn.disabled ? '#4a5468' : '#d8b36a';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.roundRect(btn.x, btn.y, btn.w, btn.h, 7); ctx.fill(); ctx.stroke();
  ctx.fillStyle = btn.disabled ? '#8b96a9' : '#fff6e0';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(btn.label, btn.x + btn.w / 2, btn.y + btn.h / 2 + 1);
  ctx.textBaseline = 'alphabetic';
}

function drawTopBar(ctx) {
  ctx.fillStyle = '#171e2c';
  ctx.fillRect(0, 0, EF.W, 56);
  ctx.fillStyle = '#c0392b';
  ctx.beginPath(); ctx.moveTo(18, 8); ctx.lineTo(46, 15); ctx.lineTo(18, 24); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#d8b36a'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(18, 6); ctx.lineTo(18, 48); ctx.stroke();
  ctx.fillStyle = '#ffd98a';
  ctx.font = 'bold 24px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText('EMBERFALL BANNER', 56, 36);
  ctx.fillStyle = '#d7deea';
  ctx.font = 'bold 17px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(STAGES[EF.stageIndex].name, 660, 36);
  ctx.textAlign = 'right';
  var phaseText = EF.screen === 'battle'
    ? 'Turn ' + EF.turn + '  ·  ' + (EF.phase === 'player' ? 'PLAYER PHASE' : 'ENEMY PHASE')
    : EF.screen.toUpperCase();
  ctx.fillStyle = EF.phase === 'player' ? '#8ecbff' : '#ff9a8a';
  ctx.fillText(phaseText, 1120, 36);
  var muteBtn = addButton(1140, 10, 58, 36, EF.muted ? 'Muted' : 'Sound', 'mute');
  var helpBtn = addButton(1206, 10, 58, 36, 'Help', 'help');
  drawButton(ctx, muteBtn); drawButton(ctx, helpBtn);
}

function drawTurnOrderPanel(ctx, x, y, w) {
  panel(ctx, x, y, w, 196, 'TURN ORDER (initiative)');
  var order = turnOrder();
  var currentId = EF.selectedId || EF.inspectId;
  if (!currentId && EF.phase === 'player') {
    var next = order.filter(function (u) { return u.side === 'player' && !u.acted; })[0];
    if (next) currentId = next.id;
  }
  var colW = (w - 24) / 2;
  order.forEach(function (u, i) {
    var col = i % 2, row = Math.floor(i / 2);
    var rx = x + 12 + col * colW, ry = y + 30 + row * 27;
    if (u.id === currentId) {
      ctx.fillStyle = 'rgba(255,217,138,0.22)';
      ctx.beginPath(); ctx.roundRect(rx - 4, ry - 3, colW - 6, 24, 5); ctx.fill();
      ctx.strokeStyle = '#ffd98a'; ctx.lineWidth = 1.5; ctx.stroke();
    }
    ctx.fillStyle = u.side === 'player' ? '#2456a6' : '#8c2b23';
    ctx.beginPath(); ctx.arc(rx + 10, ry + 9, 9, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 11px system-ui, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(CLASSES[u.cls].icon, rx + 10, ry + 9.5);
    ctx.textAlign = 'left';
    ctx.font = (u.id === currentId ? 'bold ' : '') + '14px system-ui, sans-serif';
    ctx.fillStyle = u.acted && u.side === 'player' ? '#7d8798' : '#eef2f9';
    var label = (u.boss ? 'Warlord' : u.name) + '  ' + u.hp + '/' + u.maxHp +
      (u.acted && u.side === 'player' ? '  done' : '');
    ctx.fillText(label, rx + 26, ry + 10);
    ctx.textBaseline = 'alphabetic';
  });
}

function statLine(ctx, x, y, label, value) {
  ctx.fillStyle = '#9fb4d8';
  ctx.font = '14px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(label, x, y);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.fillText(String(value), x + 86, y);
}

function drawSelectedPanel(ctx, x, y, w) {
  panel(ctx, x, y, w, 150, 'SELECTED UNIT');
  var u = selectedUnit() || (EF.inspectId ? unitById(EF.inspectId) : null);
  if (!u) {
    ctx.fillStyle = '#c9d4e8';
    ctx.font = '15px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('Click a blue hero to move and attack.', x + 14, y + 52);
    ctx.fillText('Tab cycles heroes. Hover a foe in red', x + 14, y + 76);
    ctx.fillText('range to preview the damage.', x + 14, y + 98);
    return;
  }
  var terr = terrainOfUnit(u);
  ctx.fillStyle = u.side === 'player' ? '#8ecbff' : '#ff9a8a';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(u.name + ' — ' + CLASSES[u.cls].label + (u.lord ? ' ★ Lord' : '') + (u.boss ? ' (Boss)' : ''), x + 14, y + 48);
  // HP bar
  ctx.fillStyle = '#0d1119'; ctx.fillRect(x + 14, y + 58, 220, 14);
  var frac = clamp(u.hp / u.maxHp, 0, 1);
  ctx.fillStyle = frac > 0.5 ? '#58c96b' : (frac > 0.25 ? '#f2c14e' : '#e05252');
  ctx.fillRect(x + 15, y + 59, 218 * frac, 12);
  ctx.fillStyle = '#fff'; ctx.font = 'bold 12px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('HP ' + u.hp + ' / ' + u.maxHp, x + 124, y + 69);
  ctx.textAlign = 'left';
  statLine(ctx, x + 14, y + 96, 'Move', u.move);
  var maxR = effectiveMaxRange(u, u.x, u.y);
  statLine(ctx, x + 150, y + 96, 'Range', u.minR === maxR ? u.minR : u.minR + '-' + maxR);
  statLine(ctx, x + 300, y + 96, 'Attack', u.atk);
  statLine(ctx, x + 14, y + 120, 'Defense', u.def + (u.shieldBuff ? ' (+3 shield)' : ''));
  statLine(ctx, x + 150, y + 120, 'Speed', u.spd);
  statLine(ctx, x + 300, y + 120, 'Terrain', terr.name + ' +' + terr.def + '/' + terr.evade + '%');
  if (u.ability) {
    ctx.fillStyle = '#ffd98a';
    ctx.font = '14px system-ui, sans-serif';
    ctx.fillText('Ability: ' + ABILITIES[u.ability].name +
      (u.cooldown > 0 ? ' (ready in ' + u.cooldown + ' turns)' : ' (ready)'), x + 14, y + 142);
  }
}

function drawAbilityButtons(ctx, x, y, w) {
  panel(ctx, x, y, w, 128, 'ABILITIES');
  var u = selectedUnit();
  var keys = ['fireball', 'heal', 'shield'];
  keys.forEach(function (key, i) {
    var owner = EF.units.filter(function (o) { return o.ability === key; })[0];
    var cd = owner ? owner.cooldown : 0;
    var usable = !!u && u.ability === key && abilityReady(u) && EF.phase === 'player' && EF.screen === 'battle';
    var label = ABILITIES[key].name + (cd > 0 ? '  CD ' + cd : '');
    var btn = addButton(x + 12 + i * ((w - 24) / 3), y + 30, (w - 36) / 3, 40, label,
      'ability:' + key, { disabled: !usable });
    drawButton(ctx, btn, key === 'fireball' ? '#7a3a1f' : (key === 'heal' ? '#24563a' : '#274a73'));
    ctx.fillStyle = '#9fb4d8';
    ctx.font = '11px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(ABILITIES[key].owner, btn.x + btn.w / 2, y + 86);
  });
  ctx.fillStyle = '#c9d4e8';
  ctx.font = '13px system-ui, sans-serif';
  ctx.textAlign = 'left';
  var hint = EF.mode === 'fireball' ? 'Click a tile within 3 to blast its cross. Esc cancels.'
    : EF.mode === 'heal' ? 'Click a wounded ally within 2 tiles. Esc cancels.'
    : 'Select Sera, Lina or Alden to use their ability.';
  ctx.fillText(hint, x + 12, y + 112);
}

function drawRightPanel(ctx) {
  var x = 752, w = 512;
  panel(ctx, x, 68, w, 52, null);
  ctx.fillStyle = '#ffd98a';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('OBJECTIVE', x + 14, 90);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 19px system-ui, sans-serif';
  ctx.fillText(STAGES[EF.stageIndex].objective, x + 14, 112);
  ctx.font = '14px system-ui, sans-serif';
  ctx.fillStyle = '#9fb4d8';
  ctx.textAlign = 'right';
  ctx.fillText('Foes left: ' + aliveUnits('enemy').length + ' / 7', x + w - 14, 112);

  drawTurnOrderPanel(ctx, x, 128, w);
  drawSelectedPanel(ctx, x, 332, w);
  drawAbilityButtons(ctx, x, 490, w);

  var allActed = aliveUnits('player').every(function (u) { return u.acted; });
  var endBtn = addButton(x, 626, 330, 46,
    allActed && EF.phase === 'player' ? 'END TURN  (all heroes done!)' : 'END TURN  [E]',
    'endTurn', { disabled: EF.phase !== 'player' || EF.screen !== 'battle' || EF.enemyBusy });
  drawButton(ctx, endBtn, allActed ? '#8c5a1f' : '#5a4632');
  var waitBtn = addButton(x + 342, 626, 170, 46, 'Wait', 'wait',
    { disabled: !selectedUnit() || EF.mode !== 'moved' });
  drawButton(ctx, waitBtn);

  panel(ctx, x, 680, w, 104, 'TERRAIN');
  var legend = [
    ['Forest', '+2 DEF, 20% evade, cost 2'], ['Hills', '+1 DEF, 10% evade, archer +1 range'],
    ['Water', 'impassable'], ['Fort', '+3 DEF, 15% evade, heals 4/turn']
  ];
  legend.forEach(function (row, i) {
    var lx = x + 14 + (i % 2) * 252, ly = 716 + Math.floor(i / 2) * 30;
    ctx.fillStyle = '#ffd98a'; ctx.font = 'bold 13px system-ui, sans-serif'; ctx.textAlign = 'left';
    ctx.fillText(row[0], lx, ly);
    ctx.fillStyle = '#c9d4e8'; ctx.font = '13px system-ui, sans-serif';
    ctx.fillText(row[1], lx, ly + 16);
  });
}

function drawLogPanel(ctx) {
  panel(ctx, 16, 656, 720, 128, 'COMBAT LOG');
  var lines = EF.log.slice(-5);
  lines.forEach(function (line, i) {
    ctx.fillStyle = line.color;
    ctx.font = '14px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(line.text, 30, 692 + i * 19);
  });
  ctx.fillStyle = '#7d8798';
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillText('Arrows/WASD cursor · Enter/Space confirm · Esc cancel · Tab cycle · E end turn · H help · M mute', 30, 776);
}

function hpPreviewBar(ctx, x, y, w, before, after, maxHp) {
  ctx.fillStyle = '#0d1119'; ctx.fillRect(x, y, w, 16);
  ctx.fillStyle = '#e05252';
  ctx.fillRect(x + 1, y + 1, (w - 2) * clamp(before / maxHp, 0, 1), 14);
  ctx.fillStyle = '#58c96b';
  ctx.fillRect(x + 1, y + 1, (w - 2) * clamp(after / maxHp, 0, 1), 14);
  ctx.fillStyle = '#fff'; ctx.font = 'bold 12px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText(before + ' → ' + after + ' HP', x + w / 2, y + 13);
}

function drawPreviewPanel(ctx) {
  if (!EF.preview || EF.screen !== 'battle') return;
  var a = unitById(EF.preview.attackerId), d = unitById(EF.preview.defenderId);
  if (!a || !d || a.hp <= 0 || d.hp <= 0) return;
  var p = damagePreview(a, d);
  var x = 76, y = 446, w = 600, h = 196;
  ctx.fillStyle = 'rgba(16,21,32,0.95)';
  ctx.strokeStyle = '#ffd98a'; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 10); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#ffd98a';
  ctx.font = 'bold 16px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('DAMAGE PREVIEW — click the foe to attack', x + w / 2, y + 26);
  // Attacker column
  ctx.textAlign = 'left';
  ctx.fillStyle = '#8ecbff'; ctx.font = 'bold 19px system-ui, sans-serif';
  ctx.fillText(a.name + ' (' + CLASSES[a.cls].label + ')', x + 24, y + 58);
  ctx.fillStyle = '#eef2f9'; ctx.font = '15px system-ui, sans-serif';
  ctx.fillText('Hit ' + p.hit + '%   Damage ' + p.damage, x + 24, y + 84);
  ctx.fillStyle = '#9fb4d8'; ctx.font = '13px system-ui, sans-serif';
  ctx.fillText('on ' + p.attackerTerrain, x + 24, y + 104);
  hpPreviewBar(ctx, x + 24, y + 116, 230, p.attackerHpBefore, p.attackerHpAfter, a.maxHp);
  // VS
  ctx.fillStyle = '#ffd166'; ctx.font = 'bold 26px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillText('VS', x + w / 2, y + 92);
  // Defender column
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ff9a8a'; ctx.font = 'bold 19px system-ui, sans-serif';
  ctx.fillText(d.name + ' (' + CLASSES[d.cls].label + ')', x + 346, y + 58);
  ctx.fillStyle = '#eef2f9'; ctx.font = '15px system-ui, sans-serif';
  ctx.fillText(p.counter
    ? 'Counter ' + p.counterHit + '%   Damage ' + p.counterDamage
    : 'No counterattack at this range', x + 346, y + 84);
  ctx.fillStyle = '#9fb4d8'; ctx.font = '13px system-ui, sans-serif';
  ctx.fillText('on ' + p.defenderTerrain + (p.defenderHpAfter <= 0 ? '  ·  lethal!' : ''), x + 346, y + 104);
  hpPreviewBar(ctx, x + 346, y + 116, 230, p.defenderHpBefore, p.defenderHpAfter, d.maxHp);
  ctx.fillStyle = '#c9d4e8'; ctx.font = '13px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('Green = HP kept if hit lands, red = HP lost. Terrain evade can cause a miss.', x + w / 2, y + 162);
  ctx.fillText('Esc or move the cursor away to cancel.', x + w / 2, y + 182);
}

function drawBanner(ctx, now) {
  if (!EF.banner || now > EF.banner.until || EF.screen !== 'battle') return;
  var remain = (EF.banner.until - now) / 1400;
  ctx.globalAlpha = clamp(remain * 2, 0, 1);
  ctx.fillStyle = 'rgba(13,17,25,0.82)';
  ctx.fillRect(16, 300, 720, 92);
  ctx.fillStyle = EF.phase === 'player' ? '#8ecbff' : '#ff9a8a';
  ctx.font = 'bold 44px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillText(EF.banner.text, 376, 344);
  ctx.fillStyle = '#eef2f9'; ctx.font = '17px system-ui, sans-serif';
  ctx.fillText(EF.banner.sub, 376, 372);
  ctx.globalAlpha = 1;
}

function drawCoverBanner(ctx) {
  if (!EF.coverBanner) return;
  ctx.fillStyle = 'rgba(13,17,25,0.88)';
  ctx.strokeStyle = '#d8b36a'; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.roundRect(96, 84, 560, 118, 12); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#c0392b';
  ctx.beginPath(); ctx.moveTo(126, 100); ctx.lineTo(168, 112); ctx.lineTo(126, 126); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#d8b36a';
  ctx.beginPath(); ctx.moveTo(126, 98); ctx.lineTo(126, 184); ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd98a';
  ctx.font = 'bold 41px Georgia, serif';
  ctx.fillText('EMBERFALL BANNER', 412, 140);
  ctx.fillStyle = '#eef2f9';
  ctx.font = '17px system-ui, sans-serif';
  ctx.fillText('Turn-based tactics: five heroes, one Warlord, two stages', 412, 168);
  ctx.fillStyle = '#9fb4d8'; ctx.font = '14px system-ui, sans-serif';
  ctx.fillText('Move on blue, strike on red, preview every blow', 412, 190);
}

function drawTitleScreen(ctx) {
  ctx.fillStyle = 'rgba(10,13,20,0.55)';
  ctx.fillRect(0, 56, EF.W, EF.H - 56);
  var x = 290, y = 120, w = 700, h = 540;
  panel(ctx, x, y, w, h, null);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#c0392b';
  ctx.beginPath(); ctx.moveTo(604, 148); ctx.lineTo(676, 168); ctx.lineTo(604, 190); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#d8b36a'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(604, 144); ctx.lineTo(604, 252); ctx.stroke();
  ctx.fillStyle = '#ffd98a';
  ctx.font = 'bold 58px Georgia, serif';
  ctx.fillText('EMBERFALL', 640, 316);
  ctx.fillText('BANNER', 640, 376);
  ctx.fillStyle = '#eef2f9';
  ctx.font = '18px system-ui, sans-serif';
  ctx.fillText('A turn-based tactics battle. Lead five heroes against', 640, 416);
  ctx.fillText("the Warlord's force across two stages.", 640, 442);
  ctx.fillStyle = '#9fb4d8';
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillText('Select a hero: blue tiles are movement, red tiles are attack range.', 640, 478);
  ctx.fillText('Hover a foe for a damage preview. Forests and forts protect defenders.', 640, 502);
  ctx.fillText('If Alden the Knight falls, you lose. Press H any time for help.', 640, 526);
  var startBtn = addButton(490, 552, 300, 56, 'START BATTLE', 'start');
  drawButton(ctx, startBtn, '#8c5a1f');
  if (EF.unlockedStage > 0) {
    var stage2Btn = addButton(490, 618, 300, 40, 'Continue: Stage 2 unlocked', 'startStage2');
    drawButton(ctx, stage2Btn);
  }
}

function drawEndScreen(ctx) {
  ctx.fillStyle = 'rgba(10,13,20,0.62)';
  ctx.fillRect(0, 56, EF.W, EF.H - 56);
  var win = EF.screen === 'victory';
  var x = 340, y = 150, w = 600, h = 480;
  panel(ctx, x, y, w, h, null);
  ctx.textAlign = 'center';
  ctx.fillStyle = win ? '#ffd98a' : '#ff9a8a';
  ctx.font = 'bold 64px Georgia, serif';
  ctx.fillText(win ? 'VICTORY!' : 'DEFEAT', 640, y + 92);
  ctx.fillStyle = '#eef2f9';
  ctx.font = '19px system-ui, sans-serif';
  ctx.fillText(win
    ? (EF.stageIndex === 0 ? 'Emberford Crossing is yours. Stage 2 is unlocked!' : 'The Ashen Ford is yours. The banner stands!')
    : 'The banner has fallen... but embers can be rekindled.', 640, y + 132);
  var survivors = aliveUnits('player');
  ctx.font = '17px system-ui, sans-serif';
  ctx.fillStyle = '#c9d4e8';
  var lines = [
    'Stage: ' + STAGES[EF.stageIndex].name,
    'Turns taken: ' + EF.turn,
    'Enemies defeated: ' + EF.stats.kills + ' / 7',
    'Damage dealt: ' + EF.stats.damage + '   Healing done: ' + EF.stats.heals,
    'Heroes standing: ' + survivors.length + ' / 5' +
      (survivors.length ? ' (' + survivors.map(function (u) { return u.name; }).join(', ') + ')' : '')
  ];
  lines.forEach(function (line, i) { ctx.fillText(line, 640, y + 186 + i * 34); });
  if (win && EF.stageIndex === 0) {
    var nextBtn = addButton(465, y + 372, 350, 54, 'NEXT: STAGE 2 — ASHEN FORD', 'nextStage');
    drawButton(ctx, nextBtn, '#8c5a1f');
  } else {
    var againBtn = addButton(465, y + 372, 350, 54, win ? 'PLAY AGAIN (STAGE 1)' : 'TRY AGAIN', 'restart');
    drawButton(ctx, againBtn, '#8c5a1f');
  }
}

function drawHelpOverlay(ctx) {
  if (!EF.help) return;
  ctx.fillStyle = 'rgba(10,13,20,0.78)';
  ctx.fillRect(0, 0, EF.W, EF.H);
  var x = 240, y = 90, w = 800, h = 620;
  panel(ctx, x, y, w, h, null);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd98a';
  ctx.font = 'bold 34px Georgia, serif';
  ctx.fillText('How to play', x + 36, y + 56);
  ctx.fillStyle = '#eef2f9';
  ctx.font = '16px system-ui, sans-serif';
  var lines = [
    'Goal: defeat all 7 enemies, including the Warlord on his fort.',
    'You lose if every hero falls, or if Alden the Knight (star) dies.',
    '',
    'Each player phase every hero may move once and act once:',
    'click a hero, click a blue tile to move (or the hero to stay),',
    'then click a red foe to attack, use an ability, or press Wait.',
    'Hovering a foe in range shows hit %, damage and counter damage.',
    'Defenders counterattack if you stand inside their weapon range.',
    '',
    'Terrain: forest +2 DEF / 20% evade, hills +1 DEF and archer',
    '+1 range, water impassable, fort +3 DEF and heals 4 per turn.',
    'Abilities: Sera Fireball (cross blast), Lina Heal (+12 HP),',
    'Alden Shield Wall (+3 DEF to adjacent allies). Watch cooldowns.',
    'The Warlord holds his fort until a hero comes within 4 tiles.',
    '',
    'Keys: Arrows/WASD cursor, Enter/Space confirm (Enter with no',
    'hero selected ends the turn), Esc cancel, Tab cycle heroes,',
    'E end turn, H help, M mute. Mouse works for everything too.'
  ];
  lines.forEach(function (line, i) { ctx.fillText(line, x + 36, y + 100 + i * 26); });
  var closeBtn = addButton(540, y + h - 64, 200, 44, 'Close [H]', 'help');
  drawButton(ctx, closeBtn);
}

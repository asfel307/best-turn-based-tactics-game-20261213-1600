// Unit sprites: every class gets its own silhouette drawn with canvas
// shapes, a class badge, name plate and HP bar. Blue heroes, red foes.
'use strict';

var PALETTES = {
  knight:  { main: '#3f6fb5', dark: '#2b4c7e', accent: '#ffd166', skin: '#f0c8a0' },
  lancer:  { main: '#2e9e8b', dark: '#1f6f60', accent: '#d8f3dc', skin: '#e8b48c' },
  archer:  { main: '#4c956c', dark: '#2f5d3a', accent: '#f4e3b2', skin: '#f0c8a0' },
  mage:    { main: '#7b4fa6', dark: '#54336f', accent: '#ffb26b', skin: '#f3d3b3' },
  cleric:  { main: '#e8e3d5', dark: '#b8b09a', accent: '#d64545', skin: '#f0c8a0' },
  brigand: { main: '#a03d3d', dark: '#6e2828', accent: '#d8c9a3', skin: '#e0aa80' },
  spearman:{ main: '#8a4b3a', dark: '#5f3226', accent: '#e0d6c2', skin: '#e8b48c' },
  bowman:  { main: '#7a3b4f', dark: '#522635', accent: '#e8d8b0', skin: '#f0c8a0' },
  hexer:   { main: '#4a2c5a', dark: '#301c3c', accent: '#9be15d', skin: '#cfd8b8' },
  raider:  { main: '#b0562f', dark: '#7a3a1f', accent: '#2b2b2b', skin: '#e0aa80' },
  guard:   { main: '#6e3a3a', dark: '#472424', accent: '#c9c9c9', skin: '#e8b48c' },
  warlord: { main: '#5a1f2e', dark: '#38121d', accent: '#ffd166', skin: '#e8b48c' }
};

function drawAllUnits(ctx, now) {
  var sorted = aliveUnits().slice().sort(function (a, b) { return a.drawY - b.drawY; });
  sorted.forEach(function (u) { drawUnit(ctx, u, now); });
}

function drawUnit(ctx, u, now) {
  var cx = tilePx(u.drawX) + 36;
  var baseY = tilePy(u.drawY) + 58;
  var bob = (EF.selectedId === u.id) ? Math.sin(now / 180) * 2.5 : 0;
  var scale = u.boss ? 1.22 : 1;
  var p = PALETTES[u.cls];

  // Team ring + shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath(); ctx.ellipse(cx, baseY + 3, 20 * scale, 6, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = u.side === 'player' ? '#6db3ff' : '#ff6b5e';
  ctx.lineWidth = EF.selectedId === u.id ? 4 : 2.5;
  ctx.beginPath(); ctx.ellipse(cx, baseY + 3, 21 * scale, 7, 0, 0, Math.PI * 2); ctx.stroke();

  ctx.save();
  ctx.translate(cx, baseY + bob);
  ctx.scale(scale, scale);
  if (u.side === 'enemy') ctx.scale(-1, 1); // foes face left, heroes right
  drawSilhouette(ctx, u, p);
  ctx.restore();

  if (u.acted && u.side === 'player' && EF.phase === 'player') {
    ctx.fillStyle = 'rgba(20,24,34,0.45)';
    ctx.fillRect(tilePx(u.x) + 3, tilePy(u.y) + 3, EF.TILE - 6, EF.TILE - 6);
  }
  if (u.shieldBuff > 0) {
    ctx.strokeStyle = 'rgba(142,203,255,0.9)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(cx, baseY - 24, 24, Math.PI * 0.9, Math.PI * 2.1); ctx.stroke();
  }

  // Class badge.
  var bx = tilePx(u.x) + 13, by = tilePy(u.y) + 13;
  ctx.fillStyle = u.side === 'player' ? '#2456a6' : '#8c2b23';
  ctx.beginPath(); ctx.arc(bx, by, 10, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#f5ead2'; ctx.lineWidth = 1.5; ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(CLASSES[u.cls].icon, bx, by + 0.5);
  if (u.lord) {
    ctx.fillStyle = '#ffd166';
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.fillText('★', tilePx(u.x) + 60, tilePy(u.y) + 13);
  }

  // Name + HP bar.
  var px = tilePx(u.x), py = tilePy(u.y);
  ctx.font = 'bold 11px system-ui, sans-serif';
  ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(8,10,14,0.85)';
  var shortName = u.boss ? 'Warlord' : u.name;
  ctx.strokeText(shortName, px + 36, py + 63);
  ctx.fillStyle = '#ffffff';
  ctx.fillText(shortName, px + 36, py + 63);
  var frac = clamp(u.hp / u.maxHp, 0, 1);
  ctx.fillStyle = 'rgba(8,10,14,0.8)';
  ctx.fillRect(px + 8, py + 66, 56, 5);
  ctx.fillStyle = frac > 0.5 ? '#58c96b' : (frac > 0.25 ? '#f2c14e' : '#e05252');
  ctx.fillRect(px + 9, py + 67, 54 * frac, 3);
  ctx.textBaseline = 'alphabetic';
}

// Silhouettes are drawn around origin = feet centre, facing right.
function drawSilhouette(ctx, u, p) {
  var cls = u.cls;
  ctx.lineJoin = 'round';
  if (cls === 'knight' || cls === 'guard' || cls === 'warlord') {
    if (cls === 'warlord') { // cape
      ctx.fillStyle = '#7a1f2b';
      ctx.beginPath(); ctx.moveTo(-6, -46); ctx.lineTo(-24, -2); ctx.lineTo(-4, -2); ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = p.dark; // legs
    ctx.fillRect(-11, -16, 8, 16); ctx.fillRect(3, -16, 8, 16);
    ctx.fillStyle = p.main; // armoured torso
    ctx.beginPath(); ctx.moveTo(-14, -44); ctx.lineTo(14, -44); ctx.lineTo(11, -14); ctx.lineTo(-11, -14); ctx.closePath(); ctx.fill();
    ctx.fillStyle = p.accent; ctx.fillRect(-14, -34, 28, 4);
    ctx.fillStyle = '#c9d2dc'; // shield
    ctx.beginPath(); ctx.moveTo(-20, -42); ctx.lineTo(-8, -42); ctx.lineTo(-8, -22); ctx.lineTo(-14, -14); ctx.lineTo(-20, -22); ctx.closePath(); ctx.fill();
    ctx.fillStyle = p.main; ctx.fillRect(-17, -38, 6, 12);
    // sword arm
    ctx.strokeStyle = p.skin; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(12, -40); ctx.lineTo(20, -30); ctx.stroke();
    ctx.strokeStyle = '#e8eef5'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(20, -30); ctx.lineTo(30, -48); ctx.stroke();
    ctx.strokeStyle = '#8a6a3a'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(16, -34); ctx.lineTo(24, -27); ctx.stroke();
    // helmet
    ctx.fillStyle = '#c9d2dc';
    ctx.beginPath(); ctx.arc(0, -52, 10, Math.PI, 0); ctx.fill();
    ctx.fillRect(-10, -52, 20, 8);
    ctx.fillStyle = '#2b2b33'; ctx.fillRect(2, -50, 7, 3);
    ctx.fillStyle = cls === 'warlord' ? '#ffd166' : '#d64545'; // plume / crown
    if (cls === 'warlord') {
      ctx.beginPath();
      ctx.moveTo(-9, -60); ctx.lineTo(-9, -68); ctx.lineTo(-4, -62); ctx.lineTo(0, -70);
      ctx.lineTo(4, -62); ctx.lineTo(9, -68); ctx.lineTo(9, -60); ctx.closePath(); ctx.fill();
    } else {
      ctx.beginPath(); ctx.moveTo(-2, -62); ctx.quadraticCurveTo(-16, -66, -18, -54);
      ctx.quadraticCurveTo(-8, -56, -2, -54); ctx.closePath(); ctx.fill();
    }
  } else if (cls === 'lancer' || cls === 'spearman') {
    ctx.fillStyle = p.dark;
    ctx.beginPath(); ctx.moveTo(-16, 0); ctx.lineTo(-2, -46); ctx.lineTo(16, 0); ctx.closePath(); ctx.fill(); // cloak
    ctx.fillStyle = p.main;
    ctx.beginPath(); ctx.moveTo(-11, -12); ctx.lineTo(0, -46); ctx.lineTo(13, -12); ctx.closePath(); ctx.fill();
    ctx.fillStyle = p.accent; ctx.fillRect(-10, -28, 21, 4);
    ctx.fillStyle = p.skin;
    ctx.beginPath(); ctx.arc(1, -52, 8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = p.accent;
    ctx.beginPath(); ctx.arc(1, -55, 8.5, Math.PI, 0); ctx.fill(); // helm cap
    ctx.strokeStyle = p.skin; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(8, -38); ctx.lineTo(16, -30); ctx.stroke();
    ctx.strokeStyle = '#8a6a3a'; ctx.lineWidth = 4.5; // long spear
    ctx.beginPath(); ctx.moveTo(-14, -8); ctx.lineTo(28, -58); ctx.stroke();
    ctx.fillStyle = '#e8eef5';
    ctx.beginPath(); ctx.moveTo(28, -58); ctx.lineTo(36, -66); ctx.lineTo(31, -52); ctx.closePath(); ctx.fill();
    ctx.fillStyle = p.accent; // pennant
    ctx.beginPath(); ctx.moveTo(25, -54); ctx.lineTo(6, -45); ctx.lineTo(24, -41); ctx.closePath(); ctx.fill();
  } else if (cls === 'archer' || cls === 'bowman') {
    ctx.fillStyle = p.dark;
    ctx.fillRect(-9, -18, 7, 18); ctx.fillRect(3, -18, 7, 18);
    ctx.fillStyle = p.main;
    ctx.beginPath(); ctx.moveTo(-11, -44); ctx.lineTo(11, -44); ctx.lineTo(8, -16); ctx.lineTo(-8, -16); ctx.closePath(); ctx.fill();
    ctx.fillStyle = p.accent; ctx.fillRect(-11, -30, 22, 4);
    ctx.fillStyle = p.skin;
    ctx.beginPath(); ctx.arc(0, -52, 8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = p.dark; // hood
    ctx.beginPath(); ctx.moveTo(-10, -46); ctx.quadraticCurveTo(-11, -64, 2, -63);
    ctx.quadraticCurveTo(12, -60, 10, -46); ctx.quadraticCurveTo(0, -54, -10, -46); ctx.fill();
    ctx.strokeStyle = '#8a6a3a'; ctx.lineWidth = 3.5; // bow
    ctx.beginPath(); ctx.arc(18, -36, 17, -1.25, 1.25); ctx.stroke();
    ctx.strokeStyle = '#f0ead8'; ctx.lineWidth = 1.5;
    var bx1 = 18 + 17 * Math.cos(-1.25), by1 = -36 + 17 * Math.sin(-1.25);
    var bx2 = 18 + 17 * Math.cos(1.25), by2 = -36 + 17 * Math.sin(1.25);
    ctx.beginPath(); ctx.moveTo(bx1, by1); ctx.lineTo(bx2, by2); ctx.stroke();
    ctx.strokeStyle = '#d8c9a3'; ctx.lineWidth = 2.5; // arrow
    ctx.beginPath(); ctx.moveTo(2, -36); ctx.lineTo(30, -36); ctx.stroke();
    ctx.fillStyle = '#e8eef5';
    ctx.beginPath(); ctx.moveTo(30, -39); ctx.lineTo(37, -36); ctx.lineTo(30, -33); ctx.closePath(); ctx.fill();
  } else if (cls === 'mage' || cls === 'hexer') {
    ctx.fillStyle = p.main; // robe cone
    ctx.beginPath(); ctx.moveTo(-16, 0); ctx.lineTo(-6, -44); ctx.lineTo(8, -44); ctx.lineTo(17, 0); ctx.closePath(); ctx.fill();
    ctx.fillStyle = p.dark;
    ctx.beginPath(); ctx.moveTo(-16, 0); ctx.lineTo(-6, -44); ctx.lineTo(0, -44); ctx.lineTo(-4, 0); ctx.closePath(); ctx.fill();
    ctx.fillStyle = p.accent; ctx.fillRect(-9, -26, 20, 4);
    ctx.fillStyle = p.skin;
    ctx.beginPath(); ctx.arc(1, -50, 8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#e8e3d5'; // beard for mage, none for hexer
    if (cls === 'mage') {
      ctx.beginPath(); ctx.moveTo(-5, -46); ctx.lineTo(8, -46); ctx.lineTo(2, -30); ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = p.dark; // pointed hat
    ctx.beginPath(); ctx.moveTo(-12, -55); ctx.lineTo(14, -55); ctx.lineTo(4, -78); ctx.closePath(); ctx.fill();
    ctx.fillStyle = p.accent; ctx.fillRect(-9, -58, 20, 4);
    ctx.strokeStyle = '#8a6a3a'; ctx.lineWidth = 3.5; // staff
    ctx.beginPath(); ctx.moveTo(16, -4); ctx.lineTo(20, -56); ctx.stroke();
    ctx.fillStyle = cls === 'mage' ? '#ff9a3c' : '#9be15d';
    ctx.beginPath(); ctx.arc(20, -61, 6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.beginPath(); ctx.arc(18, -63, 2, 0, Math.PI * 2); ctx.fill();
  } else if (cls === 'cleric') {
    ctx.fillStyle = p.main;
    ctx.beginPath(); ctx.moveTo(-15, 0); ctx.lineTo(-7, -44); ctx.lineTo(9, -44); ctx.lineTo(16, 0); ctx.closePath(); ctx.fill();
    ctx.fillStyle = p.accent; ctx.fillRect(-2, -40, 5, 22); ctx.fillRect(-7, -34, 15, 5); // cross
    ctx.fillStyle = p.skin;
    ctx.beginPath(); ctx.arc(1, -52, 8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#e8c85a'; // hair
    ctx.beginPath(); ctx.arc(1, -54, 8.5, Math.PI * 0.95, Math.PI * 2.05); ctx.fill();
    ctx.fillRect(-8, -54, 4, 16); ctx.fillRect(7, -54, 4, 16);
    ctx.strokeStyle = '#8a6a3a'; ctx.lineWidth = 3.5; // mace staff
    ctx.beginPath(); ctx.moveTo(16, -2); ctx.lineTo(19, -48); ctx.stroke();
    ctx.fillStyle = '#ffd166';
    ctx.fillRect(16.5, -60, 5, 14); ctx.fillRect(12, -55, 14, 5);
  } else { // brigand / raider: axe fighter
    ctx.fillStyle = p.dark;
    ctx.fillRect(-10, -17, 8, 17); ctx.fillRect(3, -17, 8, 17);
    ctx.fillStyle = p.main;
    ctx.beginPath(); ctx.moveTo(-13, -43); ctx.lineTo(13, -43); ctx.lineTo(10, -15); ctx.lineTo(-10, -15); ctx.closePath(); ctx.fill();
    ctx.fillStyle = p.accent; ctx.fillRect(-12, -28, 24, 5);
    ctx.fillStyle = p.skin;
    ctx.beginPath(); ctx.arc(0, -51, 8.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = p.accent; // bandana
    ctx.fillRect(-9, -58, 18, 6);
    ctx.beginPath(); ctx.moveTo(-9, -55); ctx.lineTo(-17, -44); ctx.lineTo(-8, -46); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = p.skin; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(11, -39); ctx.lineTo(19, -30); ctx.stroke();
    ctx.strokeStyle = '#8a6a3a'; ctx.lineWidth = 3.5; // axe haft
    ctx.beginPath(); ctx.moveTo(15, -20); ctx.lineTo(27, -50); ctx.stroke();
    ctx.fillStyle = '#c9d2dc'; // axe head
    ctx.beginPath(); ctx.moveTo(27, -52); ctx.quadraticCurveTo(40, -48, 38, -34);
    ctx.quadraticCurveTo(30, -40, 25, -38); ctx.closePath(); ctx.fill();
  }
}

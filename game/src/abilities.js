// The three signature abilities: Mage Fireball (cross area), Cleric
// Heal and Knight Shield Wall. Each has a cooldown in player turns.
'use strict';

var ABILITIES = {
  fireball: { name: 'Fireball', owner: 'Sera the Mage', cooldown: 3, range: 3,
              blurb: 'Cross-shaped blast, 9 power, hurts allies too' },
  heal:     { name: 'Heal', owner: 'Lina the Cleric', cooldown: 2, range: 2,
              blurb: 'Restore 12 HP to an ally within 2 tiles' },
  shield:   { name: 'Shield Wall', owner: 'Alden the Knight', cooldown: 3, range: 1,
              blurb: 'Adjacent allies gain +3 DEF until next turn' }
};

function abilityReady(unit) {
  return !!unit && !!unit.ability && unit.cooldown <= 0 && !unit.acted;
}

// Cross of five tiles centred on (cx, cy).
function fireballArea(cx, cy) {
  var cells = [{ x: cx, y: cy }, { x: cx + 1, y: cy }, { x: cx - 1, y: cy },
               { x: cx, y: cy + 1 }, { x: cx, y: cy - 1 }];
  return cells.filter(function (c) { return inBounds(c.x, c.y); });
}

function castFireball(mage, cx, cy) {
  var cells = fireballArea(cx, cy);
  logMsg(mage.name + ' hurls a Fireball at (' + (cx + 1) + ',' + (cy + 1) + ')!', '#ffb26b');
  playSound('fireball');
  cells.forEach(function (c) {
    addFloater(c.x, c.y, '*', '#ff9a3c');
    var victim = unitAt(c.x, c.y);
    if (!victim) return;
    var terr = terrainAt(c.x, c.y);
    var dmg = Math.max(1, 9 - terr.def - (victim.shieldBuff || 0));
    if (rand() * 100 < 92) {
      logMsg('  Flames catch ' + victim.name + ' for ' + dmg + '.', '#ffb26b');
      if (victim.side === 'enemy') EF.stats.damage += dmg;
      applyDamage(victim, dmg, mage.name + "'s Fireball");
    } else {
      logMsg('  ' + victim.name + ' dives clear of the flames.', '#c9d4e8');
      addFloater(victim.x, victim.y, 'MISS', '#e8eefc');
    }
  });
  mage.cooldown = ABILITIES.fireball.cooldown;
  checkEndConditions();
}

function healAlly(cleric, ally) {
  var amount = Math.min(12, ally.maxHp - ally.hp);
  ally.hp += amount;
  EF.stats.heals += amount;
  logMsg(cleric.name + ' heals ' + ally.name + ' for ' + amount + ' HP.', '#a8ecc0');
  addFloater(ally.x, ally.y, '+' + amount, '#7be495');
  playSound('heal');
  cleric.cooldown = ABILITIES.heal.cooldown;
}

function shieldWall(knight) {
  var helped = [];
  aliveUnits('player').forEach(function (u) {
    if (u.id !== knight.id && manhattan(knight.x, knight.y, u.x, u.y) === 1) {
      u.shieldBuff = 3;
      helped.push(u.name);
      addFloater(u.x, u.y, '+3 DEF', '#8ecbff');
    }
  });
  logMsg(knight.name + ' raises Shield Wall' +
    (helped.length ? ' over ' + helped.join(', ') + '.' : ', but no ally stands beside him.'),
    '#8ecbff');
  playSound('shield');
  knight.cooldown = ABILITIES.shield.cooldown;
}

function tickCooldowns() {
  aliveUnits('player').forEach(function (u) {
    if (u.cooldown > 0) u.cooldown--;
    u.shieldBuff = 0;
  });
}

function fortHealing(side) {
  aliveUnits(side).forEach(function (u) {
    var terr = terrainOfUnit(u);
    if (terr.heal > 0 && u.hp < u.maxHp) {
      var amount = Math.min(terr.heal, u.maxHp - u.hp);
      u.hp += amount;
      logMsg(u.name + ' recovers ' + amount + ' HP in the fort.', '#a8ecc0');
      addFloater(u.x, u.y, '+' + amount, '#7be495');
    }
  });
}

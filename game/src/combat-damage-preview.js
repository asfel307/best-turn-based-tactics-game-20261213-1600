// Combat maths and resolution: hit chance, damage, the preview panel
// data, counterattacks and win/lose checks.
'use strict';

function hitChance(attacker, defender) {
  var terr = terrainOfUnit(defender);
  var raw = 88 + (attacker.skill - defender.evade) * 2 - terr.evade;
  return clamp(raw, 30, 98);
}

function damageAmount(attacker, defender) {
  var terr = terrainOfUnit(defender);
  var totalDef = defender.def + terr.def + (defender.shieldBuff || 0);
  return Math.max(1, attacker.atk - totalDef);
}

// Everything the preview panel needs, including the counterattack.
function damagePreview(attacker, defender) {
  var dmg = damageAmount(attacker, defender);
  var defenderAfter = Math.max(0, defender.hp - dmg);
  var canCounter = defenderAfter > 0 && canAttackFrom(defender, defender.x, defender.y, attacker);
  var counterDmg = canCounter ? damageAmount(defender, attacker) : 0;
  return {
    attacker: attacker, defender: defender,
    hit: hitChance(attacker, defender),
    damage: dmg,
    defenderHpBefore: defender.hp, defenderHpAfter: defenderAfter,
    counter: canCounter,
    counterHit: canCounter ? hitChance(defender, attacker) : 0,
    counterDamage: counterDmg,
    attackerHpBefore: attacker.hp,
    attackerHpAfter: Math.max(0, attacker.hp - counterDmg),
    defenderTerrain: terrainOfUnit(defender).name,
    attackerTerrain: terrainOfUnit(attacker).name
  };
}

function applyDamage(target, amount, sourceName) {
  target.hp = Math.max(0, target.hp - amount);
  addFloater(target.x, target.y, '-' + amount, target.side === 'player' ? '#ff9a8a' : '#ffd166');
  if (target.hp <= 0) {
    logMsg(target.name + ' has fallen' + (sourceName ? ' to ' + sourceName : '') + '.', '#ff9a8a');
    if (target.side === 'enemy') EF.stats.kills++;
  }
}

function strike(attacker, defender, isCounter) {
  var chance = hitChance(attacker, defender);
  var roll = rand() * 100;
  EF.stats.shotsFired++;
  if (roll < chance) {
    var dmg = damageAmount(attacker, defender);
    if (attacker.side === 'player') EF.stats.damage += dmg;
    logMsg((isCounter ? 'Counter: ' : '') + attacker.name + ' hits ' + defender.name +
      ' for ' + dmg + ' (' + chance + '% hit).',
      attacker.side === 'player' ? '#b8e6b0' : '#ffb3a3');
    playSound('hit');
    applyDamage(defender, dmg, attacker.name);
    return true;
  }
  var terr = terrainOfUnit(defender);
  var reason = terr.evade > 0
    ? 'the ' + terr.name.toLowerCase() + ' cover (' + terr.evade + '% evade) saves ' + defender.name
    : defender.name + ' dodges aside';
  logMsg((isCounter ? 'Counter misses: ' : 'Miss: ') + attacker.name + ' swings at ' +
    defender.name + ' but ' + reason + ' (' + chance + '% hit).', '#c9d4e8');
  addFloater(defender.x, defender.y, 'MISS', '#e8eefc');
  playSound('miss');
  return false;
}

function counterAttack(defender, attacker) {
  if (defender.hp <= 0 || attacker.hp <= 0) return;
  if (!canAttackFrom(defender, defender.x, defender.y, attacker)) {
    logMsg(defender.name + ' cannot counter at this range.', '#9fb4d8');
    return;
  }
  strike(defender, attacker, true);
}

// Full exchange: attacker strikes, defender counters if able.
function resolveAttack(attacker, defender) {
  EF.preview = null;
  strike(attacker, defender, false);
  if (defender.hp > 0 && attacker.hp > 0) counterAttack(defender, attacker);
  checkEndConditions();
}

function checkEndConditions() {
  if (EF.screen !== 'battle') return;
  var players = aliveUnits('player');
  var enemies = aliveUnits('enemy');
  var lord = EF.units.filter(function (u) { return u.lord; })[0];
  if (enemies.length === 0) {
    EF.screen = 'victory';
    EF.unlockedStage = Math.max(EF.unlockedStage, Math.min(1, EF.stageIndex + 1));
    try { localStorage.setItem('emberfall-unlocked', String(EF.unlockedStage)); } catch (e) { /* offline file */ }
    playSound('victory');
    logMsg('Victory! The Warlord\'s force is broken.', '#ffd98a');
  } else if (players.length === 0 || (lord && lord.hp <= 0)) {
    EF.screen = 'defeat';
    playSound('defeat');
    logMsg('Defeat. The banner has fallen.', '#ff9a8a');
  }
}

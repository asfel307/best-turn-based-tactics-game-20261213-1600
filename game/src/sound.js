// Tiny WebAudio bleeps. Created lazily on first user gesture; M mutes.
'use strict';

var audioCtx = null;
function ensureAudio() {
  if (audioCtx) { if (audioCtx.state === 'suspended') audioCtx.resume(); return; }
  try { audioCtx = new (window.AudioContext || window.webkitAudioContext)(); }
  catch (e) { audioCtx = null; }
}

var SOUNDS = {
  select:  [[660, 0.06, 'sine']],
  move:    [[330, 0.07, 'triangle'], [440, 0.07, 'triangle']],
  hit:     [[180, 0.12, 'sawtooth'], [90, 0.14, 'square']],
  miss:    [[900, 0.08, 'sine'], [620, 0.1, 'sine']],
  fireball:[[140, 0.25, 'sawtooth'], [70, 0.3, 'triangle']],
  heal:    [[523, 0.1, 'sine'], [659, 0.1, 'sine'], [784, 0.14, 'sine']],
  shield:  [[392, 0.1, 'triangle'], [523, 0.14, 'triangle']],
  enemy:   [[220, 0.14, 'square'], [196, 0.18, 'square']],
  player:  [[440, 0.1, 'triangle'], [587, 0.14, 'triangle']],
  victory: [[523, 0.14, 'triangle'], [659, 0.14, 'triangle'], [784, 0.14, 'triangle'], [1047, 0.3, 'triangle']],
  defeat:  [[392, 0.2, 'triangle'], [330, 0.2, 'triangle'], [262, 0.4, 'triangle']],
  deny:    [[160, 0.12, 'square']]
};

function playSound(name) {
  if (EF.muted || !audioCtx || !SOUNDS[name]) return;
  var t = audioCtx.currentTime;
  SOUNDS[name].forEach(function (note) {
    var osc = audioCtx.createOscillator();
    var gain = audioCtx.createGain();
    osc.type = note[2];
    osc.frequency.value = note[0];
    gain.gain.setValueAtTime(0.09, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + note[1]);
    osc.connect(gain); gain.connect(audioCtx.destination);
    osc.start(t); osc.stop(t + note[1] + 0.02);
    t += note[1] * 0.85;
  });
}

function toggleMute() {
  EF.muted = !EF.muted;
  logMsg(EF.muted ? 'Sound muted (M to unmute).' : 'Sound on.', '#9fb4d8');
}

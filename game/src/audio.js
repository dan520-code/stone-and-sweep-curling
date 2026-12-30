// Synthesized sound effects with WebAudio: stone rumble, granite clicks,
// brush swishes and score chimes. No audio files, everything is generated.
(function (SS) {
  'use strict';

  function SoundFX() {
    this.ctx = null;
    this.enabled = true;
    this.sweepNode = null;
  }

  SoundFX.prototype.ensure = function () {
    if (!this.ctx) {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (AC) this.ctx = new AC();
    }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
    return this.ctx;
  };

  SoundFX.prototype.toggle = function () {
    this.enabled = !this.enabled;
    if (!this.enabled) this.stopSweep();
    return this.enabled;
  };

  function noiseBuffer(ctx, seconds) {
    var buf = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * seconds), ctx.sampleRate);
    var data = buf.getChannelData(0);
    for (var i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    return buf;
  }

  // Low rumble as a stone leaves the hack.
  SoundFX.prototype.throwStone = function () {
    if (!this.enabled || !this.ensure()) return;
    var ctx = this.ctx, t = ctx.currentTime;
    var src = ctx.createBufferSource(); src.buffer = noiseBuffer(ctx, 1.2);
    var filter = ctx.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 420;
    var gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(0.16, t + 0.12);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 1.15);
    src.connect(filter).connect(gain).connect(ctx.destination);
    src.start(t); src.stop(t + 1.2);
  };

  // Granite-on-granite click, louder for harder hits.
  SoundFX.prototype.collision = function (impact) {
    if (!this.enabled || !this.ensure()) return;
    var ctx = this.ctx, t = ctx.currentTime;
    var vol = Math.min(0.5, 0.06 + impact / 700);
    var osc = ctx.createOscillator(); osc.type = 'triangle';
    osc.frequency.setValueAtTime(1900 + Math.random() * 500, t);
    osc.frequency.exponentialRampToValueAtTime(700, t + 0.07);
    var gain = ctx.createGain();
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.09);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t); osc.stop(t + 0.1);
  };

  // Looping brush swish while sweeping.
  SoundFX.prototype.startSweep = function () {
    if (!this.enabled || !this.ensure() || this.sweepNode) return;
    var ctx = this.ctx;
    var src = ctx.createBufferSource();
    src.buffer = noiseBuffer(ctx, 1); src.loop = true;
    var filter = ctx.createBiquadFilter(); filter.type = 'bandpass';
    filter.frequency.value = 2600; filter.Q.value = 0.7;
    var gain = ctx.createGain(); gain.gain.value = 0.05;
    var lfo = ctx.createOscillator(); lfo.frequency.value = 7;
    var lfoGain = ctx.createGain(); lfoGain.gain.value = 0.035;
    lfo.connect(lfoGain).connect(gain.gain);
    src.connect(filter).connect(gain).connect(ctx.destination);
    src.start(); lfo.start();
    this.sweepNode = { src: src, lfo: lfo, gain: gain };
  };

  SoundFX.prototype.stopSweep = function () {
    if (!this.sweepNode) return;
    try { this.sweepNode.src.stop(); this.sweepNode.lfo.stop(); } catch (e) { /* already stopped */ }
    this.sweepNode = null;
  };

  // Two-note chime when an end is scored; a soft thud for a blank end.
  SoundFX.prototype.score = function (points) {
    if (!this.enabled || !this.ensure()) return;
    var ctx = this.ctx, t = ctx.currentTime;
    var notes = points > 0 ? [659, 880, 1108].slice(0, 1 + Math.min(2, points)) : [220];
    notes.forEach(function (freq, i) {
      var osc = ctx.createOscillator(); osc.type = 'sine'; osc.frequency.value = freq;
      var gain = ctx.createGain();
      var start = t + i * 0.13;
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(0.14, start + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.5);
      osc.connect(gain).connect(ctx.destination);
      osc.start(start); osc.stop(start + 0.55);
    });
  };

  SS.SoundFX = SoundFX;
})(window.SS = window.SS || {});

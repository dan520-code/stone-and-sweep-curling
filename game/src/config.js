// Stone & Sweep — shared constants: sheet geometry, teams, physics tuning, difficulty.
// Everything is in logical pixels on a 1280x560 sheet view, delivery on the left,
// the house on the right, seen from above.
(function (SS) {
  'use strict';

  SS.VIEW_W = 1280;
  SS.VIEW_H = 560;

  // The sheet (playing surface) and its markings.
  SS.SHEET = {
    left: 34, right: 1246, top: 52, bottom: 508,
    centerY: 280,
    hackX: 148,          // where a delivered stone starts
    hogLineX: 792,       // a delivered stone stopping short of this is removed
    backLineX: 1204,     // a stone fully past this is out
    houseX: 1046,        // centre of the house (the button / tee)
    houseR: 146,         // 12-foot ring
    ring8R: 98,
    ring4R: 49,
    buttonR: 17,
  };

  SS.STONE_R = 15;
  SS.ENDS = 4;           // ends per match (a tie plays one extra end)
  SS.STONES_PER_END = 6; // stones per team per end

  // Ice physics. Friction is a constant deceleration; curl is a sideways
  // acceleration that grows as the stone slows, the way a real stone bends
  // late. Sweeping warms the ice: less friction and a straighter line.
  SS.PHYS = {
    friction: 104,        // px/s^2 on unswept ice
    sweepFriction: 0.82,  // friction multiplier while sweeping
    curlK: 4200,          // sideways accel = spin * curlK / (speed + 70)
    sweepCurl: 0.42,      // curl multiplier while sweeping
    restitution: 0.92,    // stone-on-stone bounciness
    stopSpeed: 5,         // below this a stone is at rest
    minPowerSpeed: 250,   // launch speed at 0% weight
    maxPowerSpeed: 650,   // launch speed at 100% weight
  };

  SS.TEAMS = {
    player: { id: 'player', name: 'You', color: '#d92b2b', dark: '#8f1414', light: '#ff7a6b' },
    ai: { id: 'ai', name: 'Rival', color: '#f2b705', dark: '#9a7200', light: '#ffd94d' },
  };

  // AI shot error (1 sigma): aim angle in degrees, weight in power points.
  SS.DIFFICULTY = {
    easy: { label: 'Easy', angleSigma: 1.7, powerSigma: 6.5, takeoutChance: 0.55 },
    normal: { label: 'Normal', angleSigma: 0.85, powerSigma: 3.2, takeoutChance: 0.8 },
    hard: { label: 'Hard', angleSigma: 0.38, powerSigma: 1.6, takeoutChance: 0.95 },
  };

  SS.powerToSpeed = function (power) {
    var p = Math.max(0, Math.min(100, power)) / 100;
    return SS.PHYS.minPowerSpeed + p * (SS.PHYS.maxPowerSpeed - SS.PHYS.minPowerSpeed);
  };
  SS.speedToPower = function (speed) {
    var p = (speed - SS.PHYS.minPowerSpeed) / (SS.PHYS.maxPowerSpeed - SS.PHYS.minPowerSpeed);
    return Math.max(0, Math.min(100, p * 100));
  };
  // Launch speed for a draw that stops `dist` px away on unswept ice.
  SS.drawSpeed = function (dist) {
    return Math.sqrt(2 * SS.PHYS.friction * Math.max(0, dist));
  };
})(window.SS = window.SS || {});

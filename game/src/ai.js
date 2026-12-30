// The rival skip: reads the house, then picks a draw, a guard or a takeout.
// Shot planning reuses the physics simulation so the AI plays the same ice
// the player does; difficulty only changes how much its hand shakes.
(function (SS) {
  'use strict';
  var S = SS.SHEET;

  function gauss() { // standard normal, Box-Muller
    var u = 0, v = 0;
    while (!u) u = Math.random();
    while (!v) v = Math.random();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  }

  function stonesOf(stones, team) {
    return stones.filter(function (s) { return s.active && s.team === team; })
      .sort(function (a, b) { return SS.distToButton(a) - SS.distToButton(b); });
  }

  // Plan a draw that stops at (tx, ty): pick weight from the distance, then
  // start the stone on a line that curls back onto the target.
  function planDraw(tx, ty, spin) {
    var dist = Math.hypot(tx - S.hackX, ty - S.centerY);
    var power = SS.speedToPower(SS.drawSpeed(dist));
    var drift = SS.expectedCurl(power, spin);
    var aimY = ty - drift;
    var angle = Math.atan2(aimY - S.centerY, tx - S.hackX) * 180 / Math.PI;
    return { kind: 'draw', angle: angle, power: power, spin: spin, targetX: tx, targetY: ty };
  }

  // Plan a takeout on a target stone: hit it full with enough spare weight
  // to carry it out of the house, with a touch of roll to stay in play.
  function planTakeout(target, spin) {
    var dist = Math.hypot(target.x - S.hackX, target.y - S.centerY);
    var hitSpeed = SS.drawSpeed(dist);
    var power = SS.speedToPower(hitSpeed + 185);
    var drift = SS.expectedCurl(power, spin) * 0.55; // curl bites less at takeout weight
    var aimY = target.y - drift;
    var angle = Math.atan2(aimY - S.centerY, target.x - S.hackX) * 180 / Math.PI;
    return { kind: 'takeout', angle: angle, power: power, spin: spin, targetX: target.x, targetY: target.y };
  }

  // Choose the rival's next shot. `ctx` carries the stones, how many stones
  // each side has left this end, and who holds the hammer.
  SS.chooseAiShot = function (stones, ctx, difficultyKey) {
    var diff = SS.DIFFICULTY[difficultyKey] || SS.DIFFICULTY.normal;
    var mine = stonesOf(stones, 'ai');
    var theirs = stonesOf(stones, 'player');
    var myBest = mine.length && SS.inHouse(mine[0]) ? mine[0] : null;
    var theirBest = theirs.length && SS.inHouse(theirs[0]) ? theirs[0] : null;
    var spin = Math.random() < 0.5 ? -1 : 1;
    var shot;

    var losingHouse = theirBest && (!myBest || SS.distToButton(theirBest) < SS.distToButton(myBest));
    if (losingHouse && Math.random() < diff.takeoutChance) {
      // Remove the counting stone. Prefer the spin that curls around guards.
      shot = planTakeout(theirBest, theirBest.y >= S.centerY ? -1 : 1);
    } else if (myBest && ctx.stonesLeft.ai > 1 && Math.random() < 0.65) {
      // Sitting shot: hide it behind a guard on the centre line.
      var guardY = S.centerY + (myBest.y - S.centerY) * 0.55;
      shot = planDraw(S.houseX - S.houseR - 78, guardY, spin);
      shot.kind = 'guard';
    } else if (theirBest && ctx.stonesLeft.ai === 1) {
      // Last stone and they are counting: draw closer or take it out.
      shot = SS.distToButton(theirBest) < 42
        ? planTakeout(theirBest, spin)
        : planDraw(S.houseX + 6, S.centerY + (theirBest.y >= S.centerY ? -34 : 34), spin);
    } else {
      // Open house: draw to the button, slightly off centre to leave room.
      var offsetY = (Math.random() * 2 - 1) * 30;
      shot = planDraw(S.houseX + (Math.random() * 2 - 1) * 22, S.centerY + offsetY, spin);
    }

    // The hand shakes: difficulty is pure execution error.
    shot.plannedPower = shot.power;
    shot.angle += gauss() * diff.angleSigma;
    shot.power = Math.max(4, Math.min(100, shot.power + gauss() * diff.powerSigma));
    // The rival's sweepers work when the weight came out light — sweeping a
    // heavy stone would only carry it through the house.
    shot.willSweep = shot.kind !== 'takeout' && shot.power < shot.plannedPower - 0.5;
    return shot;
  };

  // A one-line call of the shot, shown while the rival throws.
  SS.describeShot = function (shot, teamName) {
    var what = shot.kind === 'takeout' ? 'plays the takeout'
      : shot.kind === 'guard' ? 'puts up a guard'
      : 'draws to the house';
    return teamName + ' ' + what + (shot.spin > 0 ? ' — curling right' : shot.spin < 0 ? ' — curling left' : '');
  };
})(window.SS = window.SS || {});

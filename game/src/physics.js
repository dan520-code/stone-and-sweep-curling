// Stone physics: ice friction, curl, sweeping, stone collisions, bounds,
// and end scoring. Pure functions over plain stone objects, so the same code
// runs the game, the aim preview, and the AI's shot planning.
(function (SS) {
  'use strict';
  var P = SS.PHYS, S = SS.SHEET, R = SS.STONE_R;

  SS.makeStone = function (team, x, y) {
    return {
      team: team, x: x, y: y, vx: 0, vy: 0,
      spin: 0,            // -1 curls one way, +1 the other, 0 straight
      handle: Math.random() * Math.PI * 2, // visual handle rotation
      active: true,       // still on the sheet
      delivered: false,   // the stone currently being thrown
      touched: false,     // has made contact during this delivery
      trail: [],          // recent positions, for the slide trail
    };
  };

  SS.stoneSpeed = function (st) { return Math.hypot(st.vx, st.vy); };
  SS.distToButton = function (st) { return Math.hypot(st.x - S.houseX, st.y - S.centerY); };
  SS.inHouse = function (st) { return st.active && SS.distToButton(st) <= S.houseR + R; };

  // Advance every stone by dt seconds. `sweeping` warms the ice under the
  // delivered stone. Returns collision events [{x, y, impact}] for sound/fx.
  SS.stepPhysics = function (stones, dt, sweeping) {
    var events = [];
    var sub = Math.max(1, Math.ceil(dt / (1 / 240)));
    var h = dt / sub;
    for (var k = 0; k < sub; k++) {
      for (var i = 0; i < stones.length; i++) {
        var st = stones[i];
        if (st.active) stepStone(st, h, sweeping && st.delivered);
      }
      collideAll(stones, events);
    }
    for (var j = 0; j < stones.length; j++) {
      var s = stones[j];
      if (!s.active) continue;
      if (isOut(s)) { s.active = false; s.vx = 0; s.vy = 0; events.push({ out: s }); }
    }
    return events;
  };

  function stepStone(st, h, swept) {
    var speed = SS.stoneSpeed(st);
    if (speed <= 0) return;
    var ux = st.vx / speed, uy = st.vy / speed;

    // Curl: sideways acceleration, stronger as the stone slows down.
    if (st.spin !== 0) {
      var curl = st.spin * P.curlK / (speed + 70) * (swept ? P.sweepCurl : 1);
      st.vx += -uy * curl * h;
      st.vy += ux * curl * h;
    }
    // Friction opposes motion; sweeping roughly halves it.
    var decel = P.friction * (swept ? P.sweepFriction : 1);
    var newSpeed = Math.max(0, SS.stoneSpeed(st) - decel * h);
    if (newSpeed < P.stopSpeed && speed < 40) newSpeed = 0;
    var cur = SS.stoneSpeed(st) || 1;
    st.vx = st.vx / cur * newSpeed;
    st.vy = st.vy / cur * newSpeed;

    st.x += st.vx * h;
    st.y += st.vy * h;
    st.handle += st.spin * h * 1.9 + newSpeed * h * 0.002;
  }

  // Equal-mass elastic collisions with a little energy loss.
  function collideAll(stones, events) {
    for (var i = 0; i < stones.length; i++) {
      for (var j = i + 1; j < stones.length; j++) {
        var a = stones[i], b = stones[j];
        if (!a.active || !b.active) continue;
        var dx = b.x - a.x, dy = b.y - a.y;
        var d2 = dx * dx + dy * dy, min = R * 2;
        if (d2 >= min * min || d2 === 0) continue;
        var d = Math.sqrt(d2), nx = dx / d, ny = dy / d;
        // Separate the overlap so stones never interpenetrate.
        var push = (min - d) / 2;
        a.x -= nx * push; a.y -= ny * push;
        b.x += nx * push; b.y += ny * push;
        // Exchange the velocity components along the line of centres.
        var avn = a.vx * nx + a.vy * ny;
        var bvn = b.vx * nx + b.vy * ny;
        var rel = avn - bvn;
        if (rel <= 0) continue;
        var impulse = rel * (1 + P.restitution) / 2;
        a.vx -= impulse * nx; a.vy -= impulse * ny;
        b.vx += impulse * nx; b.vy += impulse * ny;
        // A struck stone picks up a hint of the striker's rotation.
        b.spin += a.spin * 0.25; a.spin *= 0.7;
        a.touched = true; b.touched = true;
        events.push({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, impact: rel });
      }
    }
  }

  function isOut(st) {
    return st.x - R > S.backLineX || st.x + R < S.left ||
           st.y + R < S.top || st.y - R > S.bottom;
  }

  SS.allStopped = function (stones) {
    return stones.every(function (s) { return !s.active || SS.stoneSpeed(s) === 0; });
  };

  // Score an end: the team with the stone closest to the button scores one
  // for each of its stones in the house closer than the opponent's best.
  // Returns { scorer: 'player'|'ai'|null, points, counting: [stones] }.
  SS.scoreEnd = function (stones) {
    var inHouse = stones.filter(SS.inHouse)
      .sort(function (a, b) { return SS.distToButton(a) - SS.distToButton(b); });
    if (!inHouse.length) return { scorer: null, points: 0, counting: [] };
    var scorer = inHouse[0].team;
    var counting = [];
    for (var i = 0; i < inHouse.length; i++) {
      if (inHouse[i].team !== scorer) break;
      counting.push(inHouse[i]);
    }
    return { scorer: scorer, points: counting.length, counting: counting };
  };

  // Simulate one shot on empty ice (aim preview / AI planning). Returns the
  // path points and where the stone would stop. Collisions are ignored:
  // the preview shows the line and curl, not the future.
  SS.simulateShot = function (angleDeg, power, spin, maxSeconds) {
    var ghost = SS.makeStone('player', S.hackX, S.centerY);
    var a = angleDeg * Math.PI / 180, v = SS.powerToSpeed(power);
    ghost.vx = Math.cos(a) * v; ghost.vy = Math.sin(a) * v; ghost.spin = spin;
    var pts = [{ x: ghost.x, y: ghost.y }];
    var t = 0, h = 1 / 120, limit = maxSeconds || 8;
    while (t < limit && SS.stoneSpeed(ghost) > 0 && !isOut(ghost)) {
      stepStone(ghost, h, false);
      t += h;
      if (pts.length === 0 || Math.hypot(ghost.x - pts[pts.length - 1].x, ghost.y - pts[pts.length - 1].y) > 26) {
        pts.push({ x: ghost.x, y: ghost.y });
      }
    }
    return { points: pts, stopX: ghost.x, stopY: ghost.y, seconds: t };
  };

  // Sideways drift a spinning draw picks up on its way to the house; the AI
  // (and the aim guide) use it to pick a starting line.
  SS.expectedCurl = function (power, spin) {
    if (!spin) return 0;
    return SS.simulateShot(0, power, spin, 8).stopY - S.centerY;
  };
})(window.SS = window.SS || {});

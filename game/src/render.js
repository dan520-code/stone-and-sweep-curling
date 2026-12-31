// Canvas rendering: a championship sheet from above — arena crowd and
// banners around pebbled, scratched ice; a vivid painted house; granite
// stones with bevelled team handles; two sweepers working their brushes;
// a full curl-arc preview with predicted stop; tactical callouts naming
// the shot being played; and a broadcast score bug that always shows the
// end, the score, the hammer and the stones still to come.
(function (SS) {
  'use strict';
  var S = SS.SHEET, R = SS.STONE_R;

  // Deterministic texture: pebble speckle, skate scratches and crowd dots
  // are generated once from a fixed seed so the arena looks identical
  // every frame (no flicker, and screenshots are reproducible).
  var pebbles = [], scratches = [], crowd = [];
  (function () {
    var seed = 987654321;
    function rnd() { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; }
    for (var i = 0; i < 1500; i++) {
      pebbles.push({
        x: S.left + rnd() * (S.right - S.left),
        y: S.top + rnd() * (S.bottom - S.top),
        r: 0.7 + rnd() * 1.9, a: 0.05 + rnd() * 0.11, hi: rnd() > 0.72,
      });
    }
    for (var j = 0; j < 130; j++) {
      var sx = S.left + rnd() * (S.right - S.left);
      var sy = S.top + rnd() * (S.bottom - S.top);
      var ang = (rnd() - 0.5) * 0.55, len = 26 + rnd() * 120;
      scratches.push({ x: sx, y: sy, dx: Math.cos(ang) * len, dy: Math.sin(ang) * len, a: 0.05 + rnd() * 0.13 });
    }
    var coat = ['#274b73', '#7a2e35', '#2e5e4e', '#8a6d2f', '#3c3f6e', '#6e3c5a', '#20506e', '#93502a'];
    for (var k = 0; k < 340; k++) {
      crowd.push({
        x: 14 + rnd() * (SS.VIEW_W - 28),
        y: rnd() > 0.5 ? 6 + rnd() * 30 : SS.VIEW_H - 38 + rnd() * 30,
        r: 3.4 + rnd() * 2.6, c: coat[Math.floor(rnd() * coat.length)],
        skin: ['#e8b98d', '#c98a5a', '#8a5a3c', '#f2cfa8'][Math.floor(rnd() * 4)],
      });
    }
  })();

  SS.render = function (ctx, state) {
    ctx.save();
    ctx.clearRect(0, 0, SS.VIEW_W, SS.VIEW_H);
    drawArena(ctx, state);
    applyCamera(ctx, state);
    drawSheet(ctx, state);
    drawBrushTrail(ctx, state);
    drawAimGuide(ctx, state);
    drawStones(ctx, state);
    drawSweepers(ctx, state);
    drawParticles(ctx, state);
    drawCallouts(ctx, state);
    ctx.restore();
    drawScoreBug(ctx, state);
    drawShotBanner(ctx, state);
    drawPrompt(ctx, state);
  };

  function applyCamera(ctx, state) {
    if (state.camera !== 'follow' || !state.delivered || !state.delivered.active) return;
    var zoom = 1.55;
    var cx = Math.max(SS.VIEW_W / zoom / 2, Math.min(SS.VIEW_W - SS.VIEW_W / zoom / 2, state.delivered.x));
    var cy = Math.max(SS.VIEW_H / zoom / 2, Math.min(SS.VIEW_H - SS.VIEW_H / zoom / 2, state.delivered.y));
    ctx.translate(SS.VIEW_W / 2, SS.VIEW_H / 2);
    ctx.scale(zoom, zoom);
    ctx.translate(-cx, -cy);
  }

  // The rink around the ice: dark arena, crowd rows, floodlight glow,
  // sponsor-style banners of our own invention, flags in team colours.
  function drawArena(ctx, state) {
    var g = ctx.createLinearGradient(0, 0, 0, SS.VIEW_H);
    g.addColorStop(0, '#0d2142'); g.addColorStop(0.5, '#081830'); g.addColorStop(1, '#0d2142');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, SS.VIEW_W, SS.VIEW_H);
    // Floodlight pools spilling onto the surrounds.
    [240, 640, 1040].forEach(function (lx) {
      var rg = ctx.createRadialGradient(lx, 0, 10, lx, 0, 330);
      rg.addColorStop(0, 'rgba(190,225,255,0.30)'); rg.addColorStop(1, 'rgba(190,225,255,0)');
      ctx.fillStyle = rg; ctx.fillRect(lx - 330, 0, 660, 340);
      var rg2 = ctx.createRadialGradient(lx, SS.VIEW_H, 10, lx, SS.VIEW_H, 330);
      rg2.addColorStop(0, 'rgba(190,225,255,0.22)'); rg2.addColorStop(1, 'rgba(190,225,255,0)');
      ctx.fillStyle = rg2; ctx.fillRect(lx - 330, SS.VIEW_H - 340, 660, 340);
    });
    // Crowd: two banks of heads and shoulders, gently bobbing.
    crowd.forEach(function (p, i) {
      var bob = Math.sin(state.time * 2.2 + i * 1.37) * 1.1;
      ctx.beginPath(); ctx.arc(p.x, p.y + bob + p.r * 0.9, p.r * 1.25, Math.PI, 0);
      ctx.fillStyle = p.c; ctx.fill();
      ctx.beginPath(); ctx.arc(p.x, p.y + bob, p.r * 0.72, 0, Math.PI * 2);
      ctx.fillStyle = p.skin; ctx.fill();
    });
    // Banners along the boards.
    banner(ctx, 452, SS.VIEW_H - 38, 376, 30, '#123a63', 'ZHANJIANG ICE CLUB · EST. 2026');
    banner(ctx, 36, SS.VIEW_H - 38, 250, 30, '#f2b705', 'SWEEP HARD · DRAW TRUE', '#3a2800');
    banner(ctx, 994, SS.VIEW_H - 38, 250, 30, '#1c5fb8', 'HAMMER THROWS LAST');
  }

  function banner(ctx, x, y, w, h, color, text, fg) {
    ctx.save();
    ctx.fillStyle = color;
    roundRect(ctx, x, y, w, h, 7); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.65)'; ctx.lineWidth = 1.6;
    roundRect(ctx, x + 3, y + 3, w - 6, h - 6, 5); ctx.stroke();
    ctx.fillStyle = fg || '#ffffff';
    ctx.font = '800 15px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(text, x + w / 2, y + h / 2 + 5.5);
    ctx.restore();
  }

  function drawSheet(ctx, state) {
    var x = S.left, y = S.top, w = S.right - S.left, h = S.bottom - S.top;
    // Ice body: bright centre, blue depth at the edges.
    var g = ctx.createLinearGradient(x, y, x, y + h);
    g.addColorStop(0, '#b9d9f2'); g.addColorStop(0.22, '#e8f4fd');
    g.addColorStop(0.5, '#fbfdff'); g.addColorStop(0.78, '#e8f4fd'); g.addColorStop(1, '#aecfeE');
    ctx.fillStyle = g;
    roundRect(ctx, x, y, w, h, 16); ctx.fill();
    ctx.save();
    roundRect(ctx, x, y, w, h, 16); ctx.clip();
    // Lengthwise reflection streaks, like arena lights on polished ice.
    for (var b = 0; b < 5; b++) {
      var bx = x + 90 + b * 265;
      var lg = ctx.createLinearGradient(bx, y, bx + 130, y);
      lg.addColorStop(0, 'rgba(255,255,255,0)');
      lg.addColorStop(0.5, 'rgba(255,255,255,0.34)');
      lg.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = lg;
      ctx.save();
      ctx.translate(bx, y); ctx.transform(1, 0, -0.22, 1, 0, 0);
      ctx.fillRect(0, 0, 130, h);
      ctx.restore();
    }
    // Pebble texture with bright tops.
    for (var i = 0; i < pebbles.length; i++) {
      var p = pebbles[i];
      ctx.fillStyle = p.hi ? 'rgba(255,255,255,' + (p.a + 0.16) + ')' : 'rgba(105,155,200,' + p.a + ')';
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
    }
    // Skate and brush scratches.
    ctx.lineCap = 'round';
    scratches.forEach(function (s) {
      ctx.strokeStyle = 'rgba(255,255,255,' + s.a + ')'; ctx.lineWidth = 1.3;
      line(ctx, s.x, s.y, s.x + s.dx, s.y + s.dy);
    });
    // Faint blue playing zones either side of the centre line.
    ctx.fillStyle = 'rgba(90,150,215,0.07)';
    ctx.fillRect(x, y, w, (S.centerY - y) * 0.55);
    ctx.fillRect(x, S.bottom - (S.bottom - S.centerY) * 0.55, w, (S.bottom - S.centerY) * 0.55);

    drawHouse(ctx);
    // Centre line and tee line.
    ctx.strokeStyle = 'rgba(45,90,145,0.55)'; ctx.lineWidth = 2.4;
    line(ctx, x, S.centerY, S.right, S.centerY);
    line(ctx, S.houseX, y, S.houseX, y + h);
    // Hog lines (delivery end faint, far end bold) and back line.
    ctx.fillStyle = 'rgba(210,40,40,0.32)';
    ctx.fillRect(300, y, 8, h);
    ctx.fillStyle = 'rgba(205,28,28,0.92)';
    ctx.fillRect(S.hogLineX - 5, y, 10, h);
    ctx.fillStyle = 'rgba(35,85,150,0.85)';
    ctx.fillRect(S.backLineX, y, 5, h);
    // Hack footholds at the delivery end.
    ctx.fillStyle = '#274b73';
    roundRect(ctx, S.hackX - 38, S.centerY - 32, 34, 14, 6); ctx.fill();
    roundRect(ctx, S.hackX - 38, S.centerY + 18, 34, 14, 6); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    roundRect(ctx, S.hackX - 38, S.centerY - 32, 34, 5, 3); ctx.fill();
    roundRect(ctx, S.hackX - 38, S.centerY + 18, 34, 5, 3); ctx.fill();
    // Line labels with backing chips so they read at a glance.
    chip(ctx, S.hogLineX, y + 22, 'HOG LINE', '#b81f2d');
    chip(ctx, S.backLineX - 40, y + 22, 'BACK LINE', '#20507e');
    chip(ctx, S.hackX - 20, y + h - 20, 'HACK', '#274b73');
    chip(ctx, S.houseX, y + h - 20, 'THE HOUSE', '#123a63');
    ctx.restore();
    // Boards: white kick plate and a bright edge.
    ctx.strokeStyle = '#eaf4fd'; ctx.lineWidth = 7;
    roundRect(ctx, x - 2, y - 2, w + 4, h + 4, 18); ctx.stroke();
    ctx.strokeStyle = '#5f9fd6'; ctx.lineWidth = 2.4;
    roundRect(ctx, x, y, w, h, 16); ctx.stroke();
  }

  function chip(ctx, cx, cy, text, color) {
    ctx.save();
    ctx.font = '800 12.5px system-ui, sans-serif'; ctx.textAlign = 'center';
    var w = ctx.measureText(text).width + 18;
    ctx.fillStyle = 'rgba(255,255,255,0.88)';
    roundRect(ctx, cx - w / 2, cy - 11, w, 22, 11); ctx.fill();
    ctx.fillStyle = color;
    ctx.fillText(text, cx, cy + 4.5);
    ctx.restore();
  }

  function drawHouse(ctx) {
    // Soft glow under the house so the target pops off the ice.
    var glow = ctx.createRadialGradient(S.houseX, S.centerY, 20, S.houseX, S.centerY, S.houseR + 46);
    glow.addColorStop(0, 'rgba(70,140,220,0.30)'); glow.addColorStop(1, 'rgba(70,140,220,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(S.houseX, S.centerY, S.houseR + 46, 0, Math.PI * 2); ctx.fill();
    var rings = [
      [S.houseR, '#1557ad', '#0d3f80'], [S.ring8R, '#ffffff', '#d7e6f5'],
      [S.ring4R, '#d81f26', '#9c1016'], [S.buttonR, '#ffffff', '#d7e6f5'],
    ];
    rings.forEach(function (ring) {
      var rg = ctx.createRadialGradient(
        S.houseX - ring[0] * 0.35, S.centerY - ring[0] * 0.4, ring[0] * 0.15,
        S.houseX, S.centerY, ring[0]);
      rg.addColorStop(0, ring[1]); rg.addColorStop(1, ring[2]);
      ctx.beginPath();
      ctx.arc(S.houseX, S.centerY, ring[0], 0, Math.PI * 2);
      ctx.fillStyle = rg; ctx.fill();
      ctx.strokeStyle = 'rgba(25,55,95,0.5)'; ctx.lineWidth = 2; ctx.stroke();
    });
    ctx.beginPath();
    ctx.arc(S.houseX, S.centerY, 4.5, 0, Math.PI * 2);
    ctx.fillStyle = '#d81f26'; ctx.fill();
    // Ring size labels, the way commentators call them.
    ctx.font = '800 12px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(255,255,255,0.95)';
    ctx.fillText('12-FOOT', S.houseX, S.centerY - S.houseR + 20);
    ctx.fillStyle = 'rgba(35,85,150,0.9)';
    ctx.fillText('8-FOOT', S.houseX, S.centerY - S.ring8R + 18);
    ctx.fillStyle = 'rgba(255,255,255,0.95)';
    ctx.fillText('4-FOOT', S.houseX, S.centerY - S.ring4R + 16);
  }

  // The polished path the brushes leave: a wide glowing streak with a
  // bright core, lingering after the sweepers pass.
  function drawBrushTrail(ctx, state) {
    var trail = state.brushTrail;
    if (!trail.length) return;
    ctx.save();
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    var fresh = trail.filter(function (p) { return p.age < 6; });
    if (fresh.length > 1) {
      var layers = [
        [52, 'rgba(255,255,255,0.55)'],
        [34, 'rgba(130,200,255,0.65)'],
        [17, 'rgba(255,255,255,0.95)'],
      ];
      layers.forEach(function (layer) {
        ctx.strokeStyle = layer[1];
        ctx.lineWidth = layer[0];
        ctx.beginPath();
        ctx.moveTo(fresh[0].x, fresh[0].y);
        for (var i = 1; i < fresh.length; i++) ctx.lineTo(fresh[i].x, fresh[i].y);
        ctx.stroke();
      });
      // Frost kicked up along the trail.
      for (var j = 0; j < fresh.length; j += 3) {
        var p = fresh[j];
        ctx.fillStyle = 'rgba(255,255,255,0.8)';
        ctx.beginPath();
        ctx.arc(p.x + Math.sin(j * 7.3) * 17, p.y + Math.cos(j * 5.1) * 13, 1.9, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  // Aiming: the full curl arc the stone will travel (dashed, fading),
  // a target ring where it is predicted to stop, and the shot named.
  function drawAimGuide(ctx, state) {
    if (state.phase !== 'aiming' && state.phase !== 'ai-aiming') return;
    var aim = state.aim;
    var sim = SS.simulateShot(aim.angle, aim.power, aim.spin, 8);
    ctx.save();
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    // Halo under the arc.
    ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 9;
    ctx.setLineDash([2, 17]);
    ctx.beginPath();
    sim.points.forEach(function (p, i) { if (i === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y); });
    ctx.stroke();
    // The arc itself, team-coloured dots shrinking with distance.
    ctx.setLineDash([]);
    sim.points.forEach(function (p, i) {
      if (i === 0) return;
      var fade = 1 - i / sim.points.length;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 3.6 + 5 * fade, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(13,63,128,' + (0.28 + 0.68 * fade) + ')';
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 1.4; ctx.stroke();
    });
    // Predicted stopping point: pulsing target ring + label.
    var pulse = 1 + Math.sin(state.time * 5) * 0.13;
    ctx.strokeStyle = '#d81f26'; ctx.lineWidth = 3.4;
    ctx.beginPath(); ctx.arc(sim.stopX, sim.stopY, 19 * pulse, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = 'rgba(216,31,38,0.55)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(sim.stopX, sim.stopY, 27 * pulse, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#d81f26';
    ctx.beginPath(); ctx.arc(sim.stopX, sim.stopY, 3.6, 0, Math.PI * 2); ctx.fill();
    chip(ctx, sim.stopX, sim.stopY - 44, 'PREDICTED STOP', '#b81f2d');
    // Curl direction arrow beside the hack.
    if (aim.spin !== 0) {
      var dir = aim.spin > 0 ? 1 : -1;
      ctx.strokeStyle = 'rgba(13,63,128,0.9)'; ctx.lineWidth = 4; ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(S.hackX + 70, S.centerY, 36, dir > 0 ? -0.4 : Math.PI + 0.4, dir > 0 ? 1.15 : Math.PI - 1.15, dir < 0);
      ctx.stroke();
      var tipA = dir > 0 ? 1.15 : Math.PI - 1.15;
      var tx = S.hackX + 70 + Math.cos(tipA) * 36, ty = S.centerY + Math.sin(tipA) * 36;
      ctx.fillStyle = 'rgba(13,63,128,0.95)';
      ctx.beginPath();
      ctx.moveTo(tx + 10, ty + dir * 3);
      ctx.lineTo(tx - 8, ty - dir * 8);
      ctx.lineTo(tx - 4, ty + dir * 10);
      ctx.closePath(); ctx.fill();
      chip(ctx, S.hackX + 70, S.centerY - 58, dir > 0 ? 'CURLS RIGHT' : 'CURLS LEFT', '#0d3f80');
    }
    ctx.restore();
    drawStone(ctx, { x: S.hackX, y: S.centerY, team: state.turnTeam, handle: state.time * 0.6, active: true }, state, false);
  }

  function drawStones(ctx, state) {
    // Slide trails first, under the stones.
    state.stones.forEach(function (st) {
      if (!st.active || st.trail.length < 2) return;
      ctx.save(); ctx.lineCap = 'round';
      for (var i = 1; i < st.trail.length; i++) {
        ctx.strokeStyle = 'rgba(255,255,255,' + (0.4 * i / st.trail.length) + ')';
        ctx.lineWidth = 13;
        line(ctx, st.trail[i - 1].x, st.trail[i - 1].y, st.trail[i].x, st.trail[i].y);
      }
      ctx.restore();
    });
    var counting = state.counting || [];
    state.stones.forEach(function (st) {
      if (st.active) drawStone(ctx, st, state, counting.indexOf(st) >= 0);
    });
    counting.forEach(function (st, i) {
      ctx.beginPath();
      ctx.arc(st.x + R - 1, st.y - R + 1, 12, 0, Math.PI * 2);
      ctx.fillStyle = '#ffb400'; ctx.fill();
      ctx.strokeStyle = '#7a5200'; ctx.lineWidth = 2.2; ctx.stroke();
      ctx.fillStyle = '#3a2800';
      ctx.font = '800 14px system-ui, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(String(i + 1), st.x + R - 1, st.y - R + 6);
    });
    // Star and label over the shot stone (closest to the button).
    if (state.phase !== 'scoring' && state.phase !== 'match-over' && state.phase !== 'menu') {
      var inHouse = state.stones.filter(SS.inHouse)
        .sort(function (a, b) { return SS.distToButton(a) - SS.distToButton(b); });
      if (inHouse.length) {
        drawStar(ctx, inHouse[0].x, inHouse[0].y - R - 14, 9, '#ffb400');
        chip(ctx, inHouse[0].x, inHouse[0].y - R - 36, 'SHOT STONE', '#8a5f00');
      }
    }
  }

  // A granite stone from above: soft shadow, speckled bevelled body,
  // glossy team-coloured top and a raised handle that turns as it spins.
  function drawStone(ctx, st, state, isCounting) {
    var team = SS.TEAMS[st.team];
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(st.x + 4, st.y + 7, R + 2.5, R * 0.8, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(25,55,95,0.34)'; ctx.fill();
    var g = ctx.createRadialGradient(st.x - 6, st.y - 7, 3, st.x, st.y, R + 3);
    g.addColorStop(0, '#ffffff'); g.addColorStop(0.45, '#d5dde4');
    g.addColorStop(0.8, '#9aa7b3'); g.addColorStop(1, '#6d7a86');
    ctx.beginPath(); ctx.arc(st.x, st.y, R, 0, Math.PI * 2);
    ctx.fillStyle = g; ctx.fill();
    ctx.strokeStyle = '#4d5964'; ctx.lineWidth = 1.8; ctx.stroke();
    // Granite speckle, fixed per stone so it does not shimmer.
    var seed = Math.floor((st.x * 7 + st.y * 13) % 997) + 31;
    for (var i = 0; i < 16; i++) {
      seed = (seed * 1103515245 + 12345) % 2147483648;
      var a = (seed % 628) / 100, rr = 9 + (seed % 55) / 10;
      ctx.fillStyle = i % 3 ? 'rgba(70,85,100,0.5)' : 'rgba(255,255,255,0.75)';
      ctx.beginPath();
      ctx.arc(st.x + Math.cos(a) * rr, st.y + Math.sin(a) * rr, 1.15, 0, Math.PI * 2);
      ctx.fill();
    }
    // Running band.
    ctx.beginPath(); ctx.arc(st.x, st.y, R - 3.4, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(70,85,100,0.65)'; ctx.lineWidth = 2.6; ctx.stroke();
    // Team top with gloss.
    var tg = ctx.createRadialGradient(st.x - 4, st.y - 5, 2, st.x, st.y, R - 4);
    tg.addColorStop(0, team.light); tg.addColorStop(0.55, team.color); tg.addColorStop(1, team.dark);
    ctx.beginPath(); ctx.arc(st.x, st.y, R - 6, 0, Math.PI * 2);
    ctx.fillStyle = tg; ctx.fill();
    ctx.strokeStyle = team.dark; ctx.lineWidth = 1.5; ctx.stroke();
    // Raised handle with its own shadow and highlight.
    ctx.translate(st.x, st.y); ctx.rotate(st.handle || 0);
    ctx.fillStyle = 'rgba(0,0,0,0.30)';
    roundRect(ctx, -10.5, -1.6, 21, 6.8, 3.4); ctx.fill();
    ctx.fillStyle = team.dark;
    roundRect(ctx, -10.5, -3.6, 21, 7.2, 3.6); ctx.fill();
    ctx.fillStyle = team.light;
    roundRect(ctx, -10.5, -3.6, 21, 2.8, 1.4); ctx.fill();
    ctx.beginPath(); ctx.arc(0, 0, 3.1, 0, Math.PI * 2);
    ctx.fillStyle = '#e8eef4'; ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = 1; ctx.stroke();
    ctx.restore();
    if (isCounting) {
      var pulse = 3 + Math.sin(state.time * 5) * 1.7;
      ctx.beginPath(); ctx.arc(st.x, st.y, R + 5 + pulse, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(255,180,0,0.95)'; ctx.lineWidth = 3.6; ctx.stroke();
    }
  }

  // Two sweepers in team kit, brushes scrubbing the ice in front of the
  // stone, frost spraying off the brush heads.
  function drawSweepers(ctx, state) {
    var st = state.delivered;
    if (!state.sweeping || !st || !st.active || SS.stoneSpeed(st) === 0) return;
    var speed = SS.stoneSpeed(st);
    var ux = st.vx / speed, uy = st.vy / speed;
    var px = -uy, py = ux;
    var team = SS.TEAMS[st.team];
    ctx.save();
    [-1, 1].forEach(function (side) {
      var sway = Math.sin(state.time * 17 + side * 1.7) * 16;
      var bx = st.x + ux * (R + 19) + px * (side * 14 + sway);
      var by = st.y + uy * (R + 19) + py * (side * 14 + sway);
      // The sweeper: skates, legs, team jacket, head — leaning into it.
      var fx = bx - ux * 62 + px * side * 38, fy = by - uy * 62 + py * side * 38;
      ctx.strokeStyle = 'rgba(25,55,95,0.30)'; ctx.lineWidth = 9; ctx.lineCap = 'round';
      line(ctx, fx - px * 8 + 3, fy - py * 8 + 5, fx + px * 8 + 3, fy + py * 8 + 5); // shadow
      ctx.strokeStyle = '#1d2c40'; ctx.lineWidth = 6;
      line(ctx, fx, fy, fx - px * 11 - ux * 6, fy - py * 11 - uy * 6); // legs
      line(ctx, fx, fy, fx + px * 11 - ux * 2, fy + py * 11 - uy * 2);
      ctx.beginPath(); ctx.arc(fx, fy, 15, 0, Math.PI * 2);
      ctx.fillStyle = team.color; ctx.fill();
      ctx.strokeStyle = team.dark; ctx.lineWidth = 2.4; ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 4;
      line(ctx, fx - px * 11, fy - py * 11, fx + px * 11, fy + py * 11);
      ctx.beginPath(); ctx.arc(fx - ux * 3, fy - uy * 3, 8.5, 0, Math.PI * 2);
      ctx.fillStyle = '#f2cfa8'; ctx.fill();
      ctx.strokeStyle = 'rgba(90,60,30,0.6)'; ctx.lineWidth = 1.4; ctx.stroke();
      // Brush shaft from hands to ice, head scrubbing across the line.
      ctx.strokeStyle = '#6b4a2a'; ctx.lineWidth = 4.4;
      line(ctx, fx + ux * 8, fy + uy * 8, bx, by);
      ctx.strokeStyle = '#10283f'; ctx.lineWidth = 10.5;
      line(ctx, bx - px * 16, by - py * 16, bx + px * 16, by + py * 16);
      ctx.strokeStyle = '#ffd94d'; ctx.lineWidth = 4.6;
      line(ctx, bx - px * 16, by - py * 16, bx + px * 16, by + py * 16);
    });
    // Ice spray.
    for (var i = 0; i < 16; i++) {
      var a = state.time * 26 + i * 2.39;
      var rx = st.x + ux * (R + 14) + Math.cos(a) * 24;
      var ry = st.y + uy * (R + 14) + Math.sin(a) * 16;
      ctx.beginPath(); ctx.arc(rx, ry, 1.4 + (i % 3) * 0.7, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255,255,255,0.95)'; ctx.fill();
    }
    ctx.restore();
    pill(ctx, st.x - 40, st.y - R - 52, 'SWEEPING! STRAIGHTER + FARTHER', '#d81f26');
  }

  function drawParticles(ctx, state) {
    state.particles.forEach(function (p) {
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255,214,90,' + Math.max(0, p.life) + ')'; ctx.fill();
    });
  }

  // Tactical labels on the stones that shape the end: guards in front of
  // the house are named, so the strategy reads straight off the picture.
  function drawCallouts(ctx, state) {
    if (state.phase === 'menu') return;
    var guards = state.stones.filter(function (st) {
      return st.active && !st.delivered && st.x > S.hogLineX && st.x < S.houseX - S.houseR + 26 &&
        Math.abs(st.y - S.centerY) < 120;
    });
    guards.slice(0, 2).forEach(function (st) {
      chip(ctx, st.x, st.y - R - 17, st.team === 'player' ? 'YOUR GUARD' : 'RIVAL GUARD',
        st.team === 'player' ? '#b81f2d' : '#8a6500');
    });
  }

  // Broadcast score bug: end, big score, hammer, stones still to throw.
  function drawScoreBug(ctx, state) {
    var w = 472, h = 52, x = 14, y = 10;
    ctx.save();
    ctx.fillStyle = 'rgba(6,20,40,0.92)';
    roundRect(ctx, x, y, w, h, 12); ctx.fill();
    ctx.strokeStyle = '#ffd94d'; ctx.lineWidth = 2.2;
    roundRect(ctx, x, y, w, h, 12); ctx.stroke();
    ctx.textAlign = 'left';
    ctx.font = '800 21px system-ui, sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.fillText('END ' + state.end + '/' + state.totalEnds, x + 15, y + 34);
    ctx.fillStyle = SS.TEAMS.player.light;
    ctx.fillText('YOU ' + state.totals.player, x + 128, y + 34);
    ctx.fillStyle = '#ffffff';
    ctx.fillText('—', x + 216, y + 34);
    ctx.fillStyle = SS.TEAMS.ai.light;
    ctx.fillText(state.totals.ai + ' RIVAL', x + 240, y + 34);
    // Hammer: who throws last, in a gold block nobody can miss.
    var hammerName = state.hammer === 'player' ? 'YOU' : 'RIVAL';
    ctx.fillStyle = '#ffd94d';
    roundRect(ctx, x + 356, y + 7, 108, 38, 9); ctx.fill();
    ctx.fillStyle = '#3a2800'; ctx.textAlign = 'center';
    ctx.font = '800 15px system-ui, sans-serif';
    ctx.fillText('🔨 HAMMER', x + 410, y + 25);
    ctx.font = '800 14px system-ui, sans-serif';
    ctx.fillText(hammerName + ' LAST', x + 410, y + 41);
    ctx.restore();
  }

  // The shot being played, named like a broadcast graphic: the tactical
  // idea (guard / draw / takeout) plus weight and curl while aiming.
  function drawShotBanner(ctx, state) {
    var label = null;
    if (state.phase === 'aiming' || state.phase === 'ai-aiming') {
      var who = state.phase === 'aiming' ? 'YOUR SHOT' : 'RIVAL SHOT';
      var kind = state.aim.power < 43 ? 'GUARD' : state.aim.power > 58 ? 'TAKEOUT' : 'DRAW TO THE BUTTON';
      var curl = state.aim.spin > 0 ? 'CURL RIGHT' : state.aim.spin < 0 ? 'CURL LEFT' : 'STRAIGHT';
      label = who + ': ' + kind + ' · WEIGHT ' + Math.round(state.aim.power) + '% · ' + curl;
    } else if (state.phase === 'moving' && state.sweeping) {
      label = 'DRAW + SWEEP: BRUSHES BEND THE LINE BACK';
    }
    if (!label) return;
    ctx.save();
    ctx.font = '800 17px system-ui, sans-serif'; ctx.textAlign = 'center';
    var w = ctx.measureText(label).width + 44;
    var x = SS.VIEW_W - w - 14, y = 10;
    ctx.fillStyle = 'rgba(6,20,40,0.92)';
    roundRect(ctx, x, y, w, 40, 11); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 1.8;
    roundRect(ctx, x, y, w, 40, 11); ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.fillText(label, x + w / 2, y + 26);
    ctx.restore();
  }

  function drawPrompt(ctx, state) {
    if (state.phase === 'moving' && state.delivered && state.delivered.team === 'player' && !state.sweeping) {
      var blink = 0.74 + Math.sin(state.time * 6) * 0.26;
      ctx.save(); ctx.globalAlpha = blink;
      pill(ctx, SS.VIEW_W / 2, SS.VIEW_H - 58, 'HOLD SPACE OR MOUSE TO SWEEP — STRAIGHTER & FARTHER', '#123a63');
      ctx.restore();
    }
    if (state.banner) {
      ctx.save();
      ctx.font = '800 34px system-ui, sans-serif'; ctx.textAlign = 'center';
      var w = ctx.measureText(state.banner).width + 64;
      ctx.fillStyle = 'rgba(6,20,40,0.93)';
      roundRect(ctx, SS.VIEW_W / 2 - w / 2, 68, w, 60, 15); ctx.fill();
      ctx.strokeStyle = '#ffd94d'; ctx.lineWidth = 2.6;
      roundRect(ctx, SS.VIEW_W / 2 - w / 2, 68, w, 60, 15); ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.fillText(state.banner, SS.VIEW_W / 2, 109);
      ctx.restore();
    }
  }

  function pill(ctx, cx, cy, text, color) {
    ctx.save();
    ctx.font = '800 15px system-ui, sans-serif'; ctx.textAlign = 'center';
    var w = ctx.measureText(text).width + 30;
    ctx.fillStyle = color;
    roundRect(ctx, cx - w / 2, cy - 16, w, 32, 16); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 1.6;
    roundRect(ctx, cx - w / 2, cy - 16, w, 32, 16); ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.fillText(text, cx, cy + 5.5);
    ctx.restore();
  }

  function drawStar(ctx, cx, cy, r, color) {
    ctx.save();
    ctx.beginPath();
    for (var i = 0; i < 10; i++) {
      var rad = i % 2 ? r * 0.45 : r;
      var a = -Math.PI / 2 + i * Math.PI / 5;
      var x = cx + Math.cos(a) * rad, y = cy + Math.sin(a) * rad;
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fillStyle = color; ctx.fill();
    ctx.strokeStyle = '#8a5f00'; ctx.lineWidth = 1.3; ctx.stroke();
    ctx.restore();
  }

  function line(ctx, x1, y1, x2, y2) {
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
  }
  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
})(window.SS = window.SS || {});

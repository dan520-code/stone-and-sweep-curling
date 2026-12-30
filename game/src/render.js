// Canvas rendering: the sheet from above — pebbled ice, painted house,
// granite stones with coloured handles, brush and brush trail, aim guide,
// and the on-ice score bug (end, hammer, score always visible).
(function (SS) {
  'use strict';
  var S = SS.SHEET, R = SS.STONE_R;

  // Deterministic pebble speckle so the ice looks the same every frame.
  var pebbles = [];
  (function () {
    var seed = 1234567;
    function rnd() { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; }
    for (var i = 0; i < 900; i++) {
      pebbles.push({
        x: S.left + rnd() * (S.right - S.left),
        y: S.top + rnd() * (S.bottom - S.top),
        r: 0.8 + rnd() * 1.8, a: 0.04 + rnd() * 0.08,
      });
    }
  })();

  SS.render = function (ctx, state) {
    ctx.save();
    ctx.clearRect(0, 0, SS.VIEW_W, SS.VIEW_H);
    drawSurround(ctx);
    applyCamera(ctx, state);
    drawSheet(ctx, state);
    drawBrushTrail(ctx, state);
    drawAimGuide(ctx, state);
    drawStones(ctx, state);
    drawBrush(ctx, state);
    drawParticles(ctx, state);
    ctx.restore();
    drawScoreBug(ctx, state);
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

  function drawSurround(ctx) {
    var g = ctx.createLinearGradient(0, 0, 0, SS.VIEW_H);
    g.addColorStop(0, '#10233f'); g.addColorStop(1, '#0a1830');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, SS.VIEW_W, SS.VIEW_H);
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.font = '700 17px system-ui, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText('SHEET 1', SS.VIEW_W - 40, 34);
    ctx.textAlign = 'left';
    ctx.fillText('EST. 2026 · ZHANJIANG ICE', 40, SS.VIEW_H - 18);
    ctx.textAlign = 'right';
    ctx.fillText('SWEEP HARD · DRAW TRUE', SS.VIEW_W - 40, SS.VIEW_H - 18);
    ctx.textAlign = 'left';
  }

  function drawSheet(ctx, state) {
    var x = S.left, y = S.top, w = S.right - S.left, h = S.bottom - S.top;
    // Ice body with a soft lengthwise sheen.
    var g = ctx.createLinearGradient(x, y, x, y + h);
    g.addColorStop(0, '#dceefb'); g.addColorStop(0.5, '#f4faff'); g.addColorStop(1, '#d3e7f7');
    ctx.fillStyle = g;
    roundRect(ctx, x, y, w, h, 14); ctx.fill();
    ctx.save();
    roundRect(ctx, x, y, w, h, 14); ctx.clip();
    // Pebble texture.
    for (var i = 0; i < pebbles.length; i++) {
      var p = pebbles[i];
      ctx.fillStyle = 'rgba(120,165,205,' + p.a + ')';
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
    }
    // Skating sheen bands.
    ctx.fillStyle = 'rgba(255,255,255,0.20)';
    ctx.fillRect(x, S.centerY - 120, w, 46);
    ctx.fillRect(x, S.centerY + 74, w, 46);

    drawHouse(ctx);
    // Centre line and tee line.
    ctx.strokeStyle = 'rgba(70,110,160,0.45)'; ctx.lineWidth = 2;
    line(ctx, x, S.centerY, S.right, S.centerY);
    line(ctx, S.houseX, y, S.houseX, y + h);
    // Hog lines (delivery end faint, far end bold) and back line.
    ctx.fillStyle = 'rgba(210,40,40,0.35)';
    ctx.fillRect(300, y, 7, h);
    ctx.fillStyle = 'rgba(210,40,40,0.85)';
    ctx.fillRect(S.hogLineX - 4, y, 8, h);
    ctx.fillStyle = 'rgba(70,110,160,0.7)';
    ctx.fillRect(S.backLineX, y, 4, h);
    // Hack footholds at the delivery end.
    ctx.fillStyle = '#33506e';
    roundRect(ctx, S.hackX - 34, S.centerY - 30, 30, 13, 5); ctx.fill();
    roundRect(ctx, S.hackX - 34, S.centerY + 17, 30, 13, 5); ctx.fill();
    // Line labels.
    ctx.fillStyle = 'rgba(150,30,30,0.9)';
    ctx.font = '700 13px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('HOG LINE', S.hogLineX, y + 20);
    ctx.fillStyle = 'rgba(50,85,130,0.9)';
    ctx.fillText('BACK LINE', S.backLineX - 34, y + 20);
    ctx.fillText('HACK', S.hackX - 18, y + h - 14);
    ctx.restore();
    // Sheet edge.
    ctx.strokeStyle = '#7fb2dd'; ctx.lineWidth = 3;
    roundRect(ctx, x, y, w, h, 14); ctx.stroke();
  }

  function drawHouse(ctx) {
    var rings = [
      [S.houseR, '#1c5fb8'], [S.ring8R, '#ffffff'],
      [S.ring4R, '#d92b2b'], [S.buttonR, '#ffffff'],
    ];
    rings.forEach(function (ring) {
      ctx.beginPath();
      ctx.arc(S.houseX, S.centerY, ring[0], 0, Math.PI * 2);
      ctx.fillStyle = ring[1]; ctx.fill();
      ctx.strokeStyle = 'rgba(40,70,110,0.35)'; ctx.lineWidth = 1.5; ctx.stroke();
    });
    ctx.beginPath();
    ctx.arc(S.houseX, S.centerY, 4, 0, Math.PI * 2);
    ctx.fillStyle = '#d92b2b'; ctx.fill();
  }

  // The polished path the brushes leave behind: a bright streak on the ice
  // that lingers for a few seconds after sweeping.
  function drawBrushTrail(ctx, state) {
    var trail = state.brushTrail;
    if (!trail.length) return;
    // One smooth path per layer; per-segment strokes would band at the joints.
    ctx.save();
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    var fresh = trail.filter(function (p) { return p.age < 6; });
    if (fresh.length > 1) {
      var layers = [[30, 'rgba(255,255,255,0.55)'], [17, 'rgba(165,215,250,0.55)']];
      layers.forEach(function (layer) {
        ctx.strokeStyle = layer[1];
        ctx.lineWidth = layer[0];
        ctx.beginPath();
        ctx.moveTo(fresh[0].x, fresh[0].y);
        for (var i = 1; i < fresh.length; i++) ctx.lineTo(fresh[i].x, fresh[i].y);
        ctx.stroke();
      });
    }
    ctx.restore();
  }

  function drawAimGuide(ctx, state) {
    if (state.phase !== 'aiming' && state.phase !== 'ai-aiming') return;
    var aim = state.aim;
    var sim = SS.simulateShot(aim.angle, aim.power, aim.spin, 1.5);
    // Dotted preview of the first stretch: line and curl, not the ending.
    ctx.save();
    sim.points.forEach(function (p, i) {
      if (i === 0) return;
      var fade = 1 - i / sim.points.length;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 4.5 - i * 0.12, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(16,60,110,' + (0.15 + 0.6 * fade) + ')';
      ctx.fill();
    });
    // Curl arrow beside the hack, curving the way the stone will bend.
    if (aim.spin !== 0) {
      var dir = aim.spin > 0 ? 1 : -1;
      ctx.strokeStyle = 'rgba(16,60,110,0.85)'; ctx.lineWidth = 3.5; ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(S.hackX + 66, S.centerY, 34, dir > 0 ? -0.4 : Math.PI + 0.4, dir > 0 ? 1.15 : Math.PI - 1.15, dir < 0);
      ctx.stroke();
      var tipA = dir > 0 ? 1.15 : Math.PI - 1.15;
      var tx = S.hackX + 66 + Math.cos(tipA) * 34, ty = S.centerY + Math.sin(tipA) * 34;
      ctx.fillStyle = 'rgba(16,60,110,0.9)';
      ctx.beginPath();
      ctx.moveTo(tx + 9, ty + dir * 3);
      ctx.lineTo(tx - 7, ty - dir * 7);
      ctx.lineTo(tx - 4, ty + dir * 9);
      ctx.closePath(); ctx.fill();
      ctx.font = '700 13px system-ui, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(dir > 0 ? 'CURL →' : '← CURL', S.hackX + 66, S.centerY - 52);
    }
    ctx.restore();
    // The stone waiting in the hack.
    drawStone(ctx, { x: S.hackX, y: S.centerY, team: state.turnTeam, handle: state.time * 0.6, active: true }, state, false);
  }

  function drawStones(ctx, state) {
    // Slide trails first, under the stones.
    state.stones.forEach(function (st) {
      if (!st.active || st.trail.length < 2) return;
      ctx.save(); ctx.lineCap = 'round';
      for (var i = 1; i < st.trail.length; i++) {
        ctx.strokeStyle = 'rgba(255,255,255,' + (0.35 * i / st.trail.length) + ')';
        ctx.lineWidth = 12;
        line(ctx, st.trail[i - 1].x, st.trail[i - 1].y, st.trail[i].x, st.trail[i].y);
      }
      ctx.restore();
    });
    var counting = state.counting || [];
    state.stones.forEach(function (st) {
      if (st.active) drawStone(ctx, st, state, counting.indexOf(st) >= 0);
    });
    // Number badges on counting stones during scoring.
    counting.forEach(function (st, i) {
      ctx.beginPath();
      ctx.arc(st.x + R - 2, st.y - R + 2, 11, 0, Math.PI * 2);
      ctx.fillStyle = '#ffb400'; ctx.fill();
      ctx.strokeStyle = '#7a5200'; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = '#3a2800';
      ctx.font = '800 13px system-ui, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(String(i + 1), st.x + R - 2, st.y - R + 6.5);
    });
    // Star over the shot stone (closest to the button) while playing.
    if (state.phase !== 'scoring' && state.phase !== 'match-over') {
      var inHouse = state.stones.filter(SS.inHouse)
        .sort(function (a, b) { return SS.distToButton(a) - SS.distToButton(b); });
      if (inHouse.length) drawStar(ctx, inHouse[0].x, inHouse[0].y - R - 13, 8, '#ffb400');
    }
  }

  function drawStone(ctx, st, state, isCounting) {
    var team = SS.TEAMS[st.team];
    ctx.save();
    // Shadow.
    ctx.beginPath();
    ctx.ellipse(st.x + 3, st.y + 5, R + 1, R * 0.82, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(30,60,95,0.28)'; ctx.fill();
    // Granite body.
    var g = ctx.createRadialGradient(st.x - 5, st.y - 6, 3, st.x, st.y, R + 2);
    g.addColorStop(0, '#f2f5f7'); g.addColorStop(0.65, '#c3ccd4'); g.addColorStop(1, '#828e99');
    ctx.beginPath(); ctx.arc(st.x, st.y, R, 0, Math.PI * 2);
    ctx.fillStyle = g; ctx.fill();
    ctx.strokeStyle = '#5d6873'; ctx.lineWidth = 1.6; ctx.stroke();
    // Running band.
    ctx.beginPath(); ctx.arc(st.x, st.y, R - 3.5, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(90,105,120,0.55)'; ctx.lineWidth = 2.4; ctx.stroke();
    // Team-coloured top and handle; the handle turns as the stone rotates.
    ctx.beginPath(); ctx.arc(st.x, st.y, R - 6, 0, Math.PI * 2);
    ctx.fillStyle = team.color; ctx.fill();
    ctx.strokeStyle = team.dark; ctx.lineWidth = 1.4; ctx.stroke();
    ctx.translate(st.x, st.y); ctx.rotate(st.handle || 0);
    ctx.fillStyle = team.dark;
    roundRect(ctx, -10, -3.2, 20, 6.4, 3.2); ctx.fill();
    ctx.fillStyle = team.light;
    roundRect(ctx, -10, -3.2, 20, 2.6, 1.3); ctx.fill();
    ctx.restore();
    if (isCounting) {
      var pulse = 3 + Math.sin(state.time * 5) * 1.6;
      ctx.beginPath(); ctx.arc(st.x, st.y, R + 5 + pulse, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(255,180,0,0.95)'; ctx.lineWidth = 3.5; ctx.stroke();
    }
  }

  // Two brushes working in front of the delivered stone while sweeping.
  function drawBrush(ctx, state) {
    var st = state.delivered;
    if (!state.sweeping || !st || !st.active || SS.stoneSpeed(st) === 0) return;
    var speed = SS.stoneSpeed(st);
    var ux = st.vx / speed, uy = st.vy / speed;
    var px = -uy, py = ux;
    ctx.save();
    [-1, 1].forEach(function (side) {
      var sway = Math.sin(state.time * 17 + side * 1.7) * 15;
      var bx = st.x + ux * (R + 17) + px * (side * 13 + sway);
      var by = st.y + uy * (R + 17) + py * (side * 13 + sway);
      // Handle reaching back toward the sweeper.
      ctx.strokeStyle = '#6b4a2a'; ctx.lineWidth = 4; ctx.lineCap = 'round';
      line(ctx, bx, by, bx - ux * 52 + px * side * 26, by - uy * 52 + py * side * 26);
      // Brush head across the line of travel.
      ctx.strokeStyle = '#123a63'; ctx.lineWidth = 9;
      line(ctx, bx - px * 15, by - py * 15, bx + px * 15, by + py * 15);
      ctx.strokeStyle = '#ffd94d'; ctx.lineWidth = 4;
      line(ctx, bx - px * 15, by - py * 15, bx + px * 15, by + py * 15);
    });
    // Ice spray.
    for (var i = 0; i < 9; i++) {
      var a = state.time * 23 + i * 2.4;
      var rx = st.x + ux * (R + 12) + Math.cos(a) * 20;
      var ry = st.y + uy * (R + 12) + Math.sin(a) * 14;
      ctx.beginPath(); ctx.arc(rx, ry, 1.8, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255,255,255,0.9)'; ctx.fill();
    }
    ctx.restore();
    pill(ctx, st.x, st.y - R - 30, 'SWEEPING!', '#d92b2b');
  }

  function drawParticles(ctx, state) {
    state.particles.forEach(function (p) {
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255,214,90,' + Math.max(0, p.life) + ')'; ctx.fill();
    });
  }

  // End, hammer and score, always on screen in the top-left of the ice.
  function drawScoreBug(ctx, state) {
    var w = 408, h = 44, x = 16, y = 12;
    ctx.save();
    ctx.fillStyle = 'rgba(8,24,46,0.88)';
    roundRect(ctx, x, y, w, h, 10); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 1.5;
    roundRect(ctx, x, y, w, h, 10); ctx.stroke();
    ctx.font = '800 19px system-ui, sans-serif'; ctx.textAlign = 'left';
    ctx.fillStyle = '#ffffff';
    ctx.fillText('END ' + state.end + '/' + state.totalEnds, x + 14, y + 29);
    ctx.fillStyle = SS.TEAMS.player.light;
    ctx.fillText('YOU ' + state.totals.player, x + 118, y + 29);
    ctx.fillStyle = '#ffffff';
    ctx.fillText('—', x + 196, y + 29);
    ctx.fillStyle = SS.TEAMS.ai.light;
    ctx.fillText(state.totals.ai + ' RIVAL', x + 218, y + 29);
    // Hammer marker: who throws last this end.
    var hammerName = state.hammer === 'player' ? 'YOU' : 'RIVAL';
    ctx.font = '800 13px system-ui, sans-serif';
    ctx.fillStyle = '#ffd94d';
    ctx.fillText('🔨 HAMMER: ' + hammerName, x + 308, y + 20);
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.font = '600 11px system-ui, sans-serif';
    ctx.fillText('(throws last)', x + 308, y + 36);
    ctx.restore();
  }

  function drawPrompt(ctx, state) {
    if (state.phase === 'moving' && state.delivered && state.delivered.team === 'player' && !state.sweeping) {
      var blink = 0.72 + Math.sin(state.time * 6) * 0.28;
      ctx.save(); ctx.globalAlpha = blink;
      pill(ctx, SS.VIEW_W / 2, SS.VIEW_H - 34, 'HOLD SPACE OR MOUSE TO SWEEP — straighter & farther', '#123a63');
      ctx.restore();
    }
    if (state.banner) {
      ctx.save();
      ctx.font = '800 30px system-ui, sans-serif'; ctx.textAlign = 'center';
      var w = ctx.measureText(state.banner).width + 56;
      ctx.fillStyle = 'rgba(8,24,46,0.9)';
      roundRect(ctx, SS.VIEW_W / 2 - w / 2, 66, w, 54, 14); ctx.fill();
      ctx.strokeStyle = '#ffd94d'; ctx.lineWidth = 2;
      roundRect(ctx, SS.VIEW_W / 2 - w / 2, 66, w, 54, 14); ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.fillText(state.banner, SS.VIEW_W / 2, 103);
      ctx.restore();
    }
  }

  function pill(ctx, cx, cy, text, color) {
    ctx.save();
    ctx.font = '800 15px system-ui, sans-serif'; ctx.textAlign = 'center';
    var w = ctx.measureText(text).width + 28;
    ctx.fillStyle = color;
    roundRect(ctx, cx - w / 2, cy - 15, w, 30, 15); ctx.fill();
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
    ctx.strokeStyle = '#8a5f00'; ctx.lineWidth = 1.2; ctx.stroke();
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

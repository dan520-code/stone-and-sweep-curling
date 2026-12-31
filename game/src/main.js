// Stone & Sweep — game state machine and page wiring.
// Phases: menu -> aiming / ai-aiming -> moving -> scoring -> (next end | match-over).
// Hammer rule: the team that scores throws first next end, so the other
// team holds the hammer (last stone); a blank end keeps the hammer.
(function (SS) {
  'use strict';
  var S = SS.SHEET;

  var canvas = document.getElementById('ice');
  var ctx = canvas.getContext('2d');
  var el = {};
  ['scoreboard', 'turn-label', 'stones-left', 'message', 'power-fill', 'power-value',
   'throw-btn', 'sweep-btn', 'pause-btn', 'sound-btn', 'camera-btn', 'restart-btn',
   'difficulty', 'menu-overlay', 'start-btn', 'pause-overlay', 'resume-btn',
   'pause-restart-btn', 'menu-difficulty'].forEach(function (id) {
    el[id] = document.getElementById(id);
  });
  var curlButtons = Array.prototype.slice.call(document.querySelectorAll('[data-curl]'));

  var game = {
    audio: new SS.SoundFX(),
    difficulty: 'normal',
    state: null,
  };

  function freshState() {
    return {
      phase: 'menu', paused: false, frozen: false, time: 0,
      stones: [], delivered: null, counting: [],
      end: 1, totalEnds: SS.ENDS, hammer: 'player', turnTeam: 'ai',
      thrown: { player: 0, ai: 0 },
      endScores: { player: [], ai: [] },
      totals: { player: 0, ai: 0 },
      aim: { angle: 0, power: 48, spin: 1 },
      sweeping: false, sweepHeld: false, aiShot: null, aiTimer: 0,
      brushTrail: [], particles: [], banner: '', camera: 'full',
    };
  }
  game.state = freshState();

  // ---------- match flow ----------
  game.newMatch = function () {
    var camera = game.state.camera;
    game.state = freshState();
    game.state.camera = camera;
    el['menu-overlay'].classList.add('hidden');
    el['pause-overlay'].classList.add('hidden');
    startEnd();
    setMessage('End 1 — you hold the hammer and throw last. Draw one to the button!');
  };

  function startEnd() {
    var st = game.state;
    st.stones = []; st.delivered = null; st.counting = [];
    st.thrown = { player: 0, ai: 0 };
    st.brushTrail = []; st.particles = []; st.banner = '';
    st.turnTeam = st.hammer === 'player' ? 'ai' : 'player'; // hammer throws last
    beginTurn();
    refreshUI();
  }

  function beginTurn() {
    var st = game.state;
    st.sweeping = false; st.sweepHeld = false;
    if (st.turnTeam === 'player') {
      st.phase = 'aiming';
      resetAim();
      setMessage('Your throw — aim with the mouse, set weight, Space to throw.');
    } else {
      st.phase = 'ai-aiming';
      st.aiTimer = 0;
      st.aiShot = SS.chooseAiShot(st.stones, {
        stonesLeft: {
          player: SS.STONES_PER_END - st.thrown.player,
          ai: SS.STONES_PER_END - st.thrown.ai,
        },
        hammer: st.hammer,
      }, game.difficulty);
      st.aim = { angle: st.aiShot.angle, power: 0, spin: st.aiShot.spin };
      setMessage(SS.describeShot(st.aiShot, 'Rival') + '…');
    }
    refreshUI();
  }

  function resetAim() {
    var st = game.state;
    var dist = S.houseX - S.hackX;
    var power = SS.speedToPower(SS.drawSpeed(dist));
    var drift = SS.expectedCurl(power, 1);
    st.aim = { angle: -Math.atan2(drift, dist) * 180 / Math.PI, power: power, spin: 1 };
  }

  function launch(team, shot) {
    var st = game.state;
    var stone = SS.makeStone(team, S.hackX, S.centerY);
    var a = shot.angle * Math.PI / 180, v = SS.powerToSpeed(shot.power);
    stone.vx = Math.cos(a) * v;
    stone.vy = Math.sin(a) * v;
    stone.spin = shot.spin;
    stone.delivered = true;
    st.stones.push(stone);
    st.delivered = stone;
    st.thrown[team]++;
    st.phase = 'moving';
    st.banner = '';
    game.audio.throwStone();
    if (team === 'player') setMessage('Stone away — hold Space or mouse to sweep it straighter and farther.');
    refreshUI();
  }

  game.throwPlayerStone = function () {
    if (game.state.phase !== 'aiming' || game.state.paused) return;
    launch('player', game.state.aim);
  };

  function settleDelivery() {
    var st = game.state;
    var stone = st.delivered;
    st.sweeping = false;
    game.audio.stopSweep();
    if (stone && stone.active && stone.x < S.hogLineX && !stone.touched) {
      stone.active = false;
      st.banner = 'HOGGED — stone removed';
      setMessage('That stone never crossed the hog line, so it comes off. More weight!');
    }
    if (stone) { stone.delivered = false; stone.trail = []; }
    st.delivered = null;
    var totalThrown = st.thrown.player + st.thrown.ai;
    if (totalThrown >= SS.STONES_PER_END * 2) { finishEnd(); return; }
    st.turnTeam = st.turnTeam === 'player' ? 'ai' : 'player';
    var keepBanner = st.banner;
    beginTurn();
    if (keepBanner) st.banner = keepBanner;
    setTimeout(function () { if (game.state.banner === keepBanner) game.state.banner = ''; }, 2200);
  }

  function finishEnd() {
    var st = game.state;
    var result = SS.scoreEnd(st.stones);
    st.counting = result.counting;
    st.endScores.player.push(result.scorer === 'player' ? result.points : 0);
    st.endScores.ai.push(result.scorer === 'ai' ? result.points : 0);
    if (result.scorer) st.totals[result.scorer] += result.points;
    game.audio.score(result.points);

    var matchDone = st.end >= st.totalEnds && st.totals.player !== st.totals.ai;
    if (result.scorer) {
      // Scoring team throws first next end; hammer passes to the other side.
      st.hammer = result.scorer === 'player' ? 'ai' : 'player';
    }
    if (matchDone) {
      st.phase = 'match-over';
      var won = st.totals.player > st.totals.ai;
      st.banner = (won ? 'YOU WIN ' : 'RIVAL WINS ') + st.totals.player + ' — ' + st.totals.ai;
      setMessage(won ? 'Champion of Sheet 1. Play again?' : 'The rival takes it. Run it back?');
    } else {
      st.phase = 'scoring';
      st.banner = result.scorer
        ? (result.scorer === 'player' ? 'YOU SCORE ' : 'RIVAL SCORES ') + result.points + '!'
        : 'BLANK END — no score';
      setMessage(result.scorer
        ? 'Counting stones are ringed in gold. Hammer: ' + (st.hammer === 'player' ? 'you' : 'rival') + ' next end.'
        : 'Nobody in the house. Hammer stays with ' + (st.hammer === 'player' ? 'you' : 'the rival') + '.');
    }
    refreshUI();
  }

  game.confirm = function () {
    var st = game.state;
    if (st.phase === 'scoring') {
      if (st.end >= st.totalEnds && st.totals.player === st.totals.ai) {
        st.totalEnds++; // tied match: one extra end decides it
        st.end++;
        startEnd();
        setMessage('Tied match — extra end! Winner takes all.');
      } else {
        st.end++;
        startEnd();
        setMessage('End ' + st.end + ' — hammer with ' + (st.hammer === 'player' ? 'you' : 'the rival') + '.');
      }
    } else if (st.phase === 'match-over') {
      game.newMatch();
    } else if (st.phase === 'menu') {
      game.newMatch();
    }
  };

  game.restartMatch = function () { game.newMatch(); };

  // ---------- controls ----------
  game.setAimAngle = function (deg) {
    game.state.aim.angle = Math.max(-7, Math.min(7, deg));
  };
  game.adjustPower = function (delta) {
    game.state.aim.power = Math.max(4, Math.min(100, game.state.aim.power + delta));
  };
  game.cycleCurl = function (dir) {
    var order = [-1, 0, 1];
    var i = order.indexOf(game.state.aim.spin);
    game.state.aim.spin = order[Math.max(0, Math.min(2, i + dir))];
    refreshUI();
  };
  game.setCurl = function (spin) { game.state.aim.spin = spin; refreshUI(); };
  game.setSweepHeld = function (held) { game.state.sweepHeld = held; };
  game.togglePause = function () {
    var st = game.state;
    if (st.phase === 'menu') return;
    st.paused = !st.paused;
    el['pause-overlay'].classList.toggle('hidden', !st.paused);
    if (st.paused) game.audio.stopSweep();
  };
  game.toggleSound = function () {
    var on = game.audio.toggle();
    el['sound-btn'].textContent = on ? 'Sound: On' : 'Sound: Off';
  };
  game.toggleCamera = function () {
    game.state.camera = game.state.camera === 'full' ? 'follow' : 'full';
    el['camera-btn'].textContent = 'Camera: ' + (game.state.camera === 'full' ? 'Full sheet' : 'Follow stone');
  };

  // ---------- per-frame update ----------
  function update(dt) {
    var st = game.state;
    st.time += dt;
    if (game.pollHeldKeys) game.pollHeldKeys(dt);

    if (st.phase === 'ai-aiming') {
      st.aiTimer += dt;
      var t = Math.min(1, st.aiTimer / 1.15);
      st.aim.power = st.aiShot.power * (1 - Math.pow(1 - t, 3)); // ease-out weight build
      if (t >= 1) launch('ai', st.aiShot);
    }

    if (st.phase === 'moving' && st.delivered) {
      var stone = st.delivered;
      var speed = SS.stoneSpeed(stone);
      var wantSweep = stone.team === 'player'
        ? st.sweepHeld
        : !!(st.aiShot && st.aiShot.willSweep && stone.x > 400 && stone.x < S.houseX - 30 && speed > 70);
      st.sweeping = wantSweep && stone.active && speed > 0;
      if (st.sweeping) {
        game.audio.startSweep();
        var ux = stone.vx / speed, uy = stone.vy / speed;
        st.brushTrail.push({ x: stone.x + ux * (SS.STONE_R + 16), y: stone.y + uy * (SS.STONE_R + 16), age: 0 });
        if (st.brushTrail.length > 220) st.brushTrail.shift();
      } else {
        game.audio.stopSweep();
      }

      var events = SS.stepPhysics(st.stones, dt, st.sweeping);
      events.forEach(function (ev) {
        if (ev.impact) {
          game.audio.collision(ev.impact);
          spawnParticles(ev.x, ev.y, Math.min(16, 4 + ev.impact / 18));
        }
      });
      st.stones.forEach(function (s) {
        if (s.active && SS.stoneSpeed(s) > 30) {
          s.trail.push({ x: s.x, y: s.y });
          if (s.trail.length > 24) s.trail.shift();
        } else if (s.trail.length) s.trail.shift();
      });
      if (SS.allStopped(st.stones)) settleDelivery();
    }

    st.brushTrail.forEach(function (p) { p.age += dt; });
    st.brushTrail = st.brushTrail.filter(function (p) { return p.age < 6; });
    st.particles = st.particles.filter(function (p) {
      p.life -= dt * 1.6; p.x += p.vx * dt; p.y += p.vy * dt;
      return p.life > 0;
    });
    refreshPowerMeter();
  }

  function spawnParticles(x, y, count) {
    for (var i = 0; i < count; i++) {
      var a = Math.random() * Math.PI * 2, v = 30 + Math.random() * 90;
      game.state.particles.push({
        x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v,
        r: 1.6 + Math.random() * 2.4, life: 0.9,
      });
    }
  }

  // ---------- HUD ----------
  function setMessage(text) { el.message.textContent = text; }

  function refreshPowerMeter() {
    var power = game.state.aim.power;
    el['power-fill'].style.width = power.toFixed(1) + '%';
    el['power-value'].textContent = 'Weight ' + Math.round(power) + '%';
  }

  function refreshUI() {
    var st = game.state;
    // Scoreboard: one column per end plus total; hammer marked with a hammer.
    var ends = Math.max(st.totalEnds, st.endScores.player.length);
    var head = '<tr><th>Team</th>';
    for (var i = 1; i <= ends; i++) head += '<th' + (i === st.end ? ' class="now"' : '') + '>' + i + '</th>';
    head += '<th>Total</th></tr>';
    function row(team) {
      var cells = '<td class="team-' + team + '">' + SS.TEAMS[team].name +
        (st.hammer === team ? ' 🔨' : '') + '</td>';
      for (var j = 0; j < ends; j++) {
        var v = st.endScores[team][j];
        cells += '<td' + (j + 1 === st.end ? ' class="now"' : '') + '>' + (v === undefined ? '·' : v) + '</td>';
      }
      return '<tr>' + cells + '<td class="total">' + st.totals[team] + '</td></tr>';
    }
    el.scoreboard.innerHTML = head + row('player') + row('ai');

    var left = {
      player: SS.STONES_PER_END - st.thrown.player,
      ai: SS.STONES_PER_END - st.thrown.ai,
    };
    el['stones-left'].innerHTML =
      '<span class="dot dot-player"></span> You: ' + left.player + ' stones &nbsp; ' +
      '<span class="dot dot-ai"></span> Rival: ' + left.ai + ' stones';

    var label = {
      menu: 'Welcome to Sheet 1',
      aiming: 'End ' + st.end + ' · Your throw — stone ' + (st.thrown.player + 1) + ' of ' + SS.STONES_PER_END,
      'ai-aiming': 'End ' + st.end + ' · Rival is lining up…',
      moving: 'End ' + st.end + ' · Stone sliding…',
      scoring: 'End ' + st.end + ' complete',
      'match-over': 'Match complete',
    }[st.phase];
    el['turn-label'].textContent = label;

    var btn = el['throw-btn'];
    if (st.phase === 'aiming') { btn.disabled = false; btn.textContent = 'Throw stone (Space)'; }
    else if (st.phase === 'scoring') {
      btn.disabled = false;
      btn.textContent = st.end >= st.totalEnds && st.totals.player === st.totals.ai ? 'Play extra end' : 'Next end (Enter)';
    } else if (st.phase === 'match-over') { btn.disabled = false; btn.textContent = 'Play again'; }
    else { btn.disabled = true; btn.textContent = st.phase === 'menu' ? 'Throw stone' : 'Stone sliding…'; }

    curlButtons.forEach(function (b) {
      b.classList.toggle('active', Number(b.getAttribute('data-curl')) === st.aim.spin);
    });
    refreshPowerMeter();
  }

  // Weight guide ticks: where guard / draw / takeout weight sits.
  function placePowerTicks() {
    var guard = SS.speedToPower(SS.drawSpeed(880 - S.hackX));
    var draw = SS.speedToPower(SS.drawSpeed(S.houseX - S.hackX));
    var takeout = SS.speedToPower(SS.drawSpeed(S.houseX - S.hackX) + 185);
    [['tick-guard', guard], ['tick-draw', draw], ['tick-takeout', takeout]].forEach(function (pair) {
      var node = document.getElementById(pair[0]);
      if (node) node.style.left = pair[1].toFixed(1) + '%';
    });
  }

  // ---------- wiring ----------
  el['throw-btn'].addEventListener('click', function () {
    game.audio.ensure();
    if (game.state.phase === 'aiming') game.throwPlayerStone();
    else game.confirm();
  });
  el['sweep-btn'].addEventListener('pointerdown', function (e) { e.preventDefault(); game.setSweepHeld(true); });
  ['pointerup', 'pointerleave', 'pointercancel'].forEach(function (type) {
    el['sweep-btn'].addEventListener(type, function () { game.setSweepHeld(false); });
  });
  curlButtons.forEach(function (b) {
    b.addEventListener('click', function () { game.setCurl(Number(b.getAttribute('data-curl'))); });
  });
  el['pause-btn'].addEventListener('click', game.togglePause);
  el['resume-btn'].addEventListener('click', game.togglePause);
  el['pause-restart-btn'].addEventListener('click', game.restartMatch);
  el['restart-btn'].addEventListener('click', game.restartMatch);
  el['sound-btn'].addEventListener('click', game.toggleSound);
  el['camera-btn'].addEventListener('click', game.toggleCamera);
  el['start-btn'].addEventListener('click', function () { game.audio.ensure(); game.newMatch(); });
  function setDifficulty(value) {
    game.difficulty = value;
    el.difficulty.value = value;
    el['menu-difficulty'].value = value;
  }
  el.difficulty.addEventListener('change', function () { setDifficulty(el.difficulty.value); });
  el['menu-difficulty'].addEventListener('change', function () { setDifficulty(el['menu-difficulty'].value); });

  SS.bindInput(canvas, game);
  placePowerTicks();
  refreshUI();

  // ---------- canvas sizing + main loop ----------
  function resize() {
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    var w = canvas.clientWidth, h = canvas.clientHeight;
    if (w && h) { canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr); }
  }
  window.addEventListener('resize', resize);
  resize();

  var last = performance.now();
  function frame(now) {
    var dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (!game.state.paused && !game.state.frozen) update(dt);
    var scale = canvas.width / SS.VIEW_W;
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    SS.render(ctx, game.state);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  // ---------- staged scenes for screenshots (?shot=cover|aiming|scoring|menu) ----------
  // Each scene is a real game state rendered by the game's own code:
  // cover = a swept draw mid-flight in a crowded end, aiming = the full
  // curl arc and predicted stop, scoring = counting stones ringed gold.
  function placeStone(team, x, y, handle) {
    var s = SS.makeStone(team, x, y);
    s.handle = handle;
    game.state.stones.push(s);
    return s;
  }
  function brushTrailCurve(x0, y0, x1, y1, bend) {
    var pts = [];
    for (var i = 0; i <= 40; i++) {
      var t = i / 40;
      pts.push({
        x: x0 + (x1 - x0) * t,
        y: y0 + (y1 - y0) * t + Math.sin(t * Math.PI) * bend,
        age: (1 - t) * 2.4,
      });
    }
    return pts;
  }
  function setupShot(name) {
    var st = game.state;
    st.frozen = true;
    st.time = 2.3;
    el['menu-overlay'].classList.add('hidden');
    if (name === 'menu') {
      st.phase = 'menu';
      el['menu-overlay'].classList.remove('hidden');
      placeStone('player', S.houseX - 18, S.centerY - 26, 0.6);
      placeStone('ai', S.houseX + 44, S.centerY + 38, 2.1);
      placeStone('player', S.houseX - 190, S.centerY + 8, 1.2);
      refreshUI();
      return;
    }
    st.end = 3; st.hammer = 'player';
    st.endScores = { player: [2, 0], ai: [1, 2] };
    st.totals = { player: 2, ai: 3 };
    st.thrown = { player: 5, ai: 5 };
    // A crowded live end: centre and corner guards up, both teams packed
    // into the house, shot stone contested on the button.
    placeStone('player', S.houseX - 196, S.centerY - 6, 0.4);   // centre guard
    placeStone('ai', S.houseX - 150, S.centerY + 92, 2.4);      // corner guard
    placeStone('player', S.houseX - 14, S.centerY - 30, 1.1);   // in the 4-foot
    placeStone('ai', S.houseX + 38, S.centerY + 24, 2.9);       // counting second
    placeStone('ai', S.houseX - 72, S.centerY + 66, 0.2);
    placeStone('player', S.houseX + 86, S.centerY - 58, 1.8);
    placeStone('ai', S.houseX - 108, S.centerY - 84, 1.4);      // top of the 12-foot
    placeStone('player', S.houseX + 58, S.centerY + 88, 2.2);   // back of the house
    if (name === 'scoring') {
      // Rearrange into a finished end where red truly counts two.
      st.stones = [];
      placeStone('player', S.houseX - 196, S.centerY - 6, 0.4);
      placeStone('ai', S.houseX - 150, S.centerY + 92, 2.4);
      placeStone('player', S.houseX - 14, S.centerY - 30, 1.1);
      placeStone('player', S.houseX + 30, S.centerY + 20, 1.8);
      placeStone('ai', S.houseX + 62, S.centerY - 34, 2.9);
      placeStone('ai', S.houseX - 72, S.centerY + 66, 0.2);
      st.phase = 'scoring';
      st.end = 3;
      st.thrown = { player: 6, ai: 6 };
      st.endScores = { player: [2, 0, 2], ai: [1, 2, 0] };
      st.totals = { player: 4, ai: 3 };
      st.hammer = 'ai';
      st.banner = 'YOU SCORE 2!';
      var result = SS.scoreEnd(st.stones);
      st.counting = result.counting;
      setMessage('Counting stones are ringed in gold. Hammer passes to the rival.');
    } else if (name === 'aiming') {
      // Aiming: full curl arc, predicted stop on the button, shot named.
      st.phase = 'aiming';
      st.turnTeam = 'player';
      resetAim();
      st.aim.angle = -3.1; // start wide, let the late curl bend it home
      setMessage('Draw to the button: the arc bends late — sweep to hold the line.');
    } else {
      // cover: your last stone sliding in, both sweepers working hard,
      // the polished brush trail curving behind it toward the house.
      st.phase = 'moving';
      st.turnTeam = 'player';
      var stone = placeStone('player', 712, S.centerY + 40, 0.9);
      stone.vx = 228; stone.vy = -30; stone.spin = 1; stone.delivered = true;
      st.delivered = stone;
      st.sweeping = true;
      st.brushTrail = brushTrailCurve(320, S.centerY - 72, stone.x + 32, stone.y - 6, 46);
      setMessage('Sweeping! The brushes warm the ice — straighter and farther.');
    }
    refreshUI();
  }

  var shot = new URLSearchParams(window.location.search).get('shot');
  if (shot) setupShot(shot);

  window.StoneSweepGame = game; // handy for testing and screenshots
})(window.SS = window.SS || {});

// Keyboard and mouse controls. Aiming: mouse or arrow keys set the line,
// wheel / W / S set the weight, Q / E set the curl, Space throws — then
// hold Space (or the mouse) to sweep while your stone slides.
(function (SS) {
  'use strict';

  SS.bindInput = function (canvas, game) {
    function toLogical(evt) {
      var rect = canvas.getBoundingClientRect();
      return {
        x: (evt.clientX - rect.left) / rect.width * SS.VIEW_W,
        y: (evt.clientY - rect.top) / rect.height * SS.VIEW_H,
      };
    }

    canvas.addEventListener('mousemove', function (evt) {
      if (game.state.phase !== 'aiming') return;
      var p = toLogical(evt);
      var angle = Math.atan2(p.y - SS.SHEET.centerY, Math.max(60, p.x - SS.SHEET.hackX));
      game.setAimAngle(angle * 180 / Math.PI);
    });

    canvas.addEventListener('wheel', function (evt) {
      if (game.state.phase !== 'aiming') return;
      evt.preventDefault();
      game.adjustPower(evt.deltaY < 0 ? 1.5 : -1.5);
    }, { passive: false });

    canvas.addEventListener('mousedown', function () {
      game.audio.ensure();
      if (game.state.phase === 'moving') game.setSweepHeld(true);
    });
    window.addEventListener('mouseup', function () { game.setSweepHeld(false); });
    canvas.addEventListener('mouseleave', function () { game.setSweepHeld(false); });

    var held = {};
    window.addEventListener('keydown', function (evt) {
      var key = evt.key.toLowerCase();
      if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].indexOf(key) >= 0) evt.preventDefault();
      if (evt.repeat) return;
      held[key] = true;
      game.audio.ensure();
      if (key === ' ') {
        if (game.state.phase === 'aiming') game.throwPlayerStone();
        else if (game.state.phase === 'moving') game.setSweepHeld(true);
      } else if (key === 'q') game.cycleCurl(-1);
      else if (key === 'e') game.cycleCurl(1);
      else if (key === 'p' || key === 'escape') game.togglePause();
      else if (key === 'm') game.toggleSound();
      else if (key === 'c') game.toggleCamera();
      else if (key === 'r') game.restartMatch();
      else if (key === 'enter') game.confirm();
    });
    window.addEventListener('keyup', function (evt) {
      var key = evt.key.toLowerCase();
      held[key] = false;
      if (key === ' ') game.setSweepHeld(false);
    });

    // Held keys nudge aim and weight smoothly each frame.
    game.pollHeldKeys = function (dt) {
      if (game.state.phase !== 'aiming') return;
      if (held.arrowleft || held.a) game.setAimAngle(game.state.aim.angle - 7 * dt);
      if (held.arrowright || held.d) game.setAimAngle(game.state.aim.angle + 7 * dt);
      if (held.arrowup || held.w) game.adjustPower(26 * dt);
      if (held.arrowdown || held.s) game.adjustPower(-26 * dt);
    };
  };
})(window.SS = window.SS || {});

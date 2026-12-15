// input.js — mouse, touch and keyboard, translated into game intents:
// mark a spot, move the loupe, steer the crosshair, ask for a hint.
// It knows nothing about scoring; main.js decides what an intent means.

import { PICTURE_W, PICTURE_H } from './scenes.js';

/** Convert a pointer event on a panel canvas to picture coordinates. */
export function picturePoint(canvas, event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * PICTURE_W,
    y: ((event.clientY - rect.top) / rect.height) * PICTURE_H,
  };
}

function clampToPicture(point) {
  return {
    x: Math.max(0, Math.min(PICTURE_W, point.x)),
    y: Math.max(0, Math.min(PICTURE_H, point.y)),
  };
}

/**
 * Wire both panels and the keyboard to the game's handlers:
 * onMark(point, side), onHover(point, side), onHoverEnd(),
 * onCrosshair(point), onKey(action) for hint/pause/restart/loupe/mark.
 */
export function attachInput({ leftCanvas, rightCanvas, handlers }) {
  const crosshair = { x: PICTURE_W / 2, y: PICTURE_H / 2, visible: false };

  const wirePanel = (canvas, side) => {
    canvas.addEventListener('pointermove', (event) => {
      handlers.onHover(clampToPicture(picturePoint(canvas, event)), side);
    });
    canvas.addEventListener('pointerleave', () => handlers.onHoverEnd(side));
    canvas.addEventListener('pointerdown', (event) => {
      event.preventDefault();
      const point = clampToPicture(picturePoint(canvas, event));
      crosshair.x = point.x;
      crosshair.y = point.y;
      handlers.onMark(point, side);
    });
  };
  wirePanel(leftCanvas, 'left');
  wirePanel(rightCanvas, 'right');

  const STEP = 16;
  const FINE_STEP = 4;
  window.addEventListener('keydown', (event) => {
    const key = event.key.toLowerCase();
    const step = event.shiftKey ? FINE_STEP : STEP;
    let moved = true;
    if (key === 'arrowleft' || key === 'a') crosshair.x -= step;
    else if (key === 'arrowright' || key === 'd') crosshair.x += step;
    else if (key === 'arrowup' || key === 'w') crosshair.y -= step;
    else if (key === 'arrowdown' || key === 's') crosshair.y += step;
    else moved = false;

    if (moved) {
      event.preventDefault();
      const point = clampToPicture(crosshair);
      crosshair.x = point.x;
      crosshair.y = point.y;
      crosshair.visible = true;
      handlers.onCrosshair({ ...crosshair });
      return;
    }
    if (key === 'enter' || key === ' ') {
      event.preventDefault();
      crosshair.visible = true;
      handlers.onCrosshair({ ...crosshair });
      handlers.onMark({ x: crosshair.x, y: crosshair.y }, 'keyboard');
    } else if (key === 'h') handlers.onKey('hint');
    else if (key === 'm') handlers.onKey('loupe');
    else if (key === 'p' || key === 'escape') handlers.onKey('pause');
    else if (key === 'r') handlers.onKey('restart');
    else if (key === 'n') handlers.onKey('next');
  });

  return {
    crosshair,
    hideCrosshair() {
      crosshair.visible = false;
      handlers.onCrosshair({ ...crosshair });
    },
  };
}

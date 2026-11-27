// Gobble Run — keyboard and mouse input, nothing else.
// One clear job: turn key presses and canvas clicks into one small input
// object the world reads each frame: jumpPressed (edge), slideHeld, and
// menu clicks (start, restart, mute) as canvas hit areas.
export function createInput(canvas, handlers) {
  const input = {
    jumpPressed: false,
    slideHeld: false,
    pausePressed: false,
    restartPressed: false,
    mutePressed: false,
    startPressed: false,
    clickX: -1,
    clickY: -1,
  };
  const keys = new Set();

  function pressJump() {
    input.jumpPressed = true;
  }

  function onKeyDown(event) {
    if (event.repeat) return;
    const code = event.code;
    if (code === 'Space' || code === 'ArrowUp' || code === 'KeyW') {
      event.preventDefault();
      keys.add(code);
      pressJump();
    } else if (code === 'ArrowDown' || code === 'KeyS') {
      event.preventDefault();
      keys.add(code);
      input.slideHeld = true;
    } else if (code === 'Enter') {
      input.startPressed = true;
      input.restartPressed = true;
    } else if (code === 'KeyP' || code === 'Escape') {
      input.pausePressed = true;
    } else if (code === 'KeyR') {
      input.restartPressed = true;
    } else if (code === 'KeyM') {
      input.mutePressed = true;
    }
  }

  function onKeyUp(event) {
    const code = event.code;
    keys.delete(code);
    if (code === 'ArrowDown' || code === 'KeyS') {
      input.slideHeld = keys.has('ArrowDown') || keys.has('KeyS');
    }
  }

  function onPointerDown(event) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    input.clickX = (event.clientX - rect.left) * scaleX;
    input.clickY = (event.clientY - rect.top) * scaleY;
    pressJump();
    if (handlers && handlers.onTap) handlers.onTap(input.clickX, input.clickY);
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('pointerdown', onPointerDown);

  // The world consumes edge-triggered presses once per frame.
  input.consumeEdges = function consumeEdges() {
    const edges = {
      jumpPressed: input.jumpPressed,
      pausePressed: input.pausePressed,
      restartPressed: input.restartPressed,
      mutePressed: input.mutePressed,
      startPressed: input.startPressed,
      clickX: input.clickX,
      clickY: input.clickY,
    };
    input.jumpPressed = false;
    input.pausePressed = false;
    input.restartPressed = false;
    input.mutePressed = false;
    input.startPressed = false;
    input.clickX = -1;
    input.clickY = -1;
    return edges;
  };

  return input;
}

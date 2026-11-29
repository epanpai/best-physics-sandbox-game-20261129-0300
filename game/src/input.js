// Tumbleworks — keyboard and mouse input with per-frame edge detection:
// pressed keys and clicks are consumed once per simulation step so a fast
// frame never double-fires a tool. A drag lives from mousedown until the
// player releases it; main.js takes it once via takeDragEnd().

export function makeInput(canvas) {
  const input = {
    keys: new Set(),
    pressed: new Set(),
    mouse: { x: 0, y: 0, down: false, clicked: false, rclicked: false },
    drag: null, // { x0, y0, x, y } while held, then until takeDragEnd()
    dragEnded: false,
  };

  function toGame(e) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * 1280,
      y: ((e.clientY - rect.top) / rect.height) * 720,
    };
  }

  window.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    const k = e.key.toLowerCase();
    input.keys.add(k);
    input.pressed.add(k);
    if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) e.preventDefault();
  });
  window.addEventListener('keyup', (e) => input.keys.delete(e.key.toLowerCase()));

  canvas.addEventListener('mousemove', (e) => {
    const p = toGame(e);
    input.mouse.x = p.x;
    input.mouse.y = p.y;
  });
  canvas.addEventListener('mousedown', (e) => {
    const p = toGame(e);
    input.mouse.x = p.x;
    input.mouse.y = p.y;
    if (e.button === 0) {
      input.mouse.down = true;
      input.mouse.clicked = true;
      input.drag = { x0: p.x, y0: p.y, x: p.x, y: p.y };
      input.dragEnded = false;
    } else if (e.button === 2) {
      input.mouse.rclicked = true;
    }
  });
  window.addEventListener('mouseup', (e) => {
    if (e.button === 0) {
      input.mouse.down = false;
      if (input.drag) input.dragEnded = true;
    }
  });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  canvas.addEventListener('mouseleave', () => {
    input.mouse.down = false;
    if (input.drag) input.dragEnded = true;
  });

  return {
    ...input,
    // Called once per rendered frame, before the simulation steps.
    beginFrame() {
      if (input.drag && !input.dragEnded) {
        input.drag.x = input.mouse.x;
        input.drag.y = input.mouse.y;
      }
    },
    wasPressed(k) { return input.pressed.has(k); },
    takeClick() {
      const c = input.mouse.clicked;
      input.mouse.clicked = false;
      return c;
    },
    takeRightClick() {
      const c = input.mouse.rclicked;
      input.mouse.rclicked = false;
      return c;
    },
    // The finished drag (or null); clears it so it fires once.
    takeDragEnd() {
      if (!input.dragEnded || !input.drag) return null;
      const d = input.drag;
      input.drag = null;
      input.dragEnded = false;
      return d;
    },
    // Clear one-frame edges after the simulation consumed them.
    consumeEdges() {
      input.pressed.clear();
      input.mouse.clicked = false;
      input.mouse.rclicked = false;
    },
    isDown(k) { return input.keys.has(k); },
  };
}

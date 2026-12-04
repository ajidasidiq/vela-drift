// Keyboard and mouse: the two ways to fly the skiff.
// Arrows or WASD thrust, Space brakes, E scans, R refuels at the station,
// a click sets an autopilot target — or a site to fly to.

export function makeInput() {
  return {
    up: false,
    down: false,
    left: false,
    right: false,
    brake: false,
    scanPressed: false,
    refuelPressed: false,
    launchPressed: false, // Enter, to launch from the title screen
    click: null, // {x, y} in canvas pixels, consumed by the game loop
    hover: { x: 0, y: 0 },
  };
}

const KEYMAP = {
  ArrowUp: 'up',
  KeyW: 'up',
  ArrowDown: 'down',
  KeyS: 'down',
  ArrowLeft: 'left',
  KeyA: 'left',
  ArrowRight: 'right',
  KeyD: 'right',
  Space: 'brake',
};

export function bindInput(input, canvas, onFirstGesture) {
  let gestured = false;
  const gesture = () => {
    if (!gestured) {
      gestured = true;
      onFirstGesture();
    }
  };

  window.addEventListener('keydown', (event) => {
    gesture();
    const field = KEYMAP[event.code];
    if (field) {
      input[field] = true;
      event.preventDefault();
    }
    if (event.code === 'KeyE' && !event.repeat) input.scanPressed = true;
    if (event.code === 'KeyR' && !event.repeat) input.refuelPressed = true;
    if (event.code === 'Enter' && !event.repeat) input.launchPressed = true;
  });
  window.addEventListener('keyup', (event) => {
    const field = KEYMAP[event.code];
    if (field) input[field] = false;
  });
  canvas.addEventListener('pointerdown', (event) => {
    gesture();
    const rect = canvas.getBoundingClientRect();
    input.click = {
      x: (event.clientX - rect.left) * (canvas.width / rect.width),
      y: (event.clientY - rect.top) * (canvas.height / rect.height),
    };
  });
  canvas.addEventListener('pointermove', (event) => {
    const rect = canvas.getBoundingClientRect();
    input.hover = {
      x: (event.clientX - rect.left) * (canvas.width / rect.width),
      y: (event.clientY - rect.top) * (canvas.height / rect.height),
    };
  });
  window.addEventListener('blur', () => {
    input.up = input.down = input.left = input.right = input.brake = false;
  });
}

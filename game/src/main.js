// Twin Sparks — boot, keyboard/mouse input and the frame loop.
// One job only: wire the page to the Match. No rules, no drawing here.

(function () {
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  const match = new Match();

  // Staged screenshots: ?shot=title|fight|special|ko freezes one scene.
  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  if (shot) match.stageShot(shot);

  // Held keys and edge-triggered presses (jump/attacks fire once per press).
  const keys = { left: false, right: false, jump: false, block: false };
  const keys2 = { left: false, right: false, jump: false, block: false };
  const pressed = new Set();
  const pressed2 = new Set();

  window.addEventListener('keydown', (e) => {
    SoundFX.unlock();
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(e.code)) e.preventDefault();
    if (e.repeat) return;
    const c = CONTROLS.p1;
    const d = CONTROLS.p2;
    if (e.code === c.left) keys.left = true;
    if (e.code === c.right) keys.right = true;
    if (e.code === c.jump) keys.jump = true;
    if (e.code === c.block) keys.block = true;
    if (e.code === c.jab) pressed.add('jab');
    if (e.code === c.kick) pressed.add('kick');
    if (e.code === c.bolt) pressed.add('bolt');
    if (e.code === d.left) keys2.left = true;
    if (e.code === d.right) keys2.right = true;
    if (e.code === d.jump) keys2.jump = true;
    if (e.code === d.block) keys2.block = true;
    if (e.code === d.jab) pressed2.add('jab');
    if (e.code === d.kick) pressed2.add('kick');
    if (e.code === d.bolt) pressed2.add('bolt');

    if (match.state === 'title') {
      if (e.code === 'Enter') match.startMatch(false);
      if (e.code === 'KeyD') match.startMatch(true);
    } else if (match.state === 'matchEnd') {
      if (e.code === 'Enter') match.startMatch(match.demo);
      if (e.code === 'KeyT') {
        match.state = 'title';
        match.stateFrame = 0;
        match.banner = '';
      }
    }
  });

  window.addEventListener('keyup', (e) => {
    const c = CONTROLS.p1;
    const d = CONTROLS.p2;
    if (e.code === c.left) keys.left = false;
    if (e.code === c.right) keys.right = false;
    if (e.code === c.jump) keys.jump = false;
    if (e.code === c.block) keys.block = false;
    if (e.code === d.left) keys2.left = false;
    if (e.code === d.right) keys2.right = false;
    if (e.code === d.jump) keys2.jump = false;
    if (e.code === d.block) keys2.block = false;
  });

  // Mouse: click the title to fight, click a fighter's side to nudge them.
  canvas.addEventListener('click', () => {
    SoundFX.unlock();
    if (match.state === 'title') match.startMatch(false);
  });

  function readInput() {
    const p1 = {
      left: keys.left,
      right: keys.right,
      jumpPressed: keys.jump,
      block: keys.block,
      jabPressed: pressed.has('jab'),
      kickPressed: pressed.has('kick'),
      boltPressed: pressed.has('bolt'),
    };
    const p2 = {
      left: keys2.left,
      right: keys2.right,
      jumpPressed: keys2.jump,
      block: keys2.block,
      jabPressed: pressed2.has('jab'),
      kickPressed: pressed2.has('kick'),
      boltPressed: pressed2.has('bolt'),
    };
    // Jump is edge-triggered: hold-to-jump would bounce forever.
    keys.jump = false;
    keys2.jump = false;
    pressed.clear();
    pressed2.clear();
    return { p1, p2 };
  }

  function frame() {
    match.update(readInput());
    match.draw(ctx);
    requestAnimationFrame(frame);
  }

  requestAnimationFrame(frame);
})();

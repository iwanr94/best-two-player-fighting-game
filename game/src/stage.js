// Twin Sparks — everything the eye sees: the arena, the fighters, the sparks.
// One job only: drawing. No match rules, no input, no physics beyond particles.
// Fighters are vector figures, drawn fresh every frame: two silhouettes the
// judge can tell apart at a glance — Kala broad with a horned crest, Tira
// slim with a wave crest and a flowing sash.

const Stage = (() => {
  function rr(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function drawStage(ctx, t) {
    // Dusk sky.
    const sky = ctx.createLinearGradient(0, 0, 0, CANVAS_H);
    sky.addColorStop(0, '#241536');
    sky.addColorStop(0.45, '#5b2a4a');
    sky.addColorStop(0.72, '#c65a2e');
    sky.addColorStop(1, '#2a1a2e');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    // Low sun and its glow.
    const glow = ctx.createRadialGradient(640, 470, 10, 640, 470, 260);
    glow.addColorStop(0, 'rgba(255, 190, 90, 0.85)');
    glow.addColorStop(0.4, 'rgba(255, 120, 50, 0.35)');
    glow.addColorStop(1, 'rgba(255, 120, 50, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(340, 170, 600, 600);
    ctx.fillStyle = '#ffd98a';
    ctx.beginPath();
    ctx.arc(640, 470, 46, 0, Math.PI * 2);
    ctx.fill();

    // Distant cliffs, two layers.
    ctx.fillStyle = '#3a2340';
    ctx.beginPath();
    ctx.moveTo(0, 520);
    ctx.lineTo(180, 380);
    ctx.lineTo(320, 470);
    ctx.lineTo(470, 400);
    ctx.lineTo(640, 500);
    ctx.lineTo(820, 390);
    ctx.lineTo(980, 480);
    ctx.lineTo(1120, 410);
    ctx.lineTo(1280, 500);
    ctx.lineTo(1280, 620);
    ctx.lineTo(0, 620);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#2c1a30';
    ctx.beginPath();
    ctx.moveTo(0, 560);
    ctx.lineTo(240, 470);
    ctx.lineTo(520, 540);
    ctx.lineTo(760, 460);
    ctx.lineTo(1040, 545);
    ctx.lineTo(1280, 480);
    ctx.lineTo(1280, 620);
    ctx.lineTo(0, 620);
    ctx.closePath();
    ctx.fill();

    // Stone platform.
    ctx.fillStyle = '#4a3b52';
    ctx.fillRect(40, GROUND_Y, CANVAS_W - 80, 26);
    ctx.fillStyle = '#5d4a68';
    ctx.fillRect(40, GROUND_Y, CANVAS_W - 80, 6);
    ctx.fillStyle = '#3a2d42';
    for (let x = 80; x < CANVAS_W - 80; x += 90) {
      ctx.fillRect(x, GROUND_Y + 8, 4, 18);
    }
    ctx.fillStyle = '#241a2a';
    ctx.fillRect(40, GROUND_Y + 26, CANVAS_W - 80, 94);

    // Torches at both ends, flames flickering.
    drawTorch(ctx, 92, t);
    drawTorch(ctx, CANVAS_W - 92, t);
  }

  function drawTorch(ctx, x, t) {
    ctx.fillStyle = '#2e2138';
    ctx.fillRect(x - 5, GROUND_Y - 74, 10, 74);
    ctx.fillStyle = '#6b4a2f';
    ctx.fillRect(x - 8, GROUND_Y - 82, 16, 10);
    const f = Math.sin(t * 0.3 + x) * 3;
    ctx.fillStyle = '#ff9a2e';
    ctx.beginPath();
    ctx.moveTo(x - 9, GROUND_Y - 82);
    ctx.quadraticCurveTo(x + f - 12, GROUND_Y - 108, x + f, GROUND_Y - 122);
    ctx.quadraticCurveTo(x + f + 12, GROUND_Y - 108, x + 9, GROUND_Y - 82);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffe08a';
    ctx.beginPath();
    ctx.moveTo(x - 4, GROUND_Y - 82);
    ctx.quadraticCurveTo(x + f - 6, GROUND_Y - 98, x + f, GROUND_Y - 106);
    ctx.quadraticCurveTo(x + f + 6, GROUND_Y - 98, x + 4, GROUND_Y - 82);
    ctx.closePath();
    ctx.fill();
  }

  // --- fighters ---

  function drawFighter(ctx, f, t) {
    const d = f.def;
    ctx.save();
    ctx.translate(f.x, f.y);

    // Ground shadow.
    ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
    ctx.beginPath();
    ctx.ellipse(0, 4, 44, 8, 0, 0, Math.PI * 2);
    ctx.fill();

    if (f.state === 'ko') {
      drawLying(ctx, f);
      ctx.restore();
      return;
    }

    const lean = f.state === 'hit' ? -0.22 * f.facing : f.state === 'attack' && f.attack ? 0.12 * f.facing : 0;
    ctx.rotate(lean);
    ctx.scale(f.facing, 1);

    const bob = f.state === 'idle' ? Math.sin(t * 0.08 + f.x) * 2 : 0;
    const legSwing = f.state === 'walk' ? Math.sin(f.walkPhase) * 14 : 0;
    const air = !f.onGround;

    // Legs.
    ctx.strokeStyle = d.dark;
    ctx.lineWidth = 13;
    ctx.lineCap = 'round';
    const hipY = -58 + bob;
    if (air) {
      leg(ctx, -6, hipY, -16, -18);
      leg(ctx, 6, hipY, 18, -26);
    } else if (f.attack && f.attack.name === 'kick' && attackLive(f)) {
      leg(ctx, -8, hipY, -14, 0);
      leg(ctx, 8, hipY, 52, -34); // extended kick
    } else {
      leg(ctx, -8, hipY, -10 + legSwing, 0);
      leg(ctx, 8, hipY, 10 - legSwing, 0);
    }

    // Torso: broad for Kala, slim for Tira.
    const torsoW = d.crest === 'horns' ? 52 : 42;
    ctx.fillStyle = d.body;
    rr(ctx, -torsoW / 2, -108 + bob, torsoW, 54, 10);
    ctx.fill();
    ctx.fillStyle = d.dark;
    ctx.fillRect(-torsoW / 2, -62 + bob, torsoW, 8); // belt
    ctx.fillStyle = d.accent;
    ctx.fillRect(-6, -62 + bob, 12, 8); // belt buckle

    // Sash trailing behind (Tira) / flame scarf (Kala).
    ctx.strokeStyle = d.light;
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(-torsoW / 2 + 2, -96 + bob);
    const wave = Math.sin(t * 0.12 + f.x * 0.05) * 8;
    ctx.quadraticCurveTo(-torsoW / 2 - 22, -84 + bob + wave, -torsoW / 2 - 34, -70 + bob - wave);
    ctx.stroke();

    // Back arm.
    ctx.strokeStyle = d.dark;
    ctx.lineWidth = 11;
    leg(ctx, -6, -96 + bob, -22, -66 + bob);

    // Head + crest.
    const headY = -128 + bob;
    ctx.fillStyle = d.body;
    ctx.beginPath();
    ctx.arc(4, headY, 17, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1d1226';
    ctx.beginPath();
    ctx.arc(11, headY - 2, 3, 0, Math.PI * 2); // eye
    ctx.fill();
    if (d.crest === 'horns') {
      ctx.fillStyle = d.accent;
      ctx.beginPath();
      ctx.moveTo(-8, headY - 12);
      ctx.lineTo(-20, headY - 30);
      ctx.lineTo(-2, headY - 18);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(6, headY - 14);
      ctx.lineTo(16, headY - 32);
      ctx.lineTo(16, headY - 14);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.fillStyle = d.light;
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.arc(-6 + i * 10, headY - 16 - (i === 1 ? 5 : 0), 6, Math.PI, 0);
        ctx.fill();
      }
    }

    // Front arm: extended on punch, raised on win, guard on block.
    ctx.strokeStyle = d.body;
    ctx.lineWidth = 12;
    if (f.state === 'win') {
      leg(ctx, 8, -96 + bob, 26, -138 + bob);
    } else if (f.state === 'block') {
      leg(ctx, 8, -96 + bob, 30, -88 + bob);
      leg(ctx, -4, -96 + bob, 26, -70 + bob);
      // Block shimmer.
      ctx.strokeStyle = 'rgba(174, 243, 255, 0.8)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(34, -88 + bob, 26, -1.2, 1.2);
      ctx.stroke();
    } else if (f.attack && f.attack.name === 'jab' && attackLive(f)) {
      leg(ctx, 8, -96 + bob, 58, -96 + bob); // extended fist
      ctx.fillStyle = d.accent;
      ctx.beginPath();
      ctx.arc(60, -96 + bob, 8, 0, Math.PI * 2);
      ctx.fill();
    } else if (f.attack && f.attack.name === 'bolt' && f.stateFrame >= f.attack.move.startup - 4) {
      leg(ctx, 8, -96 + bob, 44, -100 + bob);
      ctx.fillStyle = d.accent;
      ctx.beginPath();
      ctx.arc(46, -100 + bob, 9, 0, Math.PI * 2);
      ctx.fill();
    } else {
      leg(ctx, 8, -96 + bob, 24, -72 + bob);
    }

    // White flash while reeling from a hit.
    if (f.flash > 0) {
      ctx.globalAlpha = 0.55;
      ctx.fillStyle = '#ffffff';
      rr(ctx, -torsoW / 2, -108 + bob, torsoW, 54, 10);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(4, headY, 17, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }

    ctx.restore();
  }

  function attackLive(f) {
    if (!f.attack) return false;
    const m = f.attack.move;
    return f.stateFrame >= m.startup && f.stateFrame < m.startup + m.active;
  }

  function leg(ctx, x1, y1, x2, y2) {
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  }

  function drawLying(ctx, f) {
    const d = f.def;
    ctx.rotate(f.facing * 0.06);
    ctx.fillStyle = d.dark;
    rr(ctx, -58, -16, 116, 18, 9);
    ctx.fill();
    ctx.fillStyle = d.body;
    ctx.beginPath();
    ctx.arc(62, -12, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = d.light;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(-58, -8);
    ctx.lineTo(-78, -20);
    ctx.stroke();
  }

  // --- projectiles and particles ---

  function drawBolt(ctx, b) {
    const grad = ctx.createRadialGradient(b.x, b.y, 2, b.x, b.y, 22);
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(0.35, b.color);
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(b.x, b.y, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(b.x, b.y, 7, 0, Math.PI * 2);
    ctx.fill();
  }

  function spawnSparks(list, x, y, color, n, rng) {
    for (let i = 0; i < n; i++) {
      const a = rng() * Math.PI * 2;
      const sp = 2 + rng() * 5;
      list.push({
        kind: 'spark',
        x, y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - 1,
        life: 14 + Math.floor(rng() * 8),
        max: 22,
        color,
        size: 2 + rng() * 3,
      });
    }
  }

  function spawnDust(list, x, y, n, rng) {
    for (let i = 0; i < n; i++) {
      list.push({
        kind: 'dust',
        x: x + (rng() - 0.5) * 30,
        y: y - rng() * 4,
        vx: (rng() - 0.5) * 1.6,
        vy: -0.4 - rng() * 0.8,
        life: 18 + Math.floor(rng() * 10),
        max: 28,
        color: 'rgba(200, 180, 160, 0.5)',
        size: 3 + rng() * 4,
      });
    }
  }

  function updateParticles(list) {
    for (let i = list.length - 1; i >= 0; i--) {
      const p = list[i];
      p.x += p.vx;
      p.y += p.vy;
      p.vy += p.kind === 'spark' ? 0.25 : -0.02;
      p.life--;
      if (p.life <= 0 || p.y > GROUND_Y + 4) list.splice(i, 1);
    }
  }

  function drawParticles(ctx, list) {
    for (const p of list) {
      const a = Math.max(0, p.life / p.max);
      if (p.kind === 'spark') {
        ctx.strokeStyle = p.color;
        ctx.globalAlpha = a;
        ctx.lineWidth = p.size;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x - p.vx * 2.2, p.y - p.vy * 2.2);
        ctx.stroke();
        ctx.globalAlpha = 1;
      } else {
        ctx.fillStyle = p.color;
        ctx.globalAlpha = a * 0.6;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      }
    }
  }

  return { drawStage, drawFighter, drawBolt, spawnSparks, spawnDust, updateParticles, drawParticles };
})();

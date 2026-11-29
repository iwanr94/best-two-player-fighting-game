// Twin Sparks — the match: rounds, timer, hits, HUD and banners.
// One job only: the rules of a match. Fighters, drawing and input live elsewhere.
// States: title -> intro -> fight -> roundEnd -> intro ... -> matchEnd.
// A `shot` query param freezes a staged scene for screenshots (see stageShot).

class Match {
  constructor() {
    this.p1 = new Fighter(FIGHTERS.kala, 'p1', 440);
    this.p2 = new Fighter(FIGHTERS.tira, 'p2', 840);
    this.state = 'title';
    this.stateFrame = 0;
    this.round = 1;
    this.timer = ROUND_TIME * 60;
    this.bolts = [];
    this.particles = [];
    this.hitstop = 0;
    this.shake = 0;
    this.banner = '';
    this.bannerSub = '';
    this.demo = false;
    this.brain1 = new DemoBrain(777);
    this.brain2 = new DemoBrain(31337);
    this.rng = mulberry32(20261129);
    this.shot = null;
    this.time = 0;
    this.winner = null;
  }

  startMatch(demo) {
    this.demo = !!demo;
    this.p1.roundsWon = 0;
    this.p2.roundsWon = 0;
    this.round = 1;
    this.winner = null;
    this.startRound();
  }

  startRound() {
    this.p1.reset(440);
    this.p2.reset(840);
    this.bolts = [];
    this.particles = [];
    this.timer = ROUND_TIME * 60;
    this.hitstop = 0;
    this.shake = 0;
    this.state = 'intro';
    this.stateFrame = 0;
    this.banner = 'ROUND ' + this.round;
    this.bannerSub = this.p1.def.name + '  vs  ' + this.p2.def.name;
    SoundFX.round();
  }

  endRound(winner) {
    winner.roundsWon++;
    this.state = 'roundEnd';
    this.stateFrame = 0;
    this.banner = 'K.O.!';
    this.bannerSub = winner.def.name + ' TAKES ROUND ' + this.round;
    SoundFX.ko();
    this.shake = 14;
    const loser = winner === this.p1 ? this.p2 : this.p1;
    loser.state = 'ko';
    loser.stateFrame = 0;
    winner.poseWin();
  }

  endMatch(winner) {
    this.winner = winner;
    this.state = 'matchEnd';
    this.stateFrame = 0;
    this.banner = winner.def.name + ' WINS!';
    this.bannerSub = winner.def.title + ' — press ENTER to fight again';
  }

  // --- per-frame ---

  update(input) {
    this.time++;
    if (this.shot) return; // staged screenshots never advance
    if (this.hitstop > 0) {
      this.hitstop--;
      Stage.updateParticles(this.particles);
      return;
    }
    if (this.shake > 0) this.shake--;

    if (this.state === 'title') {
      this.p1.update(this.p2);
      this.p2.update(this.p1);
      Stage.updateParticles(this.particles);
      return;
    }

    if (this.state === 'intro') {
      this.stateFrame++;
      if (this.stateFrame === 50) {
        this.banner = 'FIGHT!';
        this.bannerSub = '';
      }
      if (this.stateFrame >= 75) {
        this.state = 'fight';
        this.stateFrame = 0;
        this.banner = '';
      }
      return;
    }

    if (this.state === 'roundEnd') {
      this.stateFrame++;
      this.p1.update(this.p2);
      this.p2.update(this.p1);
      Stage.updateParticles(this.particles);
      if (this.stateFrame >= 110) {
        if (this.p1.roundsWon >= ROUNDS_TO_WIN) this.endMatch(this.p1);
        else if (this.p2.roundsWon >= ROUNDS_TO_WIN) this.endMatch(this.p2);
        else {
          this.round++;
          this.startRound();
        }
      }
      return;
    }

    if (this.state === 'matchEnd') {
      this.stateFrame++;
      return;
    }

    // state === 'fight'
    this.stateFrame++;
    if (this.timer > 0) {
      this.timer--;
      if (this.timer === 0) {
        // Time over: the healthier fighter takes the round.
        const w = this.p1.health >= this.p2.health ? this.p1 : this.p2;
        this.endRound(w);
        return;
      }
    }

    this.applyControls(this.p1, input.p1, this.brain1, this.demo);
    this.applyControls(this.p2, input.p2, this.brain2, this.demo);

    this.p1.update(this.p2);
    this.p2.update(this.p1);
    this.keepApart();
    this.resolveAttacks();
    this.updateBolts();
    Stage.updateParticles(this.particles);
  }

  applyControls(f, keys, brain, demoMode) {
    if (f.state === 'ko') return;
    let c;
    if (demoMode) {
      const foe = f === this.p1 ? this.p2 : this.p1;
      c = brain.decide(f, foe);
    } else {
      c = {
        move: (keys.left ? -1 : 0) + (keys.right ? 1 : 0),
        jump: keys.jumpPressed,
        block: keys.block,
        jab: keys.jabPressed,
        kick: keys.kickPressed,
        bolt: keys.boltPressed,
      };
    }
    if (c.block) {
      f.tryBlock(true);
      return;
    }
    f.tryBlock(false);
    if (c.jump) f.tryJump();
    if (c.jab) f.tryAttack('jab');
    else if (c.kick) f.tryAttack('kick');
    else if (c.bolt) {
      if (f.tryAttack('bolt')) SoundFX.bolt();
    }
    // Movement is screen-relative: left is left, whichever way the fighter faces.
    if (c.move !== 0 && f.canAct()) {
      if (f.state !== 'walk') {
        f.state = 'walk';
        f.stateFrame = 0;
      }
      f.vx = c.move * f.def.walkSpeed;
    } else if (c.move === 0 && f.state === 'walk') {
      f.state = 'idle';
      f.stateFrame = 0;
      f.vx = 0;
    }
  }

  keepApart() {
    // Fighters cannot walk through each other.
    const a = this.p1.hurtbox;
    const b = this.p2.hurtbox;
    const overlap = a.x + a.w - b.x;
    if (this.p1.x < this.p2.x && overlap > 0 && this.p1.onGround && this.p2.onGround) {
      const push = overlap / 2;
      this.p1.x -= push;
      this.p2.x += push;
    } else if (this.p2.x < this.p1.x) {
      const rev = b.x + b.w - a.x;
      if (rev > 0 && this.p1.onGround && this.p2.onGround) {
        const push = rev / 2;
        this.p2.x -= push;
        this.p1.x += push;
      }
    }
  }

  resolveAttacks() {
    for (const [att, def] of [[this.p1, this.p2], [this.p2, this.p1]]) {
      if (att.boltReady()) {
        this.bolts.push({
          x: att.x + att.facing * 60,
          y: att.y - 96,
          vx: att.facing * MOVES.bolt.speed,
          owner: att,
          color: att.def.accent,
          damage: MOVES.bolt.damage,
        });
      }
      const box = att.attackBox();
      if (!box || !att.attack || att.attack.hasHit) continue;
      const hb = def.hurtbox;
      const hits = box.x < hb.x + hb.w && box.x + box.w > hb.x && box.y < hb.y + hb.h && box.y + box.h > hb.y;
      if (!hits) continue;
      att.attack.hasHit = true;
      const result = def.takeHit(att.attack.move, att.facing);
      const cx = def.x - att.facing * 30;
      const cy = def.y - 90;
      if (result === 'block') {
        Stage.spawnSparks(this.particles, cx, cy, '#aef3ff', 10, this.rng);
        SoundFX.block();
        this.hitstop = 2;
      } else {
        Stage.spawnSparks(this.particles, cx, cy, att.def.accent, 16, this.rng);
        if (att.attack.name === 'kick') SoundFX.kick();
        else SoundFX.jab();
        this.hitstop = HITSTOP[att.attack.name] || 3;
        this.shake = att.attack.name === 'kick' ? 7 : 3;
      }
      if (def.health <= 0) this.endRound(att);
    }
  }

  updateBolts() {
    for (let i = this.bolts.length - 1; i >= 0; i--) {
      const b = this.bolts[i];
      b.x += b.vx;
      if (Math.random() < 0.6) {
        this.particles.push({
          kind: 'dust', x: b.x, y: b.y, vx: 0, vy: 0,
          life: 10, max: 10, color: b.color, size: 3,
        });
      }
      const foe = b.owner === this.p1 ? this.p2 : this.p1;
      const hb = foe.hurtbox;
      if (b.x > hb.x - 10 && b.x < hb.x + hb.w + 10 && b.y > hb.y && b.y < hb.y + hb.h) {
        const result = foe.takeHit(MOVES.bolt, Math.sign(b.vx));
        Stage.spawnSparks(this.particles, b.x, b.y, result === 'block' ? '#aef3ff' : b.color, 12, this.rng);
        if (result === 'block') SoundFX.block();
        else SoundFX.jab();
        this.hitstop = HITSTOP.bolt;
        this.bolts.splice(i, 1);
        if (foe.health <= 0) this.endRound(b.owner);
        continue;
      }
      if (b.x < 30 || b.x > CANVAS_W - 30) this.bolts.splice(i, 1);
    }
  }

  // --- staged screenshots: frozen, deterministic scenes ---

  stageShot(name) {
    this.shot = name;
    const rng = mulberry32(99);
    if (name === 'title') {
      this.state = 'title';
      this.p1.reset(430);
      this.p2.reset(850);
      this.p1.state = 'idle';
      this.p2.state = 'idle';
      return;
    }
    if (name === 'fight') {
      this.state = 'fight';
      this.timer = 47 * 60;
      this.p1.reset(560);
      this.p2.reset(730);
      this.p1.health = 72;
      this.p2.health = 64;
      this.p1.state = 'attack';
      this.p1.attack = { name: 'jab', move: MOVES.jab, hasHit: true, fired: false };
      this.p1.stateFrame = MOVES.jab.startup + 1;
      this.p2.state = 'hit';
      this.p2.hitstunFrames = 12;
      this.p2.stateFrame = 4;
      this.p2.flash = 5;
      Stage.spawnSparks(this.particles, 700, 505, '#ffd23e', 16, rng);
      return;
    }
    if (name === 'special') {
      this.state = 'fight';
      this.timer = 38 * 60;
      this.p1.reset(480);
      this.p2.reset(820);
      this.p1.health = 88;
      this.p2.health = 91;
      this.p1.state = 'attack';
      this.p1.attack = { name: 'bolt', move: MOVES.bolt, hasHit: false, fired: true };
      this.p1.stateFrame = MOVES.bolt.startup + 2;
      this.bolts.push({ x: 640, y: 504, vx: 7, owner: this.p1, color: '#ffd23e', damage: 6 });
      this.p2.state = 'block';
      Stage.spawnSparks(this.particles, 780, 510, '#aef3ff', 10, rng);
      return;
    }
    if (name === 'ko') {
      this.state = 'roundEnd';
      this.stateFrame = 40;
      this.round = 2;
      this.timer = 23 * 60;
      this.p1.reset(560);
      this.p2.reset(760);
      this.p1.health = 41;
      this.p2.health = 0;
      this.p1.roundsWon = 1;
      this.p2.roundsWon = 1;
      this.p1.poseWin();
      this.p2.state = 'ko';
      this.banner = 'K.O.!';
      this.bannerSub = 'KALA TAKES ROUND 2';
      Stage.spawnSparks(this.particles, 760, 520, '#ffd23e', 18, rng);
      return;
    }
    this.shot = null;
  }

  // --- drawing ---

  draw(ctx) {
    ctx.save();
    if (this.shake > 0) {
      ctx.translate((Math.random() - 0.5) * this.shake, (Math.random() - 0.5) * this.shake);
    }
    Stage.drawStage(ctx, this.time);
    for (const b of this.bolts) Stage.drawBolt(ctx, b);
    // Draw the farther fighter first so the nearer overlaps correctly.
    const order = this.p1.y <= this.p2.y ? [this.p1, this.p2] : [this.p2, this.p1];
    for (const f of order) Stage.drawFighter(ctx, f, this.time);
    Stage.drawParticles(ctx, this.particles);
    ctx.restore();

    if (this.state === 'title') this.drawTitle(ctx);
    else this.drawHud(ctx);
    if (this.banner) this.drawBanner(ctx);
    if (this.state === 'matchEnd') this.drawMatchEnd(ctx);
  }

  drawHud(ctx) {
    const barW = 480;
    const barH = 26;
    const y = 28;
    // P1 bar (left), P2 bar (right). Damage drains from the middle.
    this.healthBar(ctx, 60, y, barW, barH, this.p1.health, this.p1.def.body, false);
    this.healthBar(ctx, CANVAS_W - 60 - barW, y, barW, barH, this.p2.health, this.p2.def.body, true);
    ctx.fillStyle = '#f5ead6';
    ctx.font = 'bold 22px Verdana, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(this.p1.def.name, 60, y + barH + 26);
    ctx.textAlign = 'right';
    ctx.fillText(this.p2.def.name, CANVAS_W - 60, y + barH + 26);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#241536';
    ctx.beginPath();
    ctx.arc(CANVAS_W / 2, y + barH / 2, 30, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffd23e';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = '#ffd23e';
    ctx.font = 'bold 26px Verdana, sans-serif';
    ctx.fillText(String(Math.ceil(this.timer / 60)), CANVAS_W / 2, y + barH / 2 + 9);

    // Round pips.
    for (let i = 0; i < ROUNDS_TO_WIN; i++) {
      ctx.fillStyle = i < this.p1.roundsWon ? '#ffd23e' : 'rgba(245, 234, 214, 0.35)';
      ctx.beginPath();
      ctx.arc(76 + i * 26, y + barH + 44, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = i < this.p2.roundsWon ? '#ffd23e' : 'rgba(245, 234, 214, 0.35)';
      ctx.beginPath();
      ctx.arc(CANVAS_W - 76 - i * 26, y + barH + 44, 8, 0, Math.PI * 2);
      ctx.fill();
    }

    // Controls hint, faint at the bottom.
    ctx.fillStyle = 'rgba(245, 234, 214, 0.55)';
    ctx.font = '15px Verdana, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('P1: A/D move · W jump · S block · F jab · G kick · H bolt      P2: ←/→ move · ↑ jump · ↓ block · , jab · . kick · / bolt', CANVAS_W / 2, CANVAS_H - 12);
  }

  healthBar(ctx, x, y, w, h, hp, color, flip) {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
    ctx.fillRect(x - 3, y - 3, w + 6, h + 6);
    ctx.fillStyle = '#3a1f2e';
    ctx.fillRect(x, y, w, h);
    const frac = Math.max(0, hp / 100);
    const fw = w * frac;
    const grad = ctx.createLinearGradient(x, y, x + w, y);
    grad.addColorStop(0, color);
    grad.addColorStop(1, '#ffd23e');
    ctx.fillStyle = grad;
    if (flip) ctx.fillRect(x + w - fw, y, fw, h);
    else ctx.fillRect(x, y, fw, h);
    ctx.fillStyle = hp <= 25 ? '#ff4040' : 'rgba(255,255,255,0.85)';
    if (hp <= 25) {
      ctx.font = 'bold 13px Verdana, sans-serif';
      ctx.textAlign = flip ? 'right' : 'left';
      ctx.fillText('LOW', flip ? x + w - 6 : x + 6, y + h - 7);
    }
  }

  drawBanner(ctx) {
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(20, 8, 26, 0.45)';
    ctx.fillRect(0, 250, CANVAS_W, 130);
    ctx.fillStyle = '#ffd23e';
    ctx.font = 'bold 84px Verdana, sans-serif';
    ctx.strokeStyle = '#241536';
    ctx.lineWidth = 10;
    ctx.strokeText(this.banner, CANVAS_W / 2, 330);
    ctx.fillText(this.banner, CANVAS_W / 2, 330);
    if (this.bannerSub) {
      ctx.fillStyle = '#f5ead6';
      ctx.font = 'bold 24px Verdana, sans-serif';
      ctx.fillText(this.bannerSub, CANVAS_W / 2, 368);
    }
  }

  drawTitle(ctx) {
    ctx.fillStyle = 'rgba(20, 8, 26, 0.55)';
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd23e';
    ctx.font = 'bold 92px Verdana, sans-serif';
    ctx.strokeStyle = '#241536';
    ctx.lineWidth = 12;
    ctx.strokeText('TWIN SPARKS', CANVAS_W / 2, 190);
    ctx.fillText('TWIN SPARKS', CANVAS_W / 2, 190);
    ctx.fillStyle = '#f5ead6';
    ctx.font = '28px Verdana, sans-serif';
    ctx.fillText('A duel of ember and tide — two fighters, one screen', CANVAS_W / 2, 235);

    // Fighter name plates.
    ctx.font = 'bold 30px Verdana, sans-serif';
    ctx.fillStyle = this.p1.def.light;
    ctx.fillText('KALA · Ember Knight', 360, 560);
    ctx.fillStyle = this.p2.def.light;
    ctx.fillText('TIRA · Tide Warden', 920, 560);
    ctx.fillStyle = '#f5ead6';
    ctx.font = '20px Verdana, sans-serif';
    ctx.fillText('P1: A/D move · W jump · S block · F jab · G kick · H bolt', 360, 592);
    ctx.fillText('P2: ←/→ move · ↑ jump · ↓ block · , jab · . kick · / bolt', 920, 592);

    ctx.fillStyle = '#ffd23e';
    ctx.font = 'bold 26px Verdana, sans-serif';
    ctx.fillText('CLICK OR PRESS ENTER — 2P FIGHT   ·   D — DEMO', CANVAS_W / 2, 660);
  }

  drawMatchEnd(ctx) {
    ctx.fillStyle = 'rgba(20, 8, 26, 0.6)';
    ctx.fillRect(0, 420, CANVAS_W, 90);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#f5ead6';
    ctx.font = '24px Verdana, sans-serif';
    ctx.fillText(this.p1.roundsWon + ' — ' + this.p2.roundsWon + '   ·   ENTER: rematch   ·   T: title', CANVAS_W / 2, 470);
  }
}

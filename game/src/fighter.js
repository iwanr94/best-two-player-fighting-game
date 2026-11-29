// Twin Sparks — one fighter: physics, states and attacks.
// One job only: how a fighter moves, hits and gets hit. No drawing here,
// no match rules here. States: idle, walk, jump, block, attack, hit, ko, win.

class Fighter {
  constructor(def, side, x) {
    this.def = def;
    this.side = side; // 'p1' or 'p2'
    this.x = x;
    this.y = GROUND_Y;
    this.vx = 0;
    this.vy = 0;
    this.facing = side === 'p1' ? 1 : -1;
    this.width = 64;
    this.height = 116;
    this.health = 100;
    this.roundsWon = 0;
    this.state = 'idle';
    this.stateFrame = 0;
    this.attack = null; // { move, name, hasHit }
    this.boltCooldown = 0;
    this.onGround = true;
    this.walkPhase = 0;
    this.flash = 0; // white flash frames after a hit
  }

  get centerX() {
    return this.x;
  }

  get hurtbox() {
    // The body box an attack can land on. Crouch/block is shorter.
    const h = this.state === 'block' ? 88 : this.height;
    return { x: this.x - 26, y: this.y - h, w: 52, h };
  }

  get feetY() {
    return this.y;
  }

  reset(x) {
    this.x = x;
    this.y = GROUND_Y;
    this.vx = 0;
    this.vy = 0;
    this.health = 100;
    this.state = 'idle';
    this.stateFrame = 0;
    this.attack = null;
    this.boltCooldown = 0;
    this.onGround = true;
    this.flash = 0;
    this.facing = this.side === 'p1' ? 1 : -1;
  }

  // --- actions, called by the match loop from input or AI ---

  tryMove(dir) {
    if (!this.canAct()) return;
    this.vx = dir * this.def.walkSpeed;
    if (this.state !== 'walk') {
      this.state = 'walk';
      this.stateFrame = 0;
    }
  }

  tryJump() {
    if (!this.canAct() || !this.onGround) return;
    this.vy = this.def.jumpVel;
    this.onGround = false;
    this.state = 'jump';
    this.stateFrame = 0;
  }

  tryBlock(on) {
    if (!this.canAct()) return;
    if (on && this.onGround) {
      this.state = 'block';
      this.stateFrame = 0;
      this.vx = 0;
    } else if (this.state === 'block') {
      this.state = 'idle';
      this.stateFrame = 0;
    }
  }

  tryAttack(name) {
    if (!this.canAct()) return false;
    if (name === 'bolt' && this.boltCooldown > 0) return false;
    const move = MOVES[name];
    this.attack = { name, move, hasHit: false, fired: false };
    this.state = 'attack';
    this.stateFrame = 0;
    this.vx = 0;
    if (name === 'bolt') this.boltCooldown = move.cooldown;
    return true;
  }

  canAct() {
    return this.state === 'idle' || this.state === 'walk' || this.state === 'block';
  }

  get busy() {
    return this.state === 'attack' || this.state === 'hit' || this.state === 'ko' || this.state === 'win';
  }

  // --- per-frame update ---

  update(opponent) {
    this.stateFrame++;
    if (this.flash > 0) this.flash--;
    if (this.boltCooldown > 0) this.boltCooldown--;

    // Face the opponent, always.
    this.facing = opponent.x >= this.x ? 1 : -1;

    if (this.state === 'attack' && this.attack) {
      const m = this.attack.move;
      const total = m.startup + m.active + m.recovery;
      if (this.stateFrame >= total) {
        this.attack = null;
        this.state = 'idle';
        this.stateFrame = 0;
      }
    } else if (this.state === 'hit') {
      if (this.stateFrame >= this.hitstunFrames) {
        this.state = 'idle';
        this.stateFrame = 0;
      }
    }

    // Gravity and ground.
    if (!this.onGround) {
      this.vy += GRAVITY;
      this.y += this.vy;
      if (this.y >= GROUND_Y) {
        this.y = GROUND_Y;
        this.vy = 0;
        this.onGround = true;
        if (this.state === 'jump') {
          this.state = 'idle';
          this.stateFrame = 0;
        }
      }
    }

    // Horizontal motion, clamped to the arena.
    this.x += this.vx;
    if (this.x < 70) this.x = 70;
    if (this.x > CANVAS_W - 70) this.x = CANVAS_W - 70;

    // Friction when no input holds the walk.
    if (this.state === 'idle' || this.state === 'block') this.vx = 0;
    if (this.state === 'walk') this.walkPhase += 0.35;
  }

  // The attack's hitting box this frame, or null when it is not live.
  attackBox() {
    if (this.state !== 'attack' || !this.attack) return null;
    const m = this.attack.move;
    const f = this.stateFrame;
    if (f < m.startup || f >= m.startup + m.active) return null;
    if (this.attack.name === 'bolt') return null; // the bolt is a projectile, not a fist
    const reach = m.reach;
    const front = this.x + this.facing * 20;
    const x0 = this.facing === 1 ? front : front - reach;
    const y0 = this.attack.name === 'kick' ? this.y - 62 : this.y - 96;
    const h = this.attack.name === 'kick' ? 30 : 26;
    return { x: x0, y: y0, w: reach, h };
  }

  // True when the bolt should leave the fist this frame.
  boltReady() {
    if (this.state !== 'attack' || !this.attack) return false;
    if (this.attack.name !== 'bolt' || this.attack.fired) return false;
    if (this.stateFrame === this.attack.move.startup) {
      this.attack.fired = true;
      return true;
    }
    return false;
  }

  // Take a hit. Returns 'hit' or 'block'. Caller spawns sparks and hitstop.
  takeHit(move, attackerFacing) {
    if (this.state === 'ko') return 'hit';
    if (this.state === 'block') {
      this.health = Math.max(0, this.health - 1); // chip damage
      this.x += attackerFacing * 1;
      this.hitstunFrames = 8;
      this.state = 'hit';
      this.stateFrame = 0;
      this.flash = 3;
      return 'block';
    }
    this.health = Math.max(0, this.health - move.damage);
    this.x += attackerFacing * move.knockback;
    this.hitstunFrames = move.hitstun;
    this.state = this.health <= 0 ? 'ko' : 'hit';
    this.stateFrame = 0;
    this.flash = 5;
    this.attack = null;
    return 'hit';
  }

  poseWin() {
    this.state = 'win';
    this.stateFrame = 0;
    this.attack = null;
  }
}

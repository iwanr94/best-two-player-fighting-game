// Twin Sparks — the demo brain: a simple AI that plays a fighter.
// One job only: decide what a fighter does when no human holds its keys.
// It walks into range, picks a move, sometimes blocks, sometimes jumps.
// Used for DEMO mode and for the staged screenshots. Nothing here reads input.

class DemoBrain {
  constructor(seed) {
    this.rand = mulberry32(seed || 12345);
    this.thinkAt = 0;
    this.plan = 'idle';
    this.frame = 0;
  }

  // Returns { move: -1|0|1, jump: bool, block: bool, jab: bool, kick: bool, bolt: bool }
  decide(me, foe) {
    this.frame++;
    const out = { move: 0, jump: false, block: false, jab: false, kick: false, bolt: false };
    if (me.busy || me.state === 'ko') return out;

    const dist = Math.abs(foe.x - me.x);
    const dir = foe.x > me.x ? 1 : -1;

    // Reconsider the plan every 12-20 frames, or when the foe starts an attack.
    if (this.frame >= this.thinkAt || (foe.state === 'attack' && foe.stateFrame < 6)) {
      this.thinkAt = this.frame + 12 + Math.floor(this.rand() * 10);
      const roll = this.rand();
      if (dist > 260) {
        this.plan = roll < 0.12 ? 'bolt' : 'approach';
      } else if (dist > 110) {
        this.plan = roll < 0.55 ? 'approach' : roll < 0.7 ? 'bolt' : 'wait';
      } else if (foe.state === 'attack' && this.rand() < 0.45) {
        this.plan = 'block';
      } else {
        this.plan = roll < 0.45 ? 'jab' : roll < 0.75 ? 'kick' : roll < 0.85 ? 'bolt' : 'jump';
      }
    }

    if (this.plan === 'approach') out.move = dir;
    else if (this.plan === 'block') out.block = true;
    else if (this.plan === 'jump') {
      out.jump = true;
      out.move = dir;
    } else if (this.plan === 'jab' && dist < 130) out.jab = true;
    else if (this.plan === 'kick' && dist < 160) out.kick = true;
    else if (this.plan === 'bolt' && me.boltCooldown <= 0) out.bolt = true;
    else if (dist > 110) out.move = dir;

    return out;
  }
}

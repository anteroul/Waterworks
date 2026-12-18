import { AudioSource, Script, vec3, type Vec3 } from 'messier';

/**
 * Fires cannonballs from its pool (its inactive children under Cannonballs) across the gallery every few seconds.
 * They're small and fast: continuous collision detection keeps them from skipping through the thin gong.
 */
export default class Cannon extends Script {
  /** Seconds between shots. */
  interval = 2.2;
  /** Muzzle speed, m/s. */
  speed = 30;
  /** Seconds a ball lasts. */
  life = 2.5;
  private _timer = 0.6;
  private _next = 0;
  private _shots = 0;
  private fired = new Map<number, number>();
  private muzzle: Vec3 = [0, 0, 0];

  start(): void {
    this.muzzle = vec3.add(this.transform.worldPosition, [-1.2, 0.25, 0]);
  }

  get shots(): number {
    return this._shots;
  }

  update(dt: number): void {
    const balls = this.scene.findByName('Cannonballs')?.children ?? [];
    balls.forEach((ball, i) => {
      if (!ball.activeSelf) return;
      const age = (this.fired.get(i) ?? 0) + dt;
      this.fired.set(i, age);
      if (age > this.life) ball.setActive(false);
    });
    this._timer -= dt;
    if (this._timer > 0 || balls.length === 0) return;
    this._timer = this.interval;
    const ball = balls[this._next % balls.length];
    this._next++;
    this._shots++;
    const body = ball.rigidBody;
    if (!body) return;
    ball.transform.position = vec3.clone(this.muzzle);
    ball.setActive(true);
    // A move made with a velocity: resetState() so the move doesn't stop it.
    body.resetState();
    body.velocity = [-this.speed, 1.5, 0];
    body.angularVelocity = [0, 0, 0];
    this.fired.set(balls.indexOf(ball), 0);
    this.object.getComponent(AudioSource)?.playOneShot();
  }
}

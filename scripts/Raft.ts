import { Joint, Script, vec3, type GameObject, type Vec3 } from 'messier';

/**
 * Moored at the bank (a spring joint) until the player steps aboard; then it lets go and the current takes it. Left
 * alone away from home, it's brought back and moored again, so the player can always get across.
 */
export default class Raft extends Script {
  /** Seconds away from home, unridden, before it comes back. */
  patience = 5;
  private home: Vec3 = [0, 0, 0];
  private hero: GameObject | null = null;
  private _idle = 0;
  private mooring: Joint | null = null;

  start(): void {
    this.home = vec3.clone(this.transform.position);
    this.hero = this.scene.findByName('Hero');
    this.mooring = this.object.getComponent(Joint);
  }

  update(dt: number): void {
    const p = this.transform.position;
    const h = this.hero?.transform.position;
    const ridden = !!h && Math.abs(h[0] - p[0]) < 1.8 && Math.abs(h[2] - p[2]) < 1.8 && h[1] > p[1] - 0.5;
    const away = vec3.distance(p, this.home) > 2;
    if (ridden && this.mooring) this.mooring.enabled = false;
    this._idle = ridden || !away ? 0 : this._idle + dt;
    if (this._idle > this.patience) {
      // Setting the position teleports the body and stops it; the mooring holds it where it is now.
      this.transform.position = vec3.clone(this.home);
      this.transform.setEulerDeg(0, 0, 0);
      if (this.mooring) this.mooring.enabled = true;
      this._idle = 0;
    }
  }
}

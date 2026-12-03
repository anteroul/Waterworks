import { AudioSource, Script, type Collision } from 'messier';

/** Rings when something hits it hard: counts its hits and flashes. */
export default class Gong extends Script {
  /** The impact speed that rings it, m/s. */
  threshold = 4;
  private _hits = 0;
  private _flash = 0;

  get hits(): number {
    return this._hits;
  }

  onCollisionEnter(c: Collision): void {
    if (Math.hypot(...c.relativeVelocity) < this.threshold) return;
    this._hits++;
    this._flash = 1;
    this.object.getComponent(AudioSource)?.playOneShot();
  }

  update(dt: number): void {
    this._flash = Math.max(0, this._flash - dt * 2);
    const m = this.object.material;
    if (m) m.emissiveStrength = 0.1 + this._flash * 2;
  }
}

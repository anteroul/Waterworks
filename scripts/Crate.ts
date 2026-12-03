import { AudioSource, Script, type Collision } from 'messier';

/** Thuds when it lands or gets shoved hard. */
export default class Crate extends Script {
  threshold = 2.5;

  onCollisionEnter(c: Collision): void {
    if (Math.hypot(...c.relativeVelocity) > this.threshold) this.object.getComponent(AudioSource)?.playOneShot();
  }
}

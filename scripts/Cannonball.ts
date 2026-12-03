import { Script, type Collision } from 'messier';

/** Knocks the player back when it hits them. */
export default class Cannonball extends Script {
  punch = 9;

  onCollisionEnter(c: Collision): void {
    for (const s of c.gameObject.behaviours) {
      if (s.typeName !== 'Player') continue;
      const v = this.object.rigidBody?.velocity ?? [0, 0, 0];
      const speed = Math.hypot(v[0], v[2]) || 1;
      (s as unknown as { knock(v: [number, number, number]): void }).knock([(v[0] / speed) * this.punch, 2.5, (v[2] / speed) * this.punch]);
    }
  }
}

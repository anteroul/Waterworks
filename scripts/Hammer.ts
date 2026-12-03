import { Joint, Script, type Collision, type GameObject } from 'messier';

/**
 * A hammer hanging from a hinge, swung to and fro by its motor. Whoever it hits (the player) gets knocked the way it
 * was swinging.
 */
export default class Hammer extends Script {
  /** Seconds per swing there and back. */
  period = 3;
  /** Top speed of the swing, degrees per second (it swings speed × period / 2π degrees each way). */
  speed = 90;
  /** Where in the swing it starts, 0…1. */
  phase = 0;
  /** How hard it knocks, m/s. */
  punch = 7;
  private joint: Joint | null = null;

  start(): void {
    this.joint = this.object.getComponent(Joint);
  }

  update(_dt: number, time: number): void {
    if (this.joint) this.joint.motorSpeed = this.speed * Math.cos((time / this.period + this.phase) * Math.PI * 2);
  }

  onCollisionEnter(c: Collision): void {
    knockPlayer(c.gameObject, [c.normal[0] * -this.punch, 3, c.normal[2] * -this.punch]);
  }
}

/** Knocks the player, if that's who it is. */
function knockPlayer(o: GameObject, velocity: [number, number, number]): void {
  for (const s of o.behaviours) if (s.typeName === 'Player') (s as unknown as { knock(v: [number, number, number]): void }).knock(velocity);
}

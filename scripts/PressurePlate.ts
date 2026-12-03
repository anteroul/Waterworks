import { Joint, Material, Script, type GameObject } from 'messier';

/**
 * A pressure plate (a trigger): while anything stands on it, the gate's hinge motors swing its doors open; when it's
 * clear they swing shut. A crate left on it keeps the gate open.
 */
export default class PressurePlate extends Script {
  /** How fast the doors swing, degrees per second. */
  swing = 90;
  /** The most torque the hinge motors use. */
  force = 3000;
  private on = new Set<GameObject>();
  private doors: Joint[] = [];
  private top: GameObject | null = null;
  private lit: Material | null = null;
  private _restY = 0;

  start(): void {
    for (const door of this.scene.findByName('Gate')?.children ?? []) {
      const joint = door.getComponent(Joint);
      if (joint) this.doors.push(joint);
    }
    this.top = this.object.find('Plate Top');
    this.lit = this.top?.material ?? null;
    this._restY = this.top?.transform.position[1] ?? 0;
    this.press();
  }

  get pressed(): boolean {
    return this.on.size > 0;
  }

  onTriggerEnter(other: GameObject): void {
    this.on.add(other);
    this.press();
  }

  onTriggerExit(other: GameObject): void {
    this.on.delete(other);
    this.press();
  }

  private press(): void {
    const down = this.on.size > 0;
    for (const door of this.doors) {
      door.motorSpeed = down ? this.swing : -this.swing;
      door.motorForce = this.force;
    }
    if (this.top) this.top.transform.position[1] = this._restY - (down ? 0.06 : 0);
    if (this.lit) this.lit.emissiveStrength = down ? 2 : 0.3;
  }
}

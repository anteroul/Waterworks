import { AudioSource, CharacterController, Joint, Script, Text2D, input, vec3, type GameObject, type Vec3 } from 'messier';

/**
 * The player: walks (WASD / arrows) and jumps (Space) with a character controller, rides whatever moving body it stands
 * on (the raft), collects cogs, and goes back to the last checkpoint after a fall or a soak. Three cogs raise the exit.
 */
export default class Player extends Script {
  /** Walking speed, m/s. */
  speed = 4.5;
  /** Jump speed, m/s. */
  jump = 5.2;
  gravity = 16;
  /** How fast a knock (a hammer, a cannonball) wears off, per second. */
  knockFade = 4;
  private _vy = 0;
  private _knock: Vec3 = [0, 0, 0];
  private _cogs = 0;
  private _total = 0;
  private _won = false;
  private _respawns = 0;
  private _elapsed = 0;
  private cc: CharacterController | null = null;
  private home: Vec3 = [0, 0, 0];
  private checkpoint: Vec3 = [0, 0, 0];
  private status: Text2D | null = null;
  private message: Text2D | null = null;
  private exit: Joint | null = null;
  private sounds = new Map<string, AudioSource>();

  start(): void {
    this.cc = this.object.getComponent(CharacterController);
    this.home = vec3.clone(this.transform.position);
    this.checkpoint = vec3.clone(this.home);
    this._total = this.scene.findByName('Cogs')?.children.length ?? 0;
    this.status = this.scene.findByName('Status')?.getComponent(Text2D) ?? null;
    this.message = this.scene.findByName('Message')?.getComponent(Text2D) ?? null;
    this.exit = this.scene.findByName('Exit Door')?.getComponent(Joint) ?? null;
    for (const s of this.scene.findByName('Sounds')?.children ?? []) {
      const source = s.getComponent(AudioSource);
      if (source) this.sounds.set(s.name, source);
    }
    this.restart();
  }

  get cogs(): number {
    return this._cogs;
  }

  get won(): boolean {
    return this._won;
  }

  get respawns(): number {
    return this._respawns;
  }

  restart(): void {
    this._cogs = 0;
    this._won = false;
    this._elapsed = 0;
    for (const cog of this.scene.findByName('Cogs')?.children ?? []) cog.setActive(true);
    if (this.exit) this.exit.motorForce = 0;
    this.checkpoint = vec3.clone(this.home);
    this.respawn();
    this.say('Find the three cogs to start the pump and open the exit.');
    this.showStatus();
  }

  /** A shove, from a hammer or a cannonball: horizontal speed that wears off, and a hop. */
  knock(velocity: Vec3): void {
    this._knock = [velocity[0], 0, velocity[2]];
    this._vy = Math.max(this._vy, velocity[1]);
    this.play('Knock');
  }

  update(dt: number): void {
    const cc = this.cc;
    if (!cc) return;
    if (input.pressed('KeyR')) this.restart();
    this._elapsed += dt;
    if (this._elapsed > 5 && this._cogs === 0 && !this._won) this.say('');
    for (const cog of this.scene.findByName('Cogs')?.children ?? []) cog.transform.setEulerDeg(0, this._elapsed * 90, 90);

    // The camera looks along −Z: W walks away from it.
    const x = input.axis('horizontal'), z = -input.axis('vertical');
    const len = Math.hypot(x, z);
    const walk: Vec3 = len > 0 ? [(x / len) * this.speed * dt, 0, (z / len) * this.speed * dt] : [0, 0, 0];
    if (len > 0) this.object.find('Body')?.transform.setEulerDeg(0, (Math.atan2(-x, -z) * 180) / Math.PI, 0);

    // Standing on something that moves (the raft): move with it.
    const carry = this.ride();
    const riding = carry[0] !== 0 || carry[2] !== 0;
    if (cc.isGrounded) {
      // A little down keeps it on the ground; on a raft only a little, or it presses the raft under.
      this._vy = input.pressed('Space') ? this.jump : riding ? -0.1 : -1;
      if (this._vy > 0) this.play('Jump');
    } else this._vy -= this.gravity * dt;

    const knock = vec3.scale(this._knock, dt);
    this._knock = vec3.scale(this._knock, Math.max(0, 1 - this.knockFade * dt));
    cc.move([walk[0] + carry[0] * dt + knock[0], this._vy * dt + carry[1] * dt, walk[2] + carry[2] * dt + knock[2]]);
    if (this.transform.position[1] < -12) this.respawn();
  }

  /** The velocity of the body under the player's feet, when it moves (found with a ray down). */
  private ride(): Vec3 {
    const feet = vec3.add(this.transform.position, [0, 0.2, 0]);
    const hit = this.scene.physics.raycast(feet, [0, -1, 0], { maxDistance: 0.45, ignore: this.object });
    const body = hit?.rigidBody;
    return body && body.type !== 'static' ? [body.velocity[0], Math.min(0, body.velocity[1]), body.velocity[2]] : [0, 0, 0];
  }

  onTriggerEnter(other: GameObject): void {
    const group = other.parent?.name;
    if (group === 'Cogs') this.collect(other);
    else if (group === 'Checkpoints') this.checkpoint = vec3.clone(other.transform.position);
    else if (group === 'Hazards') {
      this.play('Splash');
      this.say(other.name === 'Canal Floor' ? 'Splash! Back to the bank.' : 'Too far down. Try again.');
      this.respawn();
    } else if (other.name === 'Finish' && this._cogs === this._total && !this._won) this.win();
  }

  private collect(cog: GameObject): void {
    cog.setActive(false);
    this._cogs++;
    this.play('Cog');
    if (this._cogs === this._total) {
      this.say('The pump is running: the exit is open!');
      if (this.exit) this.exit.motorForce = 800;
      this.play('Pump');
    } else this.say(this._total - this._cogs + (this._total - this._cogs === 1 ? ' cog to go.' : ' cogs to go.'));
    this.showStatus();
  }

  private win(): void {
    this._won = true;
    const s = Math.floor(this._elapsed);
    this.say('The waterworks run again! ' + Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0') + '\nR: play again');
    this.play('Win');
  }

  private respawn(): void {
    this._respawns++;
    this._vy = 0;
    this._knock = [0, 0, 0];
    this.transform.position = vec3.clone(this.checkpoint);
  }

  private play(name: string): void {
    this.sounds.get(name)?.playOneShot();
  }

  private showStatus(): void {
    if (this.status) this.status.text = 'Cogs ' + this._cogs + ' / ' + this._total;
  }

  private say(text: string): void {
    if (this.message) this.message.text = text;
  }
}

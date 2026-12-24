// Keyboard input mapped to abstract actions. Physical key codes, so it works on any layout.
// What Lua reads of it are the actions of the Contract (`INPUT_ACTIONS`, T783): held, and pressed since the last time it was asked.

import { INPUT_ACTIONS, LUA_LIMITS, type InputAction } from './contract';

export type Action =
  | InputAction
  | 'interact' | 'inscribe' | 'drop' | 'rollback'
  | 'prev' | 'next' | 'movePrev' | 'moveNext'
  | 'help' | 'console' | 'escape' | 'profile'
  | 'inventory' | 'action' | 'feed' | 'walk' | 'cast' | 'jump'
  | 'hot1' | 'hot2' | 'hot3' | 'hot4' | 'hot5' | 'hot6';

const HOLD: Record<string, InputAction> = {
  KeyW: 'up', ArrowUp: 'up',
  KeyS: 'down', ArrowDown: 'down',
  KeyA: 'left', ArrowLeft: 'left',
  KeyD: 'right', ArrowRight: 'right',
  // The use of what is held, which is a press of the game too (`PRESS`), and its other use (T783).
  KeyF: 'use',
  KeyB: 'alt',
};

const PRESS: Record<string, Action> = {
  KeyE: 'interact', Space: 'jump',
  KeyQ: 'inscribe',
  KeyT: 'cast',
  KeyX: 'drop',
  KeyR: 'rollback',
  KeyZ: 'prev',
  KeyC: 'next',
  F1: 'help', KeyH: 'help',
  F2: 'console', Backquote: 'console', Backslash: 'console',
  Escape: 'escape',
  KeyI: 'inventory', Tab: 'inventory',
  KeyF: 'action',
  KeyP: 'profile',
  KeyG: 'feed',
  KeyV: 'walk',
  Digit1: 'hot1', Digit2: 'hot2', Digit3: 'hot3', Digit4: 'hot4', Digit5: 'hot5', Digit6: 'hot6',
};

/** Directions in clockwise order: screen directions and world directions share it (ADR-0047). */
const DIRS = ['up', 'right', 'down', 'left'] as const;
const isWay = (action: string): action is (typeof DIRS)[number] => (DIRS as readonly string[]).includes(action);

export class Input {
  private held = new Set<Action>();
  /** Quarter turns of the camera (0 = from the south, 1 = from the east, …): the keys are relative to the screen. */
  turn = 0;
  /** Continuous angle of the camera in radians (0 = south, PI/2 = east, PI = north, 3*PI/2 = west). */
  angle = 0;
  onTurn?: (turn: number) => void;
  private queue: Action[] = [];
  /** What was pressed since `takePresses`, in the world's terms (T783): a press shorter than a frame is there as any other. */
  private presses: InputAction[] = [];
  /** When false (an overlay has focus), game actions are ignored. */
  enabled = true;
  /** The inventory panel captures input but can be closed with its own key. */
  inventoryOpen = false;
  onAny?: () => void;

  attach(target: Window): void {
    target.addEventListener('keydown', (e) => {
      this.onAny?.();
      const always = e.code === 'F1' || e.code === 'F2' || e.code === 'Escape' || (this.inventoryOpen && (e.code === 'KeyI' || e.code === 'Tab'));
      if (!this.enabled && !always) return;
      if ((e.code === 'Comma' || e.code === 'Period') && !e.repeat) {
        this.rotate(e.code === 'Comma' ? 1 : -1);
        e.preventDefault();
        return;
      }
      const hold = HOLD[e.code];
      if (hold) {
        if (!e.repeat) this.press(hold);
        this.held.add(hold);
        e.preventDefault();
      }
      let press = PRESS[e.code];
      if (press === 'prev' && e.shiftKey) press = 'movePrev';
      if (press === 'next' && e.shiftKey) press = 'moveNext';
      if (press && !e.repeat) {
        this.queue.push(press);
        e.preventDefault();
      }
    });
    target.addEventListener('keyup', (e) => {
      const hold = HOLD[e.code];
      if (hold) this.held.delete(hold);
    });
    target.addEventListener('blur', () => this.held.clear());
  }

  /** Whether an action is held; screen directions are rotated by the continuous camera angle into world directions. */
  isHeld(action: string): boolean {
    if (!this.enabled) return false;
    return isWay(action) ? this.goes(this.held, action) : this.held.has(action as Action);
  }

  /** Whether the ways of the screen held (`keys`) are, in the world, a step toward `action`. */
  private goes(keys: ReadonlySet<Action>, action: string): boolean {
    const sx = (keys.has('right') ? 1 : 0) - (keys.has('left') ? 1 : 0);
    const sy = (keys.has('down') ? 1 : 0) - (keys.has('up') ? 1 : 0);
    if (sx === 0 && sy === 0) return false;

    // Continuous camera angle: screen vector (sx, sy) rotated into world coordinates (wx, wy)
    const wx = sx * Math.cos(this.angle) + sy * Math.sin(this.angle);
    const wy = -sx * Math.sin(this.angle) + sy * Math.cos(this.angle);
    const a = Math.atan2(wx, -wy);
    const theta = ((a % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
    const sector = Math.round(theta / (Math.PI / 4)) % 8;

    switch (sector) {
      case 0: return action === 'up';
      case 1: return action === 'up' || action === 'right';
      case 2: return action === 'right';
      case 3: return action === 'down' || action === 'right';
      case 4: return action === 'down';
      case 5: return action === 'down' || action === 'left';
      case 6: return action === 'left';
      case 7: return action === 'up' || action === 'left';
      default: return false;
    }
  }

  /** An action of the Contract was pressed (T783): a way of the screen is the ways of the world it goes, on its own, as the camera stands now. */
  private press(action: InputAction): void {
    const alone = isWay(action) ? new Set<Action>([action]) : undefined;
    for (const a of alone ? DIRS.filter((d) => this.goes(alone, d)) : [action]) if (this.presses.filter((p) => p === a).length < LUA_LIMITS.input.presses.value) this.presses.push(a);
  }

  /** What was pressed since the last time (T783), each as many times as it was, in the world's terms; asked once by whoever tells the world. */
  takePresses(): InputAction[] {
    const p = this.presses;
    if (p.length) this.presses = [];
    return p;
  }

  /** Turns the camera by quarter turns (positive: it goes round counterclockwise, seen from above). */
  rotate(by: number): void {
    this.setTurn(this.turn + by);
  }

  setTurn(turn: number): void {
    const t = (((Math.round(turn) % 4) + 4) % 4) || 0;
    const changed = t !== this.turn;
    this.turn = t;
    this.angle = t * (Math.PI / 2);
    if (changed) this.onTurn?.(t);
  }

  setAngle(angle: number): void {
    this.angle = angle;
    const t = (((Math.round(angle / (Math.PI / 2)) % 4) + 4) % 4) || 0;
    if (t !== this.turn) {
      this.turn = t;
      this.onTurn?.(t);
    }
  }

  /** Programmatic hold (tests, touch controls): going down it is a press, as a key's. */
  setHeld(action: Action, down: boolean): void {
    if (down && !this.held.has(action) && (INPUT_ACTIONS as readonly string[]).includes(action)) this.press(action as InputAction);
    if (down) this.held.add(action);
    else this.held.delete(action);
  }

  push(action: Action): void {
    this.queue.push(action);
  }

  drain(): Action[] {
    const q = this.queue;
    this.queue = [];
    return q;
  }

  releaseAll(): void {
    this.held.clear();
  }
}

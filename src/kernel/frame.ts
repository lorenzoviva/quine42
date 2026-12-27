// The frame of a thing turned about the vertical (its `yaw`: 0 its front toward +y, π/2 toward +x), in tiles from its middle: from the world into it and back. On its own,
// for what is read by the forms and by the vehicles that wear them.

/** World offset → the model's own frame (the inverse of turning it by yaw about the vertical). */
export function toLocal(dx: number, dz: number, yaw: number): [number, number] {
  const c = Math.cos(yaw), s = Math.sin(yaw);
  return [dx * c - dz * s, dx * s + dz * c];
}

/** A point of a form's own frame (tiles from its middle) in the world, its form turned by `yaw` (the inverse of `toLocal`). */
export function toWorld(lx: number, lz: number, yaw: number): [number, number] {
  const c = Math.cos(yaw), s = Math.sin(yaw);
  return [lx * c + lz * s, -lx * s + lz * c];
}

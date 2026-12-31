// Moving parts. A part may spin forever, or sway about where it was built: wings, necks and tails.
// sway: list of [axis, how far, how fast, phase, how much it bends when the ship turns]
export const movers = obj => { const l = []; obj.traverse(o => { if (o.userData.spin || o.userData.sway) l.push([o, o.rotation.x, o.rotation.y, o.rotation.z]); }); return l; };
export function move(list, t, dt, turn = 0, effort = 1) {
  for (const [o, x, y, z] of list) {
    const { spin, sway } = o.userData; if (spin) o.rotation[spin[0]] += spin[1] * dt; if (!sway) continue;
    o.rotation.set(x, y, z); for (const [axis, far, fast, phase = 0, bend = 0] of sway) o.rotation[axis] += far * effort * Math.sin(t * fast + phase) + bend * turn;
  }
}

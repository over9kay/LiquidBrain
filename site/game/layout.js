/* ------------------------------------------------------------------
   LAYOUT — where the things on the plain were moved to by hand.

   This file is written by the local map editor (editor/, see
   editor/README.md): don't edit it by hand unless you know the names.
   Every entry moves, turns or resizes one thing, measured from the
   place the scene's own code gives it:

   dx, dz      moved this far east / south (world units)
   rot         turned by this much (radians, around the upright axis)
   sx, sy, sz  made this many times wider / taller / deeper

   An empty list means: everything stands where the code puts it.
------------------------------------------------------------------- */
export const layout = {
  "cottage": { dx: -18.343, dz: 116.284, rot: -0.7854 },
  "dry-tree": { dx: -52.082, dz: -55.101 },
  "flora-cottage": { dx: -23.251 },
  "flora-start": { dx: -1.47, dz: -2.951 },
  "flower": { dx: 15.635, dz: -5.946 },
  "lantern": { dx: -31.004, dz: 33.557 },
  "rabbit": { dx: 36.97, dz: 42.387 },
  "rabbit-tree": { dx: -98.319, dz: 434.94 },
  "rock-door": { dx: 33.165 },
};

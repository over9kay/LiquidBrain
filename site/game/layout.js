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
  "cottage": { dx: 22.567, dz: 116.461, rot: -0.7854 },
  "dry-tree": { dx: 76.402, dz: 127.515 },
  "rabbit": { dz: 50.548 },
  "rabbit-tree": { dx: -98.319, dz: 434.94 },
};

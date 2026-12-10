/* ------------------------------------------------------------------
   LAYOUT — where the things on the plain were moved to by hand.

   This file is written by the local map editor (editor/, see
   editor/README.md): don't edit it by hand unless you know the names.
   Every entry moves, turns or resizes one thing, measured from the
   place the scene's own code gives it:

   dx, dz      moved this far east / south (world units)
   rot         turned by this much (radians, around the upright axis)
   sx, sy, sz  made this many times wider / taller / deeper
   of          only for a copy ("old:3~1"): the thing it copies; its
               numbers are measured from the place the code gives
               that thing

   An empty list means: everything stands where the code puts it.
------------------------------------------------------------------- */
export const layout = {
  "cottage": { dx: -18.343, dz: 116.284, rot: -0.7854 },
  "dry-tree": { dx: -3.458, dz: -41.68 },
  "fire-bowl": { dz: 191.348 },
  "flora-cottage": { dx: -23.251 },
  "flora-start": { dx: 0.14, dz: -2.951 },
  "flower": { dx: 15.635, dz: -5.946 },
  "island": { dz: 191.348 },
  "lantern": { dx: -24.422, dz: 33.557, rot: -1.5708 },
  "old-stone": { dx: 43.433 },
  "old:15": { dx: 11.451 },
  "old:15~1": { of: "old:15", dx: 196.038 },
  "rabbit": { dx: 34.522, dz: 42.387 },
  "rabbit-tree": { dx: 306.351, dz: 520.406 },
  "rock-door": { dx: 33.165 },
};

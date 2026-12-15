/* The sun lays a bell, a turning sail or a whole row of houses on the deck.
   Gather the solid faces once for each moving piece. The pen projects them
   from that piece's own frame, so the shadow goes down with it. */
import * as THREE from "three";

const WASH = 0.5;    // keep the notes and paths on the planks legible
const SIDE = 0.4;    // one light set of strokes across a wall's shaded side

export const makeDeckShade = (kit, deck) => {
  const fill = kit.flat("ochre-dk", { ...kit.SHADOW_FILL, opacity: WASH, clippingPlanes: [kit.nearClip] });
  const shade = kit.pen.hatch(fill, { ...kit.SHADOW_PEN, flat: true, home: deck.position });
  const wall = kit.pen.hatch(kit.flat("lav", { side: THREE.DoubleSide }), { tone: SIDE });
  // Give a list of direct children for things fixed to a floor or a wall.
  const cast = (parent, parts = [parent]) => {
    const points = [], triangles = [], v = new THREE.Vector3();
    const gather = (part, at) => {
      if (!part.visible || part.userData.pen || part.material === shade) return;
      if (part !== parent) {
        part.updateMatrix();
        at = new THREE.Matrix4().multiplyMatrices(at, part.matrix);
      }
      if (part.isMesh) {
        const { attributes, index } = part.geometry, start = points.length / 3;
        const p = attributes.position;
        for (let i = 0; i < p.count; i++) {
          v.fromBufferAttribute(p, i).applyMatrix4(at);
          points.push(v.x, v.y, v.z);
        }
        for (let i = 0; i < (index ? index.count : p.count); i++) triangles.push(start + (index ? index.getX(i) : i));
      }
      for (const child of part.children) gather(child, at);
    };
    const here = new THREE.Matrix4();
    for (const part of parts) gather(part, here);
    const shape = new THREE.BufferGeometry();
    shape.setAttribute("position", new THREE.Float32BufferAttribute(points, 3));
    shape.setIndex(triangles);
    shape.computeVertexNormals();
    const shadow = new THREE.Mesh(shape, shade);
    shadow.frustumCulled = false;    // the sun can fetch a shadow from outside the picture
    shadow.renderOrder = -0.79;      // the wanderer's darker shadow goes down first
    parent.add(shadow);
    return shadow;
  };
  return { cast, wall };
};

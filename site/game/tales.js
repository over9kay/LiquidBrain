/* Four travellers remember the same road. Keep the riddles, their clues
   and their answers together. No quest needs an exact hour or a timer. */
export const NAMES = { fox: "Little Eclipse", kite: "The Kite Thief", boat: "The Ferryman", spider: "The Seamstress" };
export const PEOPLE = Object.keys(NAMES);   // order of the four lights at home
export const BENDS = [0, 1, 2, 1];          // the moon on the return voyage
export const STITCHES = [0, 2, 1];         // the order of the eyes in the quarry
export const RIBBONS = 3;                  // consecutive pennants on the wind road
export const ALL = 15;                     // four gifts
export const hasGift = (t, id) => !!(t.gifts & (1 << PEOPLE.indexOf(id)));
const give = (t, id, lines) => {
  t.gifts |= 1 << PEOPLE.indexOf(id);
  return [...lines, t.gifts === ALL ? "Four roads home. Ring the bronze bell once more." :
    "Two stars have risen. One here and one in your garden. Walk between them."];
};

// Old journeys begin where they were left. The door always opens from
// outside, even for someone who has never heard the bell.
export const readTales = (old) => {
  const t = {};
  for (const id of [...PEOPLE, "chime", "pool", "tablets", "gate", "star", "chorus", "lamp", "outside"]) t[id] = old?.[id] === true;
  for (const [id, limit] of Object.entries({ gifts: ALL, wind: RIBBONS, bends: BENDS.length, seam: STITCHES.length })) {
    const n = old?.[id];
    t[id] = Number.isInteger(n) && n >= 0 && n <= limit ? n : 0;
  }
  for (const id of PEOPLE) if (hasGift(t, id)) t[id] = true;
  if (t.fox && t.chime) t.gate = true;
  if (t.gifts !== ALL) t.chorus = false;
  return t;
};

const fox = (t, world) => {
  const { night, watch } = world;
  if (hasGift(t, "fox")) return [night ? "Look at us. One of us asleep, the other keeping watch." : "My shadow tells me you’re a fine thief of time.",
    t.gifts === ALL ? "Can you hear the bell breathing?" : "When you lose your way, read the stone beneath the arch."];
  const lines = [];
  if (!t.fox) {
    t.fox = true;
    lines.push("You slept so long the trees came in.",
      "I put a star in a watch for safekeeping. Then a white rabbit ran off with the time.",
      "Beyond the door, follow the white rabbit. Look where the sun goes down.");
    if (!t.chime && !t.gate) lines.push("The door sleeps too. Wake the bronze bell on your right.");
  } else if (!t.gate && !t.chime) lines.push("The bronze bell on your right used to wake the whole valley.");
  else if (t.star && night) return give(t, "fox", ["My little star. It’s still ticking.",
    "I used to keep the hours here. Tonight I think I’ll let them go.",
    "Look for my star beside the hollow tree."]);
  else if (watch) lines.push(night ? "My shadow can see it ticking. Let the black pool see it too." :
    "There used to be a second sky in the pool. You could turn it over with one finger.");
  else lines.push("West of the lone door, two white ears. Farther west and south, a hollow tree.",
    "Bring me the time you find there. My shadow wakes only at night.");
  if (t.chime) t.gate = true;
  return lines;
};

const kite = (t, { loose, wind }) => {
  if (hasGift(t, "kite")) return ["I let go. It stayed.", "The sky has been stealing from me all along."];
  const lines = [];
  if (!t.kite) lines.push("I stole that eye from a storm. Now it’s trying to take me back.",
    "I tried to tie the wind down. I only caught its first letter.");
  t.kite = true;
  if (t.wind === RIBBONS) return give(t, "kite", [...lines, "Three knots in the sky. You’ve made a ladder.",
    "Now my brother can climb down when the storm passes."]);
  if (loose) lines.push("Here, even a stone can fly. Take the top sign from the little obelisk. Remember the other three.",
    "Follow my red knots back to the four empty slots. There the wind will need its whole name.");
  else if (!wind) lines.push("The four slots are on the first tall stone to the left of the avenue.",
    "Read the little obelisk from its crown to the sand. The sign you took goes first.");
  lines.push("Fly from the tall stone to me, through the three red knots in order. A tied knot turns gold.");
  return lines;
};

const boat = t => {
  if (hasGift(t, "boat")) return ["My daughter folded a boat for me. I’m still living in the crease.", "East, beyond the dry river, a house keeps its own light."];
  const lines = [];
  if (!t.boat) lines.push("I used to row my daughter to school. She made me this boat from a page of sums.",
    "The river left in the night. Only the four strokes of our crossing are left.");
  t.boat = true;
  if (t.bends === BENDS.length) return give(t, "boat", [...lines, "There. The sound of oars on the sand.",
    "She would be older now than I was then. I wonder if she still folds paper."]);
  lines.push("Touch the moons along the river as we saw them. We left in darkness.",
    "The moon grew by halves until it filled the boat. On the way home we gave half back.");
  return lines;
};

const spider = t => {
  if (hasGift(t, "spider")) return ["My children took the road this morning. They left a little silk on every thorn."];
  const lines = [];
  if (!t.spider) lines.push("They cut the road into blocks and stood them on end. My children still walk the old way.",
    "Stand still. One stitch in the tip of your shadow. There.");
  t.spider = true;
  if (t.seam === STITCHES.length) return give(t, "spider", [...lines, "A shadow makes a fine road. No one can quarry it.",
    "I’ve sewn one end into your garden. My children know the other."]);
  lines.push("Carry my thread north. Bind the three spindles by their eyes.",
    "First the eye that keeps watch alone. Then all three open. Last, the sleeping pair.");
  return lines;
};

export const speak = (id, t, world) => ({ fox, kite, boat, spider })[id](t, world);

// Keep any correct beginning after a mistake. There is never a need to
// reset the puzzle or leave the room to try again.
export const tie = (t, id) => {
  const river = id.startsWith("moon"), i = Number(id.slice(-1));
  const order = river ? BENDS : STITCHES, key = river ? "bends" : "seam";
  if (!(river ? t.boat : t.spider)) return [river ? "A paper boat lies upstream. Someone is beating time." : "A thread leads to the great needle."];
  if (t[key] === order.length) return [river ? "Four strokes. The old man is listening." : "The road leads back to the needle."];
  if (order[t[key]] !== i) return [river ? "The river holds its breath. Try a different moon." : "The thread slips free. The earlier stitches hold."];
  t[key]++;
  return t[key] !== order.length ? [] : [river ? "A fourth stroke. The boat tugs at its mooring." : "A footfall under the sand. The Seamstress draws the thread tight."];
};

export const readStone = ({ lamp, key, unlocked, watch, loose, wind }) => {
  const lines = ["Four stars for four travellers. Each leaves a road home."];
  if (!lamp) lines.push("Beyond the door a lantern stands in the middle of the avenue.");
  if (!key && !unlocked) lines.push("Touch the planet to bring night. Carry a lantern south past the lone door. A key sleeps left of the path.");
  else if (!unlocked) lines.push("The cottage is far to the east, beyond the boat of paper.");
  if (!watch) lines.push("Follow the rabbit west of the door to the hollow tree.");
  if (!wind) lines.push(loose ? "The red knots lead from the first stone on the left to the child who stole the wind." : "Four slots in the first stone on the left. Drag the signs there, as the small obelisk once wore them.");
  else lines.push("Far north, a blue flame burns by day. Take its light into the mountain. Beyond it, a needle sews the road.");
  return lines;
};

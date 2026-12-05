// Restaurant layouts. The world is 360 wide: street on top, then the counter, then the kitchen.
// The kitchen floor (room) is an empty rectangle with stations on its edges, so no pathfinding is needed.
import { stageDef } from './economy.js';

export const WW = 360;
export const STREET_Y = 96; // the pavement customers walk along

const spread = (n, x0, x1) => Array.from({ length: n }, (_, i) => (n === 1 ? (x0 + x1) / 2 : x0 + ((x1 - x0) * i) / (n - 1)));

// station: x, y = centre of the counter; wx, wy = where the cook stands; side = which way the cook faces
const bottom = (x, y) => ({ x, y, wx: x, wy: y - 32, side: 'down' });
const left = (y) => ({ x: 47, y, wx: 92, wy: y + 6, side: 'left' });
const right = (y) => ({ x: 313, y, wx: 268, wy: y + 6, side: 'right' });

const LAYOUTS = {
  cart: {
    counter: { x0: 100, x1: 260, y: 262 }, spots: spread(3, 130, 230),
    room: { x0: 92, y0: 298, x1: 268, y1: 452 },
    stations: [bottom(180, 470)],
  },
  garden: {
    counter: { x0: 64, x1: 296, y: 254 }, spots: spread(4, 90, 270),
    room: { x0: 44, y0: 290, x1: 316, y1: 462 },
    stations: [bottom(106, 482), bottom(254, 482)],
  },
  truck: {
    counter: { x0: 34, x1: 306, y: 258 }, spots: spread(5, 56, 284),
    room: { x0: 36, y0: 294, x1: 304, y1: 438 },
    stations: [bottom(78, 456), bottom(170, 456), bottom(262, 456)],
  },
  house: {
    counter: { x0: 26, x1: 334, y: 246 }, spots: spread(6, 46, 314),
    room: { x0: 34, y0: 282, x1: 326, y1: 520 },
    stations: [bottom(112, 540), bottom(248, 540), left(400), right(400)],
  },
  grand: {
    tables: [61, 140, 220, 299], counter: { x0: 24, x1: 336, y: 222 },
    spots: [44, 78, 123, 157, 203, 237, 282, 316],
    room: { x0: 34, y0: 260, x1: 326, y1: 550 },
    stations: [bottom(112, 570), bottom(248, 570), left(360), right(360), left(462), right(462)],
  },
};

export function layoutFor(stage) {
  const id = stageDef(stage).id;
  return { id, ...LAYOUTS[id] };
}

/** Where a customer stands or sits, and where a worker serves them. */
export function spotPoints(layout, i) {
  const x = layout.spots[i];
  return { cx: x, cy: layout.counter.y - 22, wx: x, wy: layout.counter.y + 40 };
}

/** Machines sit side by side so several people can cook at once. */
export function slotPoint(st, slot, capacity) {
  const off = (slot - (capacity - 1) / 2) * 24;
  return st.side === 'down' ? { x: st.wx + off, y: st.wy } : { x: st.wx, y: st.wy + off };
}

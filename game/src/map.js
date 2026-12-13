// map.js - the descent: a branching map of rooms from the front door to the
// Archivist's desk. Each floor offers one to three rooms and the edges between
// floors decide which room you may walk to next; the boss room ends the run.

/** the kinds of room a floor can hold, with the mark the map prints for each. */
export const ROOM_KINDS = {
  fight: { label: 'Den', mark: '\u25b2', blurb: 'Moths. Ordinary, hungry moths.' },
  elite: { label: 'Web', mark: '\u25c6', blurb: 'Something big in the web.' },
  camp: { label: 'Ember', mark: '\u2713', blurb: 'A warm hearth: mend a card or rest.' },
  boss: { label: 'Desk', mark: '\u2691', blurb: 'The Archivist, who ends every run.' },
};

/** how many floors the descent has (boss included). */
export const FLOORS = 8;

/** weighted room kinds for one floor. */
function kindFor(floor, rng) {
  if (floor === FLOORS - 1) return 'boss';
  if (floor === 0) return 'fight';
  if (floor === 2 || floor === 5) return rng.weighted(['fight', 'fight', 'elite', 'camp'], (k) => (k === 'elite' ? 0.7 : k === 'camp' ? 1.1 : 2));
  return rng.weighted(['fight', 'fight', 'fight', 'camp'], (k) => (k === 'camp' ? 0.55 : 2));
}

/**
 * Build the descent: floors of 1-3 rooms, each room linked by an edge to 1-2 rooms
 * of the floor below. Room 0 of the last floor is the boss. Every room is reachable
 * from the entrance, and from every room some boss-ward path continues.
 */
export function buildMap(rng) {
  const floors = [];
  for (let f = 0; f < FLOORS; f++) {
    const count = f === 0 || f === FLOORS - 1 ? 1 : rng.int(2, 3);
    const rooms = [];
    for (let i = 0; i < count; i++) {
      rooms.push({ id: `${f}-${i}`, floor: f, lane: i, kind: kindFor(f, rng), next: [], visited: false });
    }
    floors.push(rooms);
  }
  for (let f = 0; f < floors.length - 1; f++) {
    const here = floors[f];
    const below = floors[f + 1];
    for (const room of here) {
      const want = below.length === 1 ? 1 : rng.int(1, 2);
      const picks = rng.shuffle(below.map((_, i) => i)).slice(0, want);
      room.next = picks.sort((a, b) => a - b).map((i) => below[i].id);
    }
    // nothing below is stranded: a room no edge reaches gets one from its nearest neighbour.
    for (const child of below) {
      if (!here.some((room) => room.next.includes(child.id))) {
        const nearest = here.reduce((best, room) => (Math.abs(room.lane - child.lane) < Math.abs(best.lane - child.lane) ? room : best), here[0]);
        nearest.next.push(child.id);
      }
    }
  }
  return { floors, byId: new Map(floors.flat().map((room) => [room.id, room])), current: floors[0][0].id, entry: floors[0][0].id };
}

/** the rooms reachable from the room you stand in. */
export function reachableRooms(map) {
  const here = map.byId.get(map.current);
  return here ? here.next.map((id) => map.byId.get(id)).filter(Boolean) : [];
}

/** move to a room (the caller decides it is reachable). */
export function enterRoom(map, roomId) {
  const room = map.byId.get(roomId);
  if (!room) return null;
  map.current = room.id;
  room.visited = true;
  return room;
}

/** how far down the descent a room is, 0 at the entrance. */
export function depthOf(map, roomId) {
  return map.byId.get(roomId)?.floor ?? 0;
}

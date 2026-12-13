// run.js - the run itself: the lamplighter's health and deck carried from room to
// room, the map, which room you are in, and the record the map and combat screens
// both read. A run ends with the Archivist's fall or the lantern going out.

import { makeCard, STARTER_DECK } from './cards.js';
import { buildMap, enterRoom, reachableRooms } from './map.js';
import { makeRng } from './rng.js';

/** the lamplighter: 60 HP, a starting deck, and a light that has to last. */
export function newPlayer(rng = Math.random) {
  return {
    hp: 60,
    maxHp: 60,
    deck: STARTER_DECK.map((id) => makeCard(id)),
    floorReached: 0,
    fights: 0,
    kills: 0,
    cardsTaken: 0,
  };
}

/** start a run from a seed string: a fresh player, a fresh map. */
export function startRun(seed) {
  const rng = makeRng(seed);
  const player = newPlayer(rng);
  const map = buildMap(rng);
  return {
    seed,
    rng,
    player,
    map,
    roomId: map.entry,
    status: 'map',
    ended: false,
    won: false,
    turns: 0,
    startedAt: Date.now(),
  };
}

/** the rooms you may walk to from where you stand. */
export function nextRooms(run) {
  return reachableRooms(run.map);
}

/** walk into a room; returns it, or null when it is not reachable. */
export function walkTo(run, roomId) {
  if (!nextRooms(run).some((room) => room.id === roomId)) return null;
  const room = enterRoom(run.map, roomId);
  run.roomId = room.id;
  run.player.floorReached = Math.max(run.player.floorReached, room.floor);
  return room;
}

/** the room the run stands in. */
export function currentRoom(run) {
  return run.map.byId.get(run.roomId);
}

/** a win or a loss, recorded once. */
export function endRun(run, won) {
  run.ended = true;
  run.won = won;
  run.status = won ? 'victory' : 'defeat';
}

/** the run in one line, for the results slip. */
export function runSummary(run) {
  const p = run.player;
  return `${run.won ? 'You reached the desk and put out the Archivist.' : 'The lantern went out.'} Floor ${p.floorReached + 1} of 8, ${p.fights} fights, ${p.kills} moths, ${p.deck.length} cards.`;
}

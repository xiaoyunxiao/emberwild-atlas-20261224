// quests.js — the story thread that pulls the player across the whole map:
// village → shards → windmill → ruins guardian → lighthouse beacon.

export const QUESTS = [
  {
    id: 'elder', title: 'The Dark Beacon',
    text: 'Speak with Elder Mira in Ember Village',
    target: { x: 1180, y: 1470, label: 'Elder Mira' },
    reward: 'A map of the Emberwild',
  },
  {
    id: 'shards', title: 'Fallen Stars',
    text: 'Gather Star Shards for the beacon lens',
    target: null, // nearest uncollected shard
    need: 5, reward: 'Beacon lens restored',
  },
  {
    id: 'windmill', title: 'Sails at Rest',
    text: 'Climb Windmill Hill and turn the great crank (E ×3)',
    target: { x: 2120, y: 1090, label: 'Windmill crank' },
    reward: 'The mill grinds again — +60 coins',
  },
  {
    id: 'guardian', title: 'The Court Guardian',
    text: 'Defeat the Guardian in the Ruins of Vael',
    target: { x: 3220, y: 820, label: 'Ruin Guardian' },
    reward: 'The Ember Key',
  },
  {
    id: 'beacon', title: 'Light the Way Home',
    text: 'Ride or sail to the Beacon Lighthouse and light it (E)',
    target: { x: 760, y: 3290, label: 'Beacon Lighthouse' },
    reward: 'Dawn over the Emberwild',
  },
  {
    id: 'free', title: 'Wanderer of the Emberwild',
    text: 'Free roam: find all 12 Star Shards, every landmark, every secret',
    target: null, reward: '—',
  },
];

export const SHARD_SPOTS = [
  [620, 700], [2120, 880], [2480, 430], [1520, 2380], [4020, 2010],
  [3620, 1430], [3220, 660], [760, 3120], [2050, 3060], [1180, 1180],
  [2900, 3260], [4300, 2700],
];

export const NPC_LINES = {
  mira: [
    'Elder Mira: "The beacon went dark in the storm, child. Ships feel for our shore blind."',
    'Elder Mira: "Star Shards fell across the Emberwild. Five will mend the lens. Follow the golden route."',
    'Elder Mira: "Take my horse from the stable — press F beside her. And mind the wolves in Pinewatch."',
  ],
  fisher: [
    'Old Fen: "Boat\'s yours, wanderer. F to cast off. The island shrine in Mirror Lake glitters, they say."',
    'Old Fen: "Sail south past the harbor and you\'ll see the lighthouse. Dark as a shut eye, it is."',
  ],
  miller: [
    'Miller Bram: "Sails stopped, flour stopped, tempers started. Give that crank three good turns, eh?"',
  ],
  trader: [
    'Trader Saff: "Sunscar dates! Oasis water! You look like someone who crossed a desert for a reason."',
  ],
};

export function questTarget(state) {
  const q = QUESTS[state.quest];
  if (!q) return null;
  if (q.id === 'shards') {
    let best = null, bd = 1e9;
    for (const s of state.shards) {
      if (s.taken) continue;
      const d = Math.hypot(s.x - state.player.x, s.y - state.player.y);
      if (d < bd) { bd = d; best = s; }
    }
    return best ? { x: best.x, y: best.y, label: 'Star Shard' } : null;
  }
  return q.target;
}

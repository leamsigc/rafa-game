export interface SideQuestDef {
  /** Stable id used for progress tracking. */
  id: string;
  title: string;
  hint: string;
  /** Spot id in the 3D world that completes this job when used. */
  target: string;
  /** Coins awarded the moment the job is completed. */
  reward: number;
}

/**
 * Fifteen dock jobs, posted on the board by the harbour. They are available
 * on both islands (the world swaps the scenery, not the job list).
 */
export const SIDE_QUESTS: SideQuestDef[] = [
  { id: "sq_oak", title: "The Old Oak", hint: "Find the giant oak tree in the west wood.", target: "lm_oak", reward: 15 },
  { id: "sq_stones", title: "Stone Circle", hint: "Visit the standing stones on the east ridge.", target: "lm_stones", reward: 15 },
  { id: "sq_fishdock", title: "Fishing Dock", hint: "Walk out onto the fishing dock.", target: "dock_fish", reward: 15 },
  { id: "sq_ridge", title: "Rocky Ridge", hint: "Climb the high rocks to the north-east.", target: "lm_ridge", reward: 15 },
  { id: "sq_bell", title: "Harbour Bell", hint: "Ring the bell down by the harbour.", target: "lm_bell", reward: 15 },
  { id: "sq_waterfall", title: "The Waterfall", hint: "Find the waterfall in the south-west.", target: "lm_waterfall", reward: 20 },
  { id: "sq_shrooms", title: "Mushroom Grove", hint: "Visit the glowing mushroom grove.", target: "lm_shrooms", reward: 15 },
  { id: "sq_lighthouse", title: "Lighthouse Point", hint: "Reach the lighthouse on the south-east point.", target: "lm_lighthouse", reward: 20 },
  { id: "sq_north", title: "North Marker", hint: "Touch the rune stone at the far north.", target: "lm_north", reward: 15 },
  { id: "sq_chest1", title: "Hidden Chest", hint: "Open the buried chest near the south meadow.", target: "lm_chest1", reward: 25 },
  { id: "sq_chest2", title: "Farmer's Chest", hint: "Open the chest behind the farm.", target: "lm_chest2", reward: 25 },
  { id: "sq_stonedock", title: "Old Stone Pier", hint: "Visit the old stone pier on the east shore.", target: "dock_stone", reward: 15 },
  { id: "sq_farmer", title: "Meet the Farmer", hint: "Talk to the farmer at the farm.", target: "npc_farmer", reward: 10 },
  { id: "sq_parkpup", title: "Meet a Park Pup", hint: "Chat with one of the wandering park pups.", target: "npc_town1", reward: 10 },
  { id: "sq_sunrise", title: "Sunrise Dock", hint: "Stand at the sunrise dock on the west shore.", target: "dock_sunrise", reward: 15 },
];

export const SIDE_QUEST_TOTAL = SIDE_QUESTS.length;

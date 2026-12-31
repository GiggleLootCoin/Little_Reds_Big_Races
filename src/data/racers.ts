import type { RaceThemeId, RacerArchetypeId, RacerCategoryId } from '../types/race';

export type RacerGait =
  | 'quadruped'
  | 'biped'
  | 'hop'
  | 'waddle'
  | 'roll'
  | 'skate'
  | 'hover'
  | 'swim'
  | 'slither'
  | 'rootwalk';

export type RacerTrailEffect =
  | 'dust'
  | 'sparks'
  | 'splash'
  | 'bubbles'
  | 'smoke'
  | 'rainbow'
  | 'leaves'
  | 'steam'
  | 'none';

export interface RacerArchetypeDef {
  id: RacerArchetypeId;
  name: string;
  shortName: string;
  category: RacerCategoryId;
  categoryLabel: string;
  trait: string;
  gait: RacerGait;
  trail: RacerTrailEffect;
  accentHex: string;
  secondaryHex: string;
  footprintScale?: number;
}

export const RACER_CATEGORY_META: Array<{ id: RacerCategoryId; label: string }> = [
  { id: 'animals', label: 'Animal Racing' },
  { id: 'fantasy', label: 'Fantasy & Imaginative' },
  { id: 'vehicles', label: 'Vehicle Racing' },
  { id: 'appliances', label: 'Appliance & Household' },
  { id: 'water', label: 'Pirate & Water' },
];

export const RACER_ARCHETYPES: RacerArchetypeDef[] = [
  // ========== ANIMAL RACING (25) ==========
  { id: 'camel', name: 'Dune Camel', shortName: 'Camel', category: 'animals', categoryLabel: 'Animal Racing', trait: 'Oasis Stride', gait: 'quadruped', trail: 'dust', accentHex: '#d99138', secondaryHex: '#c82834', footprintScale: 1.9 },
  { id: 'frog', name: 'Turbo Tree Frog', shortName: 'Frog', category: 'animals', categoryLabel: 'Animal Racing', trait: 'Lily Spring Hop', gait: 'hop', trail: 'splash', accentHex: '#4cd926', secondaryHex: '#ff9500', footprintScale: 1.35 },
  { id: 'dog_spaniel', name: 'Golden Spaniel', shortName: 'Spaniel', category: 'animals', categoryLabel: 'Animal Racing', trait: 'Floppy Ear Sprint', gait: 'quadruped', trail: 'dust', accentHex: '#e09a3e', secondaryHex: '#1d75d8', footprintScale: 1.6 },
  { id: 'dog_husky', name: 'Arctic Husky', shortName: 'Husky', category: 'animals', categoryLabel: 'Animal Racing', trait: 'Pack Burst', gait: 'quadruped', trail: 'dust', accentHex: '#63768f', secondaryHex: '#00c4ff', footprintScale: 1.6 },
  { id: 'dog_pug', name: 'Zoomie Pug', shortName: 'Pug', category: 'animals', categoryLabel: 'Animal Racing', trait: 'Snort Turbo', gait: 'quadruped', trail: 'dust', accentHex: '#d8b48a', secondaryHex: '#e6244b', footprintScale: 1.45 },
  { id: 'cat', name: 'Tabby Dasher Cat', shortName: 'Cat', category: 'animals', categoryLabel: 'Animal Racing', trait: 'Pounce Reflex', gait: 'quadruped', trail: 'sparks', accentHex: '#f48024', secondaryHex: '#ffe14d', footprintScale: 1.5 },
  { id: 'horse', name: 'Derby Thoroughbred', shortName: 'Horse', category: 'animals', categoryLabel: 'Animal Racing', trait: 'Full Gallop', gait: 'quadruped', trail: 'dust', accentHex: '#8d4820', secondaryHex: '#f5c23c', footprintScale: 1.95 },
  { id: 'cow', name: 'Spotted Dairy Cow', shortName: 'Cow', category: 'animals', categoryLabel: 'Animal Racing', trait: 'Cowbell Charge', gait: 'quadruped', trail: 'dust', accentHex: '#f5f2eb', secondaryHex: '#1f242d', footprintScale: 1.85 },
  { id: 'fox', name: 'Swift Red Fox', shortName: 'Fox', category: 'animals', categoryLabel: 'Animal Racing', trait: 'Tail Whip', gait: 'quadruped', trail: 'leaves', accentHex: '#e5531a', secondaryHex: '#fff6eb', footprintScale: 1.55 },
  { id: 'tiger', name: 'Bengal Stripes Tiger', shortName: 'Tiger', category: 'animals', categoryLabel: 'Animal Racing', trait: 'Jungle Prowl', gait: 'quadruped', trail: 'sparks', accentHex: '#ff7314', secondaryHex: '#17171b', footprintScale: 1.85 },
  { id: 'gorilla', name: 'Silverback Gorilla', shortName: 'Gorilla', category: 'animals', categoryLabel: 'Animal Racing', trait: 'Chest-Beat Boost', gait: 'biped', trail: 'dust', accentHex: '#333944', secondaryHex: '#ffd140', footprintScale: 1.8 },
  { id: 'turtle', name: 'Roller-Skating Turtle', shortName: 'Skate Turtle', category: 'animals', categoryLabel: 'Animal Racing', trait: 'Quad-Skate Drift', gait: 'skate', trail: 'sparks', accentHex: '#2ca84a', secondaryHex: '#ff2442', footprintScale: 1.55 },
  { id: 'unicorn', name: 'Starburst Unicorn', shortName: 'Unicorn', category: 'animals', categoryLabel: 'Animal Racing', trait: 'Prism Trail', gait: 'quadruped', trail: 'rainbow', accentHex: '#fff8ff', secondaryHex: '#a83bff', footprintScale: 1.9 },
  { id: 'snail', name: 'Nitro Shell Snail', shortName: 'Snail', category: 'animals', categoryLabel: 'Animal Racing', trait: 'Glossy Glide', gait: 'slither', trail: 'bubbles', accentHex: '#ff6622', secondaryHex: '#22c7b8', footprintScale: 1.5 },
  { id: 'pig', name: 'Turbo Barnyard Pig', shortName: 'Pig', category: 'animals', categoryLabel: 'Animal Racing', trait: 'Curly-Tail Dash', gait: 'quadruped', trail: 'dust', accentHex: '#ff96ad', secondaryHex: '#1d9bf0', footprintScale: 1.55 },
  { id: 'chicken', name: 'Flapping Rooster', shortName: 'Chicken', category: 'animals', categoryLabel: 'Animal Racing', trait: 'Feather Flutter', gait: 'waddle', trail: 'leaves', accentHex: '#fff5e0', secondaryHex: '#e61c34', footprintScale: 1.35 },
  { id: 'duck', name: 'Regatta Mallard Duck', shortName: 'Duck', category: 'animals', categoryLabel: 'Animal Racing', trait: 'Splash Wake', gait: 'swim', trail: 'splash', accentHex: '#1c7c54', secondaryHex: '#ffaa00', footprintScale: 1.45 },
  { id: 'kangaroo', name: 'Outback Kangaroo', shortName: 'Kangaroo', category: 'animals', categoryLabel: 'Animal Racing', trait: 'Mega Bound', gait: 'hop', trail: 'dust', accentHex: '#c8712f', secondaryHex: '#e02438', footprintScale: 1.7 },
  { id: 'penguin', name: 'Glacier Diver Penguin', shortName: 'Penguin', category: 'animals', categoryLabel: 'Animal Racing', trait: 'Belly Hydro-Slide', gait: 'waddle', trail: 'splash', accentHex: '#1c2436', secondaryHex: '#00b4ff', footprintScale: 1.4 },
  { id: 'rabbit', name: 'Rocket Jackrabbit', shortName: 'Rabbit', category: 'animals', categoryLabel: 'Animal Racing', trait: 'Double Hop', gait: 'hop', trail: 'dust', accentHex: '#d8b798', secondaryHex: '#ff3b7f', footprintScale: 1.4 },
  { id: 'elephant', name: 'Trumpet Elephant', shortName: 'Elephant', category: 'animals', categoryLabel: 'Animal Racing', trait: 'Trunk Spray', gait: 'quadruped', trail: 'dust', accentHex: '#7d8a99', secondaryHex: '#f5b826', footprintScale: 2.0 },
  { id: 'giraffe', name: 'Skyline Giraffe', shortName: 'Giraffe', category: 'animals', categoryLabel: 'Animal Racing', trait: 'Long-Leg Stride', gait: 'quadruped', trail: 'dust', accentHex: '#f2b749', secondaryHex: '#8a4c18', footprintScale: 1.8 },
  { id: 'dinosaur', name: 'Chomper Dinosaur', shortName: 'Dinosaur', category: 'animals', categoryLabel: 'Animal Racing', trait: 'Dino Roar Surge', gait: 'biped', trail: 'sparks', accentHex: '#1fb57a', secondaryHex: '#ff5238', footprintScale: 1.85 },
  { id: 'donkey', name: 'Canyon Burro Donkey', shortName: 'Donkey', category: 'animals', categoryLabel: 'Animal Racing', trait: 'Sure-Footed Trot', gait: 'quadruped', trail: 'dust', accentHex: '#7e716a', secondaryHex: '#ff6f00', footprintScale: 1.85 },
  { id: 'polarbear', name: 'Arctic Polar Bear', shortName: 'Polar Bear', category: 'animals', categoryLabel: 'Animal Racing', trait: 'Glacier Lunge', gait: 'quadruped', trail: 'splash', accentHex: '#eef6fc', secondaryHex: '#00a8ff', footprintScale: 1.9 },

  // ========== FANTASY & IMAGINATIVE RACING (10) ==========
  { id: 'dragon', name: 'Crimson Flame Dragon', shortName: 'Dragon', category: 'fantasy', categoryLabel: 'Fantasy & Imaginative', trait: 'Wing-Flare Boost', gait: 'hover', trail: 'sparks', accentHex: '#d92138', secondaryHex: '#ffb703', footprintScale: 1.9 },
  { id: 'ufo_human', name: 'Human-Piloted UFO', shortName: 'Human UFO', category: 'fantasy', categoryLabel: 'Fantasy & Imaginative', trait: 'Anti-Grav Warp', gait: 'hover', trail: 'rainbow', accentHex: '#88a8d0', secondaryHex: '#00e5ff', footprintScale: 1.9 },
  { id: 'hot_air_balloon', name: 'Skyhopper Balloon', shortName: 'Hot Air Balloon', category: 'fantasy', categoryLabel: 'Fantasy & Imaginative', trait: 'Burner Lift', gait: 'hover', trail: 'steam', accentHex: '#ff3b30', secondaryHex: '#ffcc00', footprintScale: 1.75 },
  { id: 'airship', name: 'Brass Sky Airship', shortName: 'Airship', category: 'fantasy', categoryLabel: 'Fantasy & Imaginative', trait: 'Twin Prop Surge', gait: 'hover', trail: 'steam', accentHex: '#f5b82e', secondaryHex: '#2556b8', footprintScale: 2.0 },
  { id: 'root_tree', name: 'Running Root Tree', shortName: 'Root Tree', category: 'fantasy', categoryLabel: 'Fantasy & Imaginative', trait: 'Scuttling Roots', gait: 'rootwalk', trail: 'leaves', accentHex: '#3c9942', secondaryHex: '#734b28', footprintScale: 1.75 },
  { id: 'smoking_tree', name: 'Puffing Chimney Tree', shortName: 'Smoking Tree', category: 'fantasy', categoryLabel: 'Fantasy & Imaginative', trait: 'Cloud Ring Puffs', gait: 'rootwalk', trail: 'smoke', accentHex: '#634328', secondaryHex: '#eef4ff', footprintScale: 1.75 },
  { id: 'mushroom', name: 'Spotted Toadstool', shortName: 'Mushroom', category: 'fantasy', categoryLabel: 'Fantasy & Imaginative', trait: 'Spore Bounce', gait: 'hop', trail: 'bubbles', accentHex: '#e62235', secondaryHex: '#fff9eb', footprintScale: 1.55 },
  { id: 'gnome', name: 'Backyard Garden Gnome', shortName: 'Garden Gnome', category: 'fantasy', categoryLabel: 'Fantasy & Imaginative', trait: 'Trowel Sprint', gait: 'biped', trail: 'leaves', accentHex: '#d92828', secondaryHex: '#2572d6', footprintScale: 1.4 },
  { id: 'robot', name: 'Turbo Retro Bot', shortName: 'Robot', category: 'fantasy', categoryLabel: 'Fantasy & Imaginative', trait: 'Overdrive Core', gait: 'biped', trail: 'sparks', accentHex: '#38bdf8', secondaryHex: '#fbbf24', footprintScale: 1.55 },
  { id: 'monster', name: 'Goofy Fuzzy Monster', shortName: 'Funny Monster', category: 'fantasy', categoryLabel: 'Fantasy & Imaginative', trait: 'Wobble Charge', gait: 'biped', trail: 'bubbles', accentHex: '#8b2cf5', secondaryHex: '#3bff9a', footprintScale: 1.7 },

  // ========== VEHICLE RACING (13) ==========
  { id: 'monster_truck', name: 'Mega Monster Truck', shortName: 'Monster Truck', category: 'vehicles', categoryLabel: 'Vehicle Racing', trait: 'Big-Tire Crush', gait: 'roll', trail: 'dust', accentHex: '#ff4500', secondaryHex: '#ffd000', footprintScale: 2.1 },
  { id: 'classic_car', name: '1950s Chrome Cruiser', shortName: 'Classic Car', category: 'vehicles', categoryLabel: 'Vehicle Racing', trait: 'Tailfin Glide', gait: 'roll', trail: 'smoke', accentHex: '#00b4d8', secondaryHex: '#fff8ee', footprintScale: 1.95 },
  { id: 'sports_car', name: 'Apex GT Sports Car', shortName: 'Sports Car', category: 'vehicles', categoryLabel: 'Vehicle Racing', trait: 'Nitro Downforce', gait: 'roll', trail: 'sparks', accentHex: '#ff1726', secondaryHex: '#ffd000', footprintScale: 1.95 },
  { id: 'vintage_racer', name: 'Torpedo Vintage Racer', shortName: 'Vintage Racer', category: 'vehicles', categoryLabel: 'Vehicle Racing', trait: 'Brass Exhaust Roar', gait: 'roll', trail: 'smoke', accentHex: '#1d6ce0', secondaryHex: '#f5c242', footprintScale: 1.95 },
  { id: 'delivery_van', name: 'Express Parcel Van', shortName: 'Parcel Van', category: 'vehicles', categoryLabel: 'Vehicle Racing', trait: 'Same-Day Turbo', gait: 'roll', trail: 'dust', accentHex: '#253854', secondaryHex: '#ff9900', footprintScale: 1.95 },
  { id: 'food_car', name: 'Hot-Meal Courier Car', shortName: 'Food Courier', category: 'vehicles', categoryLabel: 'Vehicle Racing', trait: 'Hot-Bag Express', gait: 'roll', trail: 'sparks', accentHex: '#06c167', secondaryHex: '#14171c', footprintScale: 1.85 },
  { id: 'ice_cream_van', name: 'Swirl Cone Van', shortName: 'Ice Cream Van', category: 'vehicles', categoryLabel: 'Vehicle Racing', trait: 'Soft-Serve Chill', gait: 'roll', trail: 'bubbles', accentHex: '#ff70a6', secondaryHex: '#70d6ff', footprintScale: 1.95 },
  { id: 'go_kart', name: 'Pro Apex Go-Kart', shortName: 'Go-Kart', category: 'vehicles', categoryLabel: 'Vehicle Racing', trait: 'Hairpin Drift', gait: 'roll', trail: 'sparks', accentHex: '#ff2438', secondaryHex: '#ffe100', footprintScale: 1.75 },
  { id: 'tractor', name: 'Heavy Farm Tractor', shortName: 'Tractor', category: 'vehicles', categoryLabel: 'Vehicle Racing', trait: 'Mud Lug Torque', gait: 'roll', trail: 'smoke', accentHex: '#1f9d3a', secondaryHex: '#ffd400', footprintScale: 1.95 },
  { id: 'bicycle', name: 'Sprint Road Bicycle', shortName: 'Bicycle', category: 'vehicles', categoryLabel: 'Vehicle Racing', trait: 'Cadence Sprint', gait: 'roll', trail: 'dust', accentHex: '#0096ff', secondaryHex: '#ffbe0b', footprintScale: 1.6 },
  { id: 'skateboard', name: 'Street Pro Skateboard', shortName: 'Skateboard', category: 'vehicles', categoryLabel: 'Vehicle Racing', trait: 'Kickflip Boost', gait: 'skate', trail: 'sparks', accentHex: '#ff2e63', secondaryHex: '#08d9d6', footprintScale: 1.5 },
  { id: 'shopping_cart', name: 'Turbo Shopping Cart', shortName: 'Shopping Cart', category: 'vehicles', categoryLabel: 'Vehicle Racing', trait: 'Aisle Drift', gait: 'roll', trail: 'sparks', accentHex: '#d8e2ec', secondaryHex: '#ff2644', footprintScale: 1.6 },
  { id: 'lawn_mower', name: 'Turbo Lawn Mower', shortName: 'Lawn Mower', category: 'vehicles', categoryLabel: 'Vehicle Racing', trait: 'Grass-Cut Rocket', gait: 'roll', trail: 'leaves', accentHex: '#d91e28', secondaryHex: '#2e2e36', footprintScale: 1.75 },

  // ========== APPLIANCE & HOUSEHOLD RACING (7) ==========
  { id: 'washing_machine', name: 'Spin-Cycle Washer', shortName: 'Washer', category: 'appliances', categoryLabel: 'Appliance & Household', trait: '1400 RPM Spin', gait: 'roll', trail: 'bubbles', accentHex: '#f6f9fc', secondaryHex: '#2ca8ff', footprintScale: 1.65 },
  { id: 'vacuum', name: 'Smiley Wheeled Vacuum', shortName: 'Vacuum', category: 'appliances', categoryLabel: 'Appliance & Household', trait: 'Turbo Suction Sweep', gait: 'roll', trail: 'dust', accentHex: '#e61c28', secondaryHex: '#1c1f28', footprintScale: 1.65 },
  { id: 'toaster', name: 'Pop-Up Chrome Toaster', shortName: 'Toaster', category: 'appliances', categoryLabel: 'Appliance & Household', trait: 'Golden Toast Pop', gait: 'hop', trail: 'sparks', accentHex: '#d8e1eb', secondaryHex: '#f29f24', footprintScale: 1.55 },
  { id: 'kettle', name: 'Whistling Turbo Kettle', shortName: 'Kettle', category: 'appliances', categoryLabel: 'Appliance & Household', trait: 'Boiling Steam Jet', gait: 'roll', trail: 'steam', accentHex: '#e0243c', secondaryHex: '#eef5fc', footprintScale: 1.5 },
  { id: 'coffee_mug', name: 'Polka Espresso Mug', shortName: 'Coffee Mug', category: 'appliances', categoryLabel: 'Appliance & Household', trait: 'Caffeine Jolt', gait: 'hop', trail: 'steam', accentHex: '#ffb703', secondaryHex: '#3d1e12', footprintScale: 1.45 },
  { id: 'fridge', name: 'Chill Twin-Door Fridge', shortName: 'Fridge', category: 'appliances', categoryLabel: 'Appliance & Household', trait: 'Ice-Cube Slide', gait: 'roll', trail: 'bubbles', accentHex: '#5ce1e6', secondaryHex: '#ffffff', footprintScale: 1.65 },
  { id: 'food_mixer', name: 'Stand Whip Mixer', shortName: 'Food Mixer', category: 'appliances', categoryLabel: 'Appliance & Household', trait: 'Whisk Cyclone', gait: 'roll', trail: 'bubbles', accentHex: '#ff6f7d', secondaryHex: '#dce6f0', footprintScale: 1.6 },

  { id: 'panda', name: 'Bamboo Panda', shortName: 'Panda', category: 'animals', categoryLabel: 'Animal Racing', trait: 'Bamboo Roll', gait: 'quadruped', trail: 'leaves', accentHex: '#262626', secondaryHex: '#f5f5f5', footprintScale: 1.8 },
  { id: 'banana', name: 'Bounding Banana', shortName: 'Banana', category: 'fantasy', categoryLabel: 'Fantasy & Imaginative', trait: 'Peel Slip', gait: 'hop', trail: 'bubbles', accentHex: '#facc15', secondaryHex: '#4d7c0f', footprintScale: 1.5 },
  { id: 'doughnut', name: 'Glazed Doughnut', shortName: 'Doughnut', category: 'fantasy', categoryLabel: 'Fantasy & Imaginative', trait: 'Sprinkle Roll', gait: 'roll', trail: 'sparks', accentHex: '#ec4899', secondaryHex: '#38bdf8', footprintScale: 1.5 },
  { id: 'wizard', name: 'Spellcasting Wizard', shortName: 'Wizard', category: 'fantasy', categoryLabel: 'Fantasy & Imaginative', trait: 'Arcane Bolt', gait: 'biped', trail: 'sparks', accentHex: '#8b5cf6', secondaryHex: '#fbbf24', footprintScale: 1.55 },
  { id: 'detective', name: 'Mystery Detective', shortName: 'Detective', category: 'fantasy', categoryLabel: 'Fantasy & Imaginative', trait: 'Clue Track', gait: 'biped', trail: 'dust', accentHex: '#334155', secondaryHex: '#f59e0b', footprintScale: 1.55 },
  { id: 'supercar', name: 'Hyper Supercar', shortName: 'Supercar', category: 'vehicles', categoryLabel: 'Vehicle Racing', trait: 'Mach Zero', gait: 'roll', trail: 'sparks', accentHex: '#ef4444', secondaryHex: '#111827', footprintScale: 2.0 },
  { id: 'candle_car', name: 'Wheeled Lit Candle', shortName: 'Lit Candle', category: 'fantasy', categoryLabel: 'Fantasy & Imaginative', trait: 'Wax Flame', gait: 'roll', trail: 'steam', accentHex: '#fbbf24', secondaryHex: '#ef4444', footprintScale: 1.45 },
  { id: 'milk_carton', name: 'Running Milk Carton', shortName: 'Milk Carton', category: 'appliances', categoryLabel: 'Appliance & Household', trait: 'Fresh Calcium', gait: 'biped', trail: 'bubbles', accentHex: '#ffffff', secondaryHex: '#2563eb', footprintScale: 1.6 },

  // ========== PIRATE & WATER RACING (5) ==========
  { id: 'pirate_ship', name: 'Corsair Pirate Galleon', shortName: 'Pirate Ship', category: 'water', categoryLabel: 'Pirate & Water', trait: 'Broadside Gust', gait: 'swim', trail: 'splash', accentHex: '#7b4824', secondaryHex: '#f0b83a', footprintScale: 2.1 },
  { id: 'sailing_ship', name: 'Tall Mast Sailboat', shortName: 'Sailing Ship', category: 'water', categoryLabel: 'Pirate & Water', trait: 'Full-Canvas Lean', gait: 'swim', trail: 'splash', accentHex: '#1b6be6', secondaryHex: '#fffdf5', footprintScale: 1.95 },
  { id: 'speedboat', name: 'Hydroplane Speedboat', shortName: 'Speedboat', category: 'water', categoryLabel: 'Pirate & Water', trait: 'Rooster-Tail Jet', gait: 'swim', trail: 'splash', accentHex: '#00c8d6', secondaryHex: '#ff5214', footprintScale: 2.0 },
  { id: 'wooden_boat', name: 'Classic Rowboat Skiff', shortName: 'Wooden Boat', category: 'water', categoryLabel: 'Pirate & Water', trait: 'Rhythm Oars', gait: 'swim', trail: 'splash', accentHex: '#a35d28', secondaryHex: '#26a9e0', footprintScale: 1.9 },
  { id: 'sea_creature', name: 'Goggle Octopus Racer', shortName: 'Sea Creature', category: 'water', categoryLabel: 'Pirate & Water', trait: 'Eight-Arm Jet', gait: 'swim', trail: 'bubbles', accentHex: '#ff642e', secondaryHex: '#35e8b8', footprintScale: 1.65 },
];

export const RACER_ARCHETYPE_MAP: Record<RacerArchetypeId, RacerArchetypeDef> = RACER_ARCHETYPES.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<RacerArchetypeId, RacerArchetypeDef>
);

export const ALL_ARCHETYPE_IDS: RacerArchetypeId[] = RACER_ARCHETYPES.map((r) => r.id);

export function resolveRacerArchetypeForSlot(
  _eventId: RaceThemeId,
  defaultLineup: RacerArchetypeId[],
  lineupMode: 'category_mix' | 'anything_goes' | RacerArchetypeId,
  slotIndex: number,
  seedOffset = 0
): RacerArchetypeId {
  if (lineupMode === 'anything_goes') {
    const pool = ALL_ARCHETYPE_IDS;
    const idx = ((slotIndex * 7 + seedOffset) % pool.length + pool.length) % pool.length;
    return pool[idx];
  }
  if (lineupMode !== 'category_mix' && RACER_ARCHETYPE_MAP[lineupMode]) {
    return lineupMode;
  }
  const pool = defaultLineup.length > 0 ? defaultLineup : ALL_ARCHETYPE_IDS;
  return pool[slotIndex % pool.length];
}

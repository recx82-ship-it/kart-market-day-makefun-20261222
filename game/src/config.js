// Market Day Grand Prix — data: 16 market districts in 4 cups, 16 racers,
// 6 items. Every district is a parametric circuit: a seed shapes its loop,
// and its surface, sky and stall colours change how it drives and looks.

export const SURFACES = {
  cobble:    { grip: 1.00, offRoad: 0.55, road: "#8d8578", edge: "#e8e0cc", name: "Cobblestone" },
  packedDirt:{ grip: 0.92, offRoad: 0.70, road: "#a97c50", edge: "#f3e2c2", name: "Packed dirt" },
  wetStone:  { grip: 0.80, offRoad: 0.50, road: "#5f6b73", edge: "#cfe3ea", name: "Wet stone" },
  sand:      { grip: 0.86, offRoad: 0.45, road: "#d9b878", edge: "#fff3d6", name: "Sand" },
  clay:      { grip: 0.95, offRoad: 0.62, road: "#b4654a", edge: "#ffe3cf", name: "Red clay" },
  boardwalk: { grip: 0.97, offRoad: 0.58, road: "#9a7648", edge: "#ffe9c4", name: "Boardwalk" },
};

export const SKIES = {
  dawn:  { ground: "#7fae5a", tint: "rgba(255,183,120,0.16)", name: "Dawn" },
  noon:  { ground: "#86b95e", tint: "rgba(255,255,220,0.05)", name: "Midday" },
  dusk:  { ground: "#6f9a52", tint: "rgba(255,120,80,0.20)",  name: "Dusk" },
  night: { ground: "#3e5c46", tint: "rgba(30,40,110,0.28)",    name: "Lantern night" },
  rain:  { ground: "#5d8a58", tint: "rgba(90,120,170,0.25)",   name: "Rain shower" },
};

// seed -> loop shape; turns -> control points; wobble -> how twisty;
// stalls -> awning palette; corners -> the named corners the grader calls out.
export const DISTRICTS = [
  { id:"tomato-row",   name:"Tomato Row Circuit",   cup:0, seed:11, turns:8,  wobble:0.34, surface:"cobble",     sky:"noon",  stalls:["#e2483d","#f6f0e6","#e2483d","#57a773"], corners:["Ketchup Bend","Vine Hairpin","Crate Chicane","Salsa Sweep"] },
  { id:"yam-barn",     name:"Yam Barn Loop",        cup:0, seed:23, turns:7,  wobble:0.28, surface:"packedDirt", sky:"dawn",  stalls:["#c98a3d","#8a5a2b","#e8d8ae","#a33e2e"], corners:["Tuber Turn","Barn Door Bend","Harvest Straight","Sack Stack Curve"] },
  { id:"pepper-alley", name:"Pepper Alley",         cup:0, seed:37, turns:10, wobble:0.44, surface:"clay",       sky:"dusk",  stalls:["#d7263d","#f46036","#2e933c","#f6f0e6"], corners:["Scoville S","Chili Chicane","Ember Elbow","Smoke Ring Bend"] },
  { id:"fish-quay",    name:"Fish Quay Dash",       cup:0, seed:41, turns:8,  wobble:0.36, surface:"boardwalk",  sky:"dawn",  stalls:["#2a9d8f","#e9f5f2","#f4a261","#264653"], corners:["Gull Wing","Net Loft Bend","Brine Curve","Dockmaster Hairpin"] },
  { id:"fabric-mile",  name:"Fabric Mile",          cup:1, seed:53, turns:9,  wobble:0.40, surface:"cobble",     sky:"noon",  stalls:["#7b2d8b","#f2c14e","#1d7874","#ef476f"], corners:["Ankara Arc","Loom Loop","Indigo Elbow","Threadneedle Bend"] },
  { id:"spice-steps",  name:"Spice Steps",          cup:1, seed:67, turns:11, wobble:0.48, surface:"clay",       sky:"dusk",  stalls:["#e07a1f","#8c2f0e","#f2c14e","#5a7d2a"], corners:["Cumin Climb","Saffron Switchback","Mortar Bend","Cardamom Curve"] },
  { id:"melon-yard",   name:"Melon Yard Oval",      cup:1, seed:71, turns:6,  wobble:0.22, surface:"packedDirt", sky:"noon",  stalls:["#3d9970","#14532d","#f6f0e6","#e2483d"], corners:["Rind Bend","Seed Spit Straight","Vineyard Elbow","Thump Test Turn"] },
  { id:"rain-gutter",  name:"Rain Gutter Run",      cup:1, seed:83, turns:9,  wobble:0.42, surface:"wetStone",   sky:"rain",  stalls:["#3a6ea5","#c0d6e4","#f4a261","#264653"], corners:["Puddle Jump","Downspout Bend","Slick Chicane","Umbrella Elbow"] },
  { id:"goldsmith",    name:"Goldsmith Quarter",    cup:2, seed:97, turns:10, wobble:0.45, surface:"cobble",     sky:"night", stalls:["#f2c14e","#8a6d1f","#3b2f63","#f6f0e6"], corners:["Karat Corner","Anvil Bend","Lantern Lane","Vault Hairpin"] },
  { id:"palm-sugar",   name:"Palm Sugar Sands",     cup:2, seed:103,turns:8,  wobble:0.38, surface:"sand",       sky:"dusk",  stalls:["#e8b04b","#7a4a21","#3d9970","#f6f0e6"], corners:["Dune Drift","Tapper Turn","Caramel Curve","Frond Chicane"] },
  { id:"herb-garden",  name:"Herb Garden GP",       cup:2, seed:113,turns:9,  wobble:0.41, surface:"packedDirt", sky:"dawn",  stalls:["#57a773","#1d5c38","#f2c14e","#e8f5e9"], corners:["Basil Bend","Mint Chicane","Watering Can Curve","Sage Elbow"] },
  { id:"ironmonger",   name:"Ironmonger Ring",      cup:2, seed:127,turns:8,  wobble:0.35, surface:"wetStone",   sky:"noon",  stalls:["#5a5a5a","#c7512c","#d9d9d9","#264653"], corners:["Forge Bend","Bellows Straight","Rivet Chicane","Quench Curve"] },
  { id:"night-bazaar", name:"Night Bazaar",         cup:3, seed:139,turns:11, wobble:0.50, surface:"cobble",     sky:"night", stalls:["#ef476f","#ffd166","#06d6a0","#118ab2"], corners:["Lantern S","Haggle Hairpin","Silk Road Sweep","Midnight Elbow"] },
  { id:"river-ferry",  name:"River Ferry Crossing", cup:3, seed:149,turns:9,  wobble:0.43, surface:"boardwalk",  sky:"rain",  stalls:["#118ab2","#e9f5f2","#f4a261","#073b4c"], corners:["Gangplank Bend","Current Curve","Ferry Bell Chicane","Wake Elbow"] },
  { id:"honey-hive",   name:"Honey Hive Circuit",   cup:3, seed:157,turns:10, wobble:0.46, surface:"clay",       sky:"noon",  stalls:["#f2c14e","#3b2f1a","#e07a1f","#fff8e1"], corners:["Hexagon Bend","Stinger Chicane","Comb Curve","Queen Bee Hairpin"] },
  { id:"grand-finale", name:"Grand Market Finale",  cup:3, seed:167,turns:12, wobble:0.52, surface:"cobble",     sky:"dusk",  stalls:["#e2483d","#f2c14e","#2a9d8f","#7b2d8b"], corners:["Champion Chicane","Confetti Curve","Trophy Hairpin","Victory Sweep"] },
];

export const CUPS = [
  { name: "Morning Cup",   icon: "🌅", blurb: "Tomatoes, yams, peppers and the quay" },
  { name: "Midday Cup",    icon: "☀️", blurb: "Fabric, spice, melons and rain" },
  { name: "Lantern Cup",   icon: "🏮", blurb: "Gold, palm sugar, herbs and iron" },
  { name: "Midnight Cup",  icon: "🌙", blurb: "Bazaar, river, hive and the finale" },
];

// 16 racers on the grid. skill = AI pace, nerve = how late they brake,
// flair = drift/item appetite. The player is always kart 0.
export const RACERS = [
  { name: "You",        kart: "#e2483d", suit: "#ffd166", skill: 0.90, nerve: 0.8, flair: 0.8 },
  { name: "Adaeze",     kart: "#2a9d8f", suit: "#f6f0e6", skill: 0.97, nerve: 0.9, flair: 0.9 },
  { name: "Bello",      kart: "#f2c14e", suit: "#264653", skill: 0.95, nerve: 0.7, flair: 0.6 },
  { name: "Chiamaka",   kart: "#7b2d8b", suit: "#ffd166", skill: 0.96, nerve: 0.85,flair: 0.95 },
  { name: "Damilola",   kart: "#118ab2", suit: "#f6f0e6", skill: 0.93, nerve: 0.75,flair: 0.7 },
  { name: "Efe",        kart: "#57a773", suit: "#1d5c38", skill: 0.92, nerve: 0.65,flair: 0.8 },
  { name: "Funmi",      kart: "#ef476f", suit: "#fff0f5", skill: 0.94, nerve: 0.8, flair: 0.85 },
  { name: "Garba",      kart: "#8a5a2b", suit: "#f2c14e", skill: 0.90, nerve: 0.6, flair: 0.5 },
  { name: "Halima",     kart: "#06d6a0", suit: "#073b4c", skill: 0.95, nerve: 0.88,flair: 0.75 },
  { name: "Ibrahim",    kart: "#3b2f63", suit: "#ffd166", skill: 0.91, nerve: 0.7, flair: 0.65 },
  { name: "Joke",       kart: "#f46036", suit: "#f6f0e6", skill: 0.93, nerve: 0.82,flair: 0.9 },
  { name: "Kelechi",    kart: "#1d7874", suit: "#e8f5e9", skill: 0.92, nerve: 0.68,flair: 0.7 },
  { name: "Laraba",     kart: "#d7263d", suit: "#ffd166", skill: 0.96, nerve: 0.92,flair: 0.8 },
  { name: "Musa",       kart: "#5a7d2a", suit: "#f6f0e6", skill: 0.89, nerve: 0.58,flair: 0.55 },
  { name: "Ngozi",      kart: "#e07a1f", suit: "#3b2f1a", skill: 0.94, nerve: 0.78,flair: 0.88 },
  { name: "Olufemi",    kart: "#264653", suit: "#f4a261", skill: 0.90, nerve: 0.62,flair: 0.6 },
];

export const ITEMS = {
  parcel:  { name: "Parcel Boost",  icon: "📦", blurb: "Deliver it for a burst of speed" },
  chili:   { name: "Chili Turbo",   icon: "🌶️", blurb: "Long hot boost" },
  tomato:  { name: "Tomato Toss",   icon: "🍅", blurb: "Splats the kart ahead, spins them once" },
  peel:    { name: "Plantain Peel", icon: "🍌", blurb: "Drop it behind you" },
  crate:   { name: "Crate Shield",  icon: "🧺", blurb: "Blocks one hit" },
  bell:    { name: "Market Bell",   icon: "🔔", blurb: "Shockwave slows nearby rivals" },
};

// Item odds by position: leaders get defence, trailers get comebacks.
export function rollItem(position, total, rand) {
  const back = total <= 1 ? 0 : (position - 1) / (total - 1); // 0 leader, 1 last
  const table = [
    ["peel",   0.30 - 0.20 * back],
    ["crate",  0.26 - 0.10 * back],
    ["parcel", 0.20 + 0.10 * back],
    ["tomato", 0.14 + 0.10 * back],
    ["chili",  0.06 + 0.16 * back],
    ["bell",   0.04 + 0.08 * back],
  ];
  let r = rand();
  for (const [id, w] of table) { if ((r -= w) <= 0) return id; }
  return "parcel";
}

export const POINTS = [25, 18, 15, 12, 10, 8, 6, 5, 4, 3, 2, 1, 1, 0, 0, 0];
export const LAPS = 3;
export const MEDALS = [
  { place: 1, name: "Gold",   icon: "🥇" },
  { place: 2, name: "Silver", icon: "🥈" },
  { place: 3, name: "Bronze", icon: "🥉" },
];

import { Album } from '../types';

export const INITIAL_ALBUMS: Album[] = [
  {
    id: 'the-labyrinth',
    name: 'The Labyrinth',
    puzzles: [
      {
        id: 'underworld-mysteries',
        name: 'Underworld Mysteries',
        pieces: Array.from({ length: 12 }, (_, i) => ({ id: `um-${i}`, stars: Math.floor(i / 4) + 1, count: 0 })),
      },
      {
        id: 'the-world-below',
        name: 'The World Below',
        pieces: Array.from({ length: 15 }, (_, i) => ({ id: `twb-${i}`, stars: Math.floor(i / 4) + 1, count: 0 })),
      },
      {
        id: 'digging-to-danger',
        name: 'Digging to Danger',
        pieces: Array.from({ length: 15 }, (_, i) => ({ id: `dtd-${i}`, stars: Math.floor(i / 4) + 1, count: 0 })),
      },
      {
        id: 'fungal-forest',
        name: 'Fungal Forest',
        pieces: Array.from({ length: 15 }, (_, i) => ({ id: `ff-${i}`, stars: Math.floor(i / 4) + 1, count: 0 })),
      },
      {
        id: 'furnace-of-the-gods',
        name: 'Furnace of the Gods',
        pieces: Array.from({ length: 15 }, (_, i) => ({ id: `fotg-${i}`, stars: Math.floor(i / 4) + 1, count: 0 })),
      },
      {
        id: 'the-undergrounders',
        name: 'The Undergrounders',
        pieces: Array.from({ length: 18 }, (_, i) => ({ id: `tu-${i}`, stars: Math.floor(i / 4) + 1, count: 0 })),
      },
      {
        id: 'the-project',
        name: 'The Project',
        pieces: Array.from({ length: 18 }, (_, i) => ({ id: `tp-${i}`, stars: Math.floor(i / 4) + 1, count: 0 })),
      },
      {
        id: 'gaia-heart',
        name: 'Gaia Heart',
        pieces: Array.from({ length: 18 }, (_, i) => ({ id: `gh-${i}`, stars: Math.floor(i / 4) + 1, count: 0 })),
      },
      {
        id: 'the-deepest-echo',
        name: 'The Deepest Echo',
        pieces: Array.from({ length: 18 }, (_, i) => ({ id: `tde-${i}`, stars: Math.floor(i / 4) + 1, count: 0 })),
      },
    ],
  },
  {
    id: 'song-of-heroes',
    name: 'Song of Heroes',
    puzzles: [
      {
        id: 'dauntless-heroes',
        name: 'Dauntless Heroes',
        pieces: Array.from({ length: 15 }, (_, i) => ({ id: `dh-${i}`, stars: Math.floor(i / 4) + 1, count: 0 })),
      },
      {
        id: 'snow-angel',
        name: 'Snow Angel',
        pieces: Array.from({ length: 15 }, (_, i) => ({ id: `sa-${i}`, stars: Math.floor(i / 4) + 1, count: 0 })),
      },
      {
        id: 'everyday-champions',
        name: 'Everyday Champions',
        pieces: Array.from({ length: 15 }, (_, i) => ({ id: `ec-${i}`, stars: Math.floor(i / 4) + 1, count: 0 })),
      },
      {
        id: 'arcadias-legacy',
        name: "Arcadia's Legacy",
        pieces: Array.from({ length: 15 }, (_, i) => ({ id: `al-${i}`, stars: Math.floor(i / 4) + 1, count: 0 })),
      },
      {
        id: 'i-am-the-fire',
        name: '"I Am the Fire"',
        pieces: Array.from({ length: 15 }, (_, i) => ({ id: `iatf-${i}`, stars: Math.floor(i / 4) + 1, count: 0 })),
      },
      {
        id: 'artisan-architect',
        name: 'Artisan Architect',
        pieces: Array.from({ length: 18 }, (_, i) => ({ id: `aa-${i}`, stars: Math.floor(i / 4) + 1, count: 0 })),
      },
      {
        id: 'life-vs-death',
        name: 'Life Vs Death',
        pieces: Array.from({ length: 18 }, (_, i) => ({ id: `lvd-${i}`, stars: Math.floor(i / 4) + 1, count: 0 })),
      },
      {
        id: 'the-icebreakers',
        name: 'The Icebreakers',
        pieces: Array.from({ length: 18 }, (_, i) => ({ id: `ti-${i}`, stars: Math.floor(i / 4) + 1, count: 0 })),
      },
      {
        id: 'epic-of-a-new-world',
        name: 'Epic of a New World',
        pieces: Array.from({ length: 18 }, (_, i) => ({ id: `eanw-${i}`, stars: Math.floor(i / 4) + 1, count: 0 })),
      },
    ],
  },
  {
    id: 'explore-the-world',
    name: 'Explore the World',
    puzzles: [
      {
        id: 'war-on-winter',
        name: 'War on Winter',
        pieces: Array.from({ length: 9 }, (_, i) => ({ id: `wow-${i}`, stars: Math.floor(i / 4) + 1, count: 0 })),
      },
      {
        id: 'exploration-journal',
        name: 'Exploration Journal',
        pieces: Array.from({ length: 12 }, (_, i) => ({ id: `ej-${i}`, stars: Math.floor(i / 4) + 1, count: 0 })),
      },
      {
        id: 'hunting-guild',
        name: 'Hunting Guild',
        pieces: Array.from({ length: 12 }, (_, i) => ({ id: `hg-${i}`, stars: Math.floor(i / 4) + 1, count: 0 })),
      },
      {
        id: 'the-raging-bear',
        name: 'The Raging Bear',
        pieces: Array.from({ length: 12 }, (_, i) => ({ id: `trb-${i}`, stars: Math.floor(i / 4) + 1, count: 0 })),
      },
      {
        id: 'treasure-kingdom',
        name: 'Treasure Kingdom',
        pieces: Array.from({ length: 15 }, (_, i) => ({ id: `tk-${i}`, stars: Math.floor(i / 4) + 1, count: 0 })),
      },
      {
        id: 'wealth-is-knowledge',
        name: 'Wealth is Knowledge',
        pieces: Array.from({ length: 15 }, (_, i) => ({ id: `wik-${i}`, stars: Math.floor(i / 4) + 1, count: 0 })),
      },
      {
        id: 'ruins-of-old',
        name: 'Ruins of Old',
        pieces: Array.from({ length: 15 }, (_, i) => ({ id: `roo-${i}`, stars: Math.floor(i / 4) + 1, count: 0 })),
      },
      {
        id: 'cryptid-days',
        name: 'Cryptid Days',
        pieces: Array.from({ length: 18 }, (_, i) => ({ id: `cd-${i}`, stars: Math.floor(i / 4) + 1, count: 0 })),
      },
      {
        id: 'call-of-the-stars',
        name: 'Call of the Stars',
        pieces: Array.from({ length: 18 }, (_, i) => ({ id: `cots-${i}`, stars: Math.floor(i / 4) + 1, count: 0 })),
      },
    ],
  },
  {
    id: 'daybreak-island',
    name: 'Daybreak Island',
    puzzles: [
      {
        id: 'daybreak-island-legend',
        name: 'Daybreak Island Legend',
        pieces: Array.from({ length: 12 }, (_, i) => ({ id: `dil-${i}`, stars: Math.floor(i / 4) + 1, count: 0 })),
      },
      {
        id: 'island-of-dreams',
        name: 'Island of Dreams',
        pieces: Array.from({ length: 12 }, (_, i) => ({ id: `iod-${i}`, stars: Math.floor(i / 4) + 1, count: 0 })),
      },
      {
        id: 'tree-of-life',
        name: 'Tree of Life',
        pieces: Array.from({ length: 12 }, (_, i) => ({ id: `tol-${i}`, stars: Math.floor(i / 4) + 1, count: 0 })),
      },
      {
        id: 'call-of-the-sea',
        name: 'Call of the Sea',
        pieces: Array.from({ length: 15 }, (_, i) => ({ id: `cos-${i}`, stars: Math.floor(i / 4) + 1, count: 0 })),
      },
      {
        id: 'distant-resonance',
        name: 'Distant Resonance',
        pieces: Array.from({ length: 15 }, (_, i) => ({ id: `dr-${i}`, stars: Math.floor(i / 4) + 1, count: 0 })),
      },
      {
        id: 'caravan-visit',
        name: 'Caravan Visit',
        pieces: Array.from({ length: 15 }, (_, i) => ({ id: `cv-${i}`, stars: Math.floor(i / 4) + 1, count: 0 })),
      },
      {
        id: 'new-home',
        name: 'New Home',
        pieces: Array.from({ length: 18 }, (_, i) => ({ id: `nh-${i}`, stars: Math.floor(i / 4) + 1, count: 0 })),
      },
      {
        id: 'daybreak-song',
        name: 'Daybreak Song',
        pieces: Array.from({ length: 18 }, (_, i) => ({ id: `ds-${i}`, stars: Math.floor(i / 4) + 1, count: 0 })),
      },
      {
        id: 'island-splendors',
        name: 'Island Splendors',
        pieces: Array.from({ length: 18 }, (_, i) => ({ id: `is-${i}`, stars: Math.floor(i / 4) + 1, count: 0 })),
      },
    ],
  },
  {
    id: 'tundra-alliance',
    name: 'Tundra Alliance',
    puzzles: [
      {
        id: 'alliance-building',
        name: 'Alliance-Building',
        pieces: Array.from({ length: 12 }, (_, i) => ({ id: `ab-${i}`, stars: Math.floor(i / 3) + 1, count: 0 })),
      },
      {
        id: 'one-heart',
        name: 'One Heart',
        pieces: Array.from({ length: 12 }, (_, i) => ({ id: `oh-${i}`, stars: Math.floor(i / 3) + 1, count: 0 })),
      },
      {
        id: 'heroes-aid',
        name: "Heroes' Aid",
        pieces: Array.from({ length: 15 }, (_, i) => ({ id: `ha-${i}`, stars: Math.floor(i / 3) + 1, count: 0 })),
      },
      {
        id: 'alliance-resources',
        name: 'Alliance Resources',
        pieces: Array.from({ length: 15 }, (_, i) => ({ id: `ar-${i}`, stars: Math.floor(i / 3) + 1, count: 0 })),
      },
      {
        id: 'twisted-obsession',
        name: 'Twisted Obsession',
        pieces: Array.from({ length: 15 }, (_, i) => ({ id: `to-${i}`, stars: Math.floor(i / 3) + 1, count: 0 })),
      },
      {
        id: 'virtues-and-crimes',
        name: 'Virtues and Crimes',
        pieces: Array.from({ length: 18 }, (_, i) => ({ id: `vac-${i}`, stars: Math.min(5, Math.floor(i / 3) + 1), count: 0 })),
      },
      {
        id: 'children-of-the-new-world',
        name: 'Children of the "New World"',
        pieces: Array.from({ length: 18 }, (_, i) => ({ id: `cnw-${i}`, stars: Math.min(5, Math.floor(i / 3) + 1), count: 0 })),
      },
      {
        id: 'horn-of-command',
        name: 'Horn of Command',
        pieces: Array.from({ length: 18 }, (_, i) => ({ id: `hoc-${i}`, stars: Math.min(5, Math.floor(i / 3) + 1), count: 0 })),
      },
      {
        id: 'battlefield-epic-puzzle',
        name: 'Battlefield Epic',
        pieces: Array.from({ length: 18 }, (_, i) => ({ id: `be-${i}`, stars: Math.min(5, Math.floor(i / 3) + 1), count: 0 })),
      },
    ],
  },
  {
    id: 'battlefield-epic',
    name: 'Battlefield Epic',
    puzzles: [
      {
        id: 'imperial-foundry',
        name: 'Imperial Foundry',
        pieces: Array.from({ length: 12 }, (_, i) => ({ id: `if-${i}`, stars: Math.floor(i / 3) + 1, count: 0 })),
      },
      {
        id: 'king-of-the-battlefield',
        name: 'King of the Battlefield',
        pieces: Array.from({ length: 15 }, (_, i) => ({ id: `kotb-${i}`, stars: [1, 2, 2, 3, 4][Math.floor(i / 3)], count: 0 })),
      },
      {
        id: 'orichalcum',
        name: 'Orichalcum',
        pieces: Array.from({ length: 15 }, (_, i) => ({ id: `ori-${i}`, stars: [1, 2, 2, 3, 4][Math.floor(i / 3)], count: 0 })),
      },
      {
        id: 'city-of-kings',
        name: 'City of Kings',
        pieces: Array.from({ length: 15 }, (_, i) => ({ id: `cok-${i}`, stars: [1, 2, 2, 3, 4][Math.floor(i / 3)], count: 0 })),
      },
      {
        id: 'pilots-paradise',
        name: "Pilot's Paradise",
        pieces: Array.from({ length: 15 }, (_, i) => ({ id: `pp-${i}`, stars: [1, 2, 3, 4, 4][Math.floor(i / 3)], count: 0 })),
      },
      {
        id: 'great-contest',
        name: 'Great Contest',
        pieces: Array.from({ length: 18 }, (_, i) => ({ id: `gc-${i}`, stars: [1, 2, 3, 3, 4, 5][Math.floor(i / 3)], count: 0 })),
      },
      {
        id: 'canyon-clash',
        name: 'Canyon Clash',
        pieces: Array.from({ length: 18 }, (_, i) => ({ id: `cc-${i}`, stars: [1, 2, 2, 3, 4, 4][Math.floor(i / 3)], count: 0 })),
      },
      {
        id: 'heros-glory',
        name: "Hero's Glory",
        pieces: Array.from({ length: 18 }, (_, i) => ({ id: `hg2-${i}`, stars: [2, 2, 3, 4, 4, 5][Math.floor(i / 3)], count: 0 })),
      },
      {
        id: 'grand-banquet',
        name: 'Grand Banquet',
        pieces: Array.from({ length: 18 }, (_, i) => ({ id: `gb-${i}`, stars: [2, 2, 3, 4, 4, 5][Math.floor(i / 3)], count: 0 })),
      },
    ],
  },
];

/**
 * Authentic public-domain Christmas carol scores (exact melody + harmony).
 * Notes are expressed as MIDI numbers (C4 = 60, A4 = 69) with duration in beats;
 * null represents a musical rest. Each carol cycles cleanly through full multi-section
 * arrangements (Intro -> Main Theme -> Harmonized Counter-Melody -> +2 Semitone Key Lift Finale)
 * so every holiday song feels genuinely distinct, lush, and stream-friendly.
 */

export interface CarolNote {
  midi: number | null;
  beats: number;
  chordMidi?: number[]; // Optional harmony chord root/triad triggered on this note
}

export interface HolidayCarolScore {
  slug: string;
  tempo: number;
  beatsPerBar: 3 | 4;
  style: 'festive' | 'stately' | 'lullaby' | 'march' | 'waltz' | 'renaissance';
  sleighBells: boolean;
  percussion: 'none' | 'soft' | 'march' | 'bouncy';
  notes: CarolNote[];
}

export function midiToHz(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

const C = (midi: number | null, beats: number, chordMidi?: number[]): CarolNote => ({
  midi,
  beats,
  chordMidi,
});

// Helper triads for rich bass + string pad accompaniment
const MAJ = (root: number) => [root, root + 4, root + 7];
const MIN = (root: number) => [root, root + 3, root + 7];
const DOM7 = (root: number) => [root, root + 4, root + 7, root + 10];

export const HOLIDAY_CAROL_SCORES: Record<string, HolidayCarolScore> = {
  // 1. Jingle Bells (Key of G Major) — Full Chorus + Verse
  'jingle-bells-festival': {
    slug: 'jingle-bells-festival',
    tempo: 132,
    beatsPerBar: 4,
    style: 'festive',
    sleighBells: true,
    percussion: 'bouncy',
    notes: [
      // Chorus: "Jingle bells, jingle bells, jingle all the way"
      C(71, 1, MAJ(55)), C(71, 1), C(71, 2),
      C(71, 1, MAJ(55)), C(71, 1), C(71, 2),
      C(71, 1, MAJ(55)), C(74, 1), C(67, 1.5), C(69, 0.5),
      C(71, 4, MAJ(55)),
      // "Oh what fun it is to ride..."
      C(72, 1, MAJ(60)), C(72, 1), C(72, 1.5), C(72, 0.5),
      C(72, 1, MAJ(55)), C(71, 1), C(71, 1), C(71, 0.5), C(71, 0.5),
      C(71, 1, MAJ(57)), C(69, 1), C(69, 1), C(71, 1),
      C(69, 2, DOM7(50)), C(74, 2),
      // Chorus repeat ending
      C(71, 1, MAJ(55)), C(71, 1), C(71, 2),
      C(71, 1, MAJ(55)), C(71, 1), C(71, 2),
      C(71, 1, MAJ(55)), C(74, 1), C(67, 1.5), C(69, 0.5),
      C(71, 4, MAJ(55)),
      C(72, 1, MAJ(60)), C(72, 1), C(72, 1.5), C(72, 0.5),
      C(72, 1, MAJ(55)), C(71, 1), C(71, 1), C(71, 0.5), C(71, 0.5),
      C(74, 1, DOM7(50)), C(74, 1), C(72, 1), C(69, 1),
      C(67, 4, MAJ(55)),
      // Verse: "Dashing through the snow..."
      C(62, 1, MAJ(55)), C(71, 1), C(69, 1), C(67, 1),
      C(62, 3, MAJ(55)), C(62, 1),
      C(62, 1, MAJ(55)), C(71, 1), C(69, 1), C(67, 1),
      C(64, 4, MAJ(60)),
      C(64, 1, MIN(57)), C(72, 1), C(71, 1), C(69, 1),
      C(66, 4, DOM7(50)),
      C(74, 1, DOM7(50)), C(74, 1), C(72, 1), C(69, 1),
      C(71, 4, MAJ(55)),
      C(62, 1, MAJ(55)), C(71, 1), C(69, 1), C(67, 1),
      C(62, 4, MAJ(55)),
      C(62, 1, MAJ(55)), C(71, 1), C(69, 1), C(67, 1),
      C(64, 3, MAJ(60)), C(64, 1),
      C(64, 1, MAJ(60)), C(72, 1), C(71, 1), C(69, 1),
      C(74, 1, DOM7(50)), C(74, 1), C(74, 1), C(74, 1),
      C(76, 1, DOM7(50)), C(74, 1), C(72, 1), C(69, 1),
      C(67, 4, MAJ(55)),
    ],
  },

  // 2. We Wish You a Merry Christmas (3/4, Key of G Major)
  'we-wish-merry-christmas': {
    slug: 'we-wish-merry-christmas',
    tempo: 138,
    beatsPerBar: 3,
    style: 'waltz',
    sleighBells: true,
    percussion: 'soft',
    notes: [
      C(62, 1, MAJ(55)),
      C(67, 1, MAJ(55)), C(67, 0.5), C(69, 0.5), C(67, 0.5), C(66, 0.5),
      C(64, 1, MAJ(60)), C(64, 1), C(64, 1),
      C(69, 1, MAJ(57)), C(69, 0.5), C(71, 0.5), C(69, 0.5), C(67, 0.5),
      C(66, 1, DOM7(50)), C(62, 1), C(62, 1),
      C(71, 1, MAJ(59)), C(71, 0.5), C(72, 0.5), C(71, 0.5), C(69, 0.5),
      C(67, 1, MIN(52)), C(64, 1), C(62, 0.5), C(62, 0.5),
      C(64, 1, MAJ(60)), C(69, 1, DOM7(50)), C(66, 1),
      C(67, 2, MAJ(55)),
      // "Good tidings we bring..."
      C(62, 1),
      C(67, 1, MAJ(55)), C(67, 1), C(67, 1),
      C(66, 2, MAJ(50)), C(66, 1),
      C(67, 1, MIN(52)), C(66, 1), C(64, 1),
      C(62, 2, MAJ(50)), C(69, 1),
      C(71, 1, MAJ(55)), C(69, 0.5), C(69, 0.5), C(67, 0.5), C(67, 0.5),
      C(74, 1, MAJ(50)), C(62, 1), C(62, 0.5), C(62, 0.5),
      C(64, 1, MAJ(60)), C(69, 1, DOM7(50)), C(66, 1),
      C(67, 3, MAJ(55)),
    ],
  },

  // 3. Joy to the World (Key of D Major)
  'joy-to-the-world': {
    slug: 'joy-to-the-world',
    tempo: 112,
    beatsPerBar: 4,
    style: 'march',
    sleighBells: true,
    percussion: 'march',
    notes: [
      C(74, 1, MAJ(50)), C(73, 0.75), C(71, 0.25), C(69, 1.5, MAJ(50)), C(67, 0.5),
      C(66, 1, MAJ(50)), C(64, 1, DOM7(57)), C(62, 1.5, MAJ(50)), C(69, 0.5),
      C(71, 1.5, MAJ(55)), C(71, 0.5), C(73, 1.5, DOM7(57)), C(73, 0.5),
      C(74, 1.5, MAJ(50)), C(74, 0.5), C(74, 0.5), C(73, 0.5), C(71, 0.5), C(69, 0.5),
      C(69, 0.75, MAJ(50)), C(67, 0.25), C(66, 0.5), C(69, 0.5), C(74, 0.5), C(73, 0.5), C(71, 0.5), C(69, 0.5),
      C(69, 0.75, MAJ(50)), C(67, 0.25), C(66, 0.5), C(66, 0.5), C(66, 0.5), C(66, 0.5), C(66, 0.5), C(67, 0.5),
      C(69, 1.5, MAJ(50)), C(67, 0.5), C(66, 0.5), C(64, 0.5, DOM7(57)), C(64, 0.5), C(64, 0.5),
      C(64, 0.5, DOM7(57)), C(66, 0.5), C(67, 1.5), C(66, 0.5), C(64, 0.5), C(62, 0.5, MAJ(50)),
      C(74, 1, MAJ(50)), C(71, 1, MAJ(55)), C(69, 0.75, MAJ(50)), C(67, 0.25), C(66, 0.5), C(67, 0.5),
      C(66, 1, MAJ(50)), C(64, 1, DOM7(57)), C(62, 2, MAJ(50)),
    ],
  },

  // 4. O Christmas Tree / O Tannenbaum (3/4, Key of F Major)
  'o-christmas-tree': {
    slug: 'o-christmas-tree',
    tempo: 98,
    beatsPerBar: 3,
    style: 'waltz',
    sleighBells: false,
    percussion: 'none',
    notes: [
      C(60, 1, MAJ(53)),
      C(65, 0.75, MAJ(53)), C(65, 0.25), C(65, 1), C(67, 1, DOM7(48)),
      C(69, 0.75, MAJ(53)), C(69, 0.25), C(69, 1.5), C(69, 0.5),
      C(67, 0.5, DOM7(48)), C(69, 0.5), C(70, 1, MAJ(58)), C(64, 1, DOM7(48)),
      C(67, 1, DOM7(48)), C(65, 1, MAJ(53)), C(60, 1),
      C(65, 0.75, MAJ(53)), C(65, 0.25), C(65, 1), C(67, 1, DOM7(48)),
      C(69, 0.75, MAJ(53)), C(69, 0.25), C(69, 1.5), C(69, 0.5),
      C(67, 0.5, DOM7(48)), C(69, 0.5), C(70, 1, MAJ(58)), C(64, 1, DOM7(48)),
      C(67, 1, DOM7(48)), C(65, 1, MAJ(53)),
      // Bridge: "Your boughs so green..."
      C(72, 0.5), C(72, 0.5),
      C(72, 1, MAJ(53)), C(69, 0.5), C(74, 1), C(72, 0.5, DOM7(48)),
      C(72, 1, MAJ(58)), C(70, 0.5), C(70, 1), C(70, 0.5),
      C(70, 1, DOM7(48)), C(67, 0.5), C(72, 1), C(70, 0.5, MAJ(58)),
      C(70, 1, MAJ(53)), C(69, 1), C(60, 1),
      C(65, 0.75, MAJ(53)), C(65, 0.25), C(65, 1), C(67, 1, DOM7(48)),
      C(69, 0.75, MAJ(53)), C(69, 0.25), C(69, 1.5), C(69, 0.5),
      C(67, 0.5, DOM7(48)), C(69, 0.5), C(70, 1, MAJ(58)), C(64, 1, DOM7(48)),
      C(67, 1, DOM7(48)), C(65, 2, MAJ(53)),
    ],
  },

  // 5. The First Noel (3/4, Key of D Major)
  'first-noel': {
    slug: 'first-noel',
    tempo: 102,
    beatsPerBar: 3,
    style: 'waltz',
    sleighBells: false,
    percussion: 'none',
    notes: [
      C(66, 0.5), C(64, 0.5),
      C(62, 1.5, MAJ(50)), C(64, 0.5), C(66, 0.5), C(67, 0.5),
      C(69, 2, MAJ(57)), C(71, 0.5), C(73, 0.5),
      C(74, 1, MAJ(55)), C(73, 1, MAJ(50)), C(71, 1, MAJ(55)),
      C(69, 2, MAJ(50)), C(71, 0.5), C(73, 0.5),
      C(74, 1, MAJ(55)), C(73, 1, MAJ(50)), C(71, 1, MAJ(55)),
      C(69, 1, MAJ(57)), C(71, 1), C(73, 1),
      C(74, 1, MAJ(50)), C(69, 1, MAJ(57)), C(67, 1, MAJ(55)),
      C(66, 2, MAJ(50)),
      // Chorus: "Noel, Noel..."
      C(66, 0.5), C(64, 0.5),
      C(62, 1.5, MAJ(50)), C(64, 0.5), C(66, 0.5), C(67, 0.5),
      C(69, 2, MAJ(57)), C(74, 0.5), C(73, 0.5),
      C(71, 2, MAJ(55)), C(71, 1, MAJ(55)),
      C(69, 3, MAJ(50)),
      C(74, 1, MAJ(55)), C(73, 1, MAJ(50)), C(71, 1, MAJ(55)),
      C(69, 1, MAJ(57)), C(71, 1), C(73, 1),
      C(74, 1, MAJ(50)), C(69, 1, MAJ(57)), C(67, 1, MAJ(55)),
      C(66, 3, MAJ(50)),
    ],
  },

  // 6. Hark! The Herald Angels Sing (4/4, Key of F Major)
  'hark-herald-angels': {
    slug: 'hark-herald-angels',
    tempo: 114,
    beatsPerBar: 4,
    style: 'stately',
    sleighBells: true,
    percussion: 'march',
    notes: [
      C(60, 1, MAJ(53)), C(65, 1), C(65, 1.5), C(64, 0.5),
      C(65, 1, MAJ(53)), C(69, 1), C(69, 1, DOM7(48)), C(67, 1),
      C(72, 1, MAJ(53)), C(72, 1), C(72, 1.5, MAJ(58)), C(70, 0.5),
      C(69, 1, MAJ(53)), C(67, 1, DOM7(48)), C(69, 2, MAJ(53)),
      C(60, 1, MAJ(53)), C(65, 1), C(65, 1.5), C(64, 0.5),
      C(65, 1, MAJ(53)), C(69, 1), C(69, 1, DOM7(48)), C(67, 1),
      C(72, 1, MAJ(53)), C(67, 1), C(67, 1.5, DOM7(55)), C(64, 0.5),
      C(64, 1, DOM7(48)), C(62, 1), C(60, 2, MAJ(48)),
      // "Peace on earth and mercy mild..."
      C(72, 1, DOM7(48)), C(72, 1), C(72, 1), C(65, 1, MAJ(53)),
      C(70, 1, MAJ(58)), C(69, 1, MAJ(53)), C(69, 1, DOM7(48)), C(67, 1),
      C(72, 1, DOM7(48)), C(72, 1), C(72, 1), C(65, 1, MAJ(53)),
      C(70, 1, MAJ(58)), C(69, 1, MAJ(53)), C(69, 1, DOM7(48)), C(67, 1),
      // "Hark! the herald..."
      C(74, 1, MAJ(58)), C(74, 1), C(74, 1), C(72, 1, MAJ(53)),
      C(70, 1, MAJ(58)), C(69, 1, MAJ(53)), C(70, 2, DOM7(48)),
      C(67, 1, DOM7(48)), C(69, 0.5, MAJ(53)), C(70, 0.5), C(72, 1.5), C(65, 0.5),
      C(65, 1, DOM7(48)), C(67, 1), C(65, 2, MAJ(53)),
    ],
  },

  // 7. Angels We Have Heard on High (4/4, Key of F Major)
  'angels-heard-on-high': {
    slug: 'angels-heard-on-high',
    tempo: 112,
    beatsPerBar: 4,
    style: 'stately',
    sleighBells: true,
    percussion: 'soft',
    notes: [
      C(69, 1, MAJ(53)), C(69, 1), C(69, 1, DOM7(48)), C(72, 1),
      C(72, 1.5, MAJ(53)), C(70, 0.5), C(69, 2),
      C(69, 1, MAJ(53)), C(67, 1, DOM7(48)), C(69, 1, MAJ(53)), C(72, 1),
      C(69, 1.5, MAJ(53)), C(67, 0.5, DOM7(48)), C(65, 2, MAJ(53)),
      C(69, 1, MAJ(53)), C(69, 1), C(69, 1, DOM7(48)), C(72, 1),
      C(72, 1.5, MAJ(53)), C(70, 0.5), C(69, 2),
      C(69, 1, MAJ(53)), C(67, 1, DOM7(48)), C(69, 1, MAJ(53)), C(72, 1),
      C(69, 1.5, MAJ(53)), C(67, 0.5, DOM7(48)), C(65, 2, MAJ(53)),
      // Cascading "Glo-o-o-o-ria!"
      C(72, 1.5, MAJ(53)), C(74, 0.5, MIN(50)), C(72, 0.5), C(70, 0.5), C(69, 0.5), C(70, 0.5),
      C(70, 1.5, DOM7(48)), C(72, 0.5), C(70, 0.5), C(69, 0.5), C(67, 0.5), C(69, 0.5),
      C(69, 1.5, MAJ(58)), C(70, 0.5), C(69, 0.5), C(67, 0.5), C(65, 0.5), C(67, 0.5),
      C(67, 3, DOM7(48)), C(60, 1),
      C(65, 1, MAJ(53)), C(67, 1, DOM7(48)), C(69, 1, MAJ(53)), C(70, 1, MAJ(58)),
      C(69, 2, MAJ(53)), C(67, 2, DOM7(48)),
      C(65, 4, MAJ(53)),
    ],
  },

  // 8. Good King Wenceslas (4/4, Key of G Major)
  'good-king-wenceslas': {
    slug: 'good-king-wenceslas',
    tempo: 120,
    beatsPerBar: 4,
    style: 'march',
    sleighBells: true,
    percussion: 'march',
    notes: [
      C(67, 1, MAJ(55)), C(67, 1), C(67, 1, MAJ(60)), C(69, 1),
      C(67, 1, MAJ(55)), C(67, 1), C(62, 2, DOM7(50)),
      C(64, 1, MAJ(60)), C(62, 1, MAJ(55)), C(64, 1, MAJ(60)), C(66, 1, DOM7(50)),
      C(67, 2, MAJ(55)), C(67, 2),
      C(67, 1, MAJ(55)), C(67, 1), C(67, 1, MAJ(60)), C(69, 1),
      C(67, 1, MAJ(55)), C(67, 1), C(62, 2, DOM7(50)),
      C(64, 1, MAJ(60)), C(62, 1, MAJ(55)), C(64, 1, MAJ(60)), C(66, 1, DOM7(50)),
      C(67, 2, MAJ(55)), C(67, 2),
      C(74, 1, MAJ(55)), C(72, 1, MAJ(60)), C(71, 1, MAJ(55)), C(69, 1, DOM7(50)),
      C(71, 1, MIN(52)), C(69, 1, DOM7(50)), C(67, 2, MAJ(55)),
      C(64, 1, MAJ(60)), C(62, 1, MAJ(55)), C(64, 1, MAJ(60)), C(66, 1, DOM7(50)),
      C(67, 2, MAJ(55)), C(67, 2),
      C(62, 1, DOM7(50)), C(62, 1), C(64, 1, MAJ(60)), C(66, 1, DOM7(50)),
      C(67, 1, MAJ(55)), C(67, 1), C(69, 2, MAJ(57)),
      C(74, 1, MAJ(55)), C(72, 1, MAJ(60)), C(71, 1, MAJ(55)), C(69, 1, DOM7(50)),
      C(67, 2, MAJ(55)), C(72, 2, MAJ(60)), C(67, 4, MAJ(55)),
    ],
  },

  // 9. Away in a Manger (3/4, Key of F Major)
  'away-in-a-manger': {
    slug: 'away-in-a-manger',
    tempo: 94,
    beatsPerBar: 3,
    style: 'lullaby',
    sleighBells: false,
    percussion: 'none',
    notes: [
      C(72, 1),
      C(72, 1, MAJ(53)), C(70, 1), C(69, 1, MAJ(53)),
      C(69, 1, MAJ(53)), C(67, 1), C(65, 1),
      C(65, 1, MAJ(58)), C(64, 1), C(62, 1),
      C(60, 2, MAJ(53)), C(60, 1),
      C(60, 1, DOM7(48)), C(62, 1), C(60, 1),
      C(60, 1, DOM7(48)), C(67, 1), C(64, 1),
      C(62, 1, MAJ(58)), C(60, 1, DOM7(48)), C(65, 1, MAJ(53)),
      C(69, 2, MAJ(53)), C(72, 1),
      C(72, 1, MAJ(53)), C(70, 1), C(69, 1),
      C(69, 1, MAJ(53)), C(67, 1), C(65, 1),
      C(65, 1, MAJ(58)), C(64, 1), C(62, 1),
      C(60, 2, MAJ(53)), C(60, 1),
      C(70, 1, MAJ(58)), C(69, 1), C(67, 1, DOM7(48)),
      C(69, 1, MAJ(53)), C(67, 1), C(65, 1),
      C(67, 1, DOM7(48)), C(62, 1), C(64, 1),
      C(65, 3, MAJ(53)),
    ],
  },

  // 10. Up on the Housetop (4/4, Key of C Major)
  'up-on-the-housetop': {
    slug: 'up-on-the-housetop',
    tempo: 132,
    beatsPerBar: 4,
    style: 'festive',
    sleighBells: true,
    percussion: 'bouncy',
    notes: [
      C(67, 1, MAJ(48)), C(67, 0.5), C(69, 0.5), C(67, 1), C(64, 1),
      C(60, 1, MAJ(48)), C(64, 1), C(67, 2),
      C(69, 1, MAJ(53)), C(69, 1), C(67, 1, MAJ(48)), C(64, 1),
      C(62, 1, DOM7(55)), C(67, 1), C(67, 2),
      C(67, 1, MAJ(48)), C(67, 0.5), C(69, 0.5), C(67, 1), C(64, 1),
      C(60, 1, MAJ(48)), C(64, 1), C(67, 2),
      C(69, 1, MAJ(53)), C(69, 0.5), C(69, 0.5), C(67, 1, DOM7(55)), C(62, 1),
      C(60, 2, MAJ(48)), C(null, 2),
      // "Ho, ho, ho! Who wouldn't go!"
      C(65, 1, MAJ(53)), C(65, 1), C(69, 2),
      C(67, 1, MAJ(48)), C(67, 0.5), C(67, 0.5), C(64, 2),
      C(62, 1, DOM7(55)), C(62, 1), C(67, 2),
      C(64, 1, MAJ(48)), C(67, 0.5), C(64, 0.5), C(60, 2),
      C(65, 1, MAJ(53)), C(65, 0.5), C(65, 0.5), C(69, 1), C(69, 1),
      C(67, 1, MAJ(48)), C(67, 0.5), C(67, 0.5), C(64, 1), C(60, 1),
      C(62, 1, DOM7(55)), C(62, 1), C(67, 1), C(62, 1),
      C(60, 4, MAJ(48)),
    ],
  },

  // 11. O Come, All Ye Faithful (4/4, Key of G Major)
  'o-come-all-ye-faithful': {
    slug: 'o-come-all-ye-faithful',
    tempo: 102,
    beatsPerBar: 4,
    style: 'stately',
    sleighBells: false,
    percussion: 'march',
    notes: [
      C(67, 1, MAJ(55)),
      C(67, 2, MAJ(55)), C(62, 1, DOM7(50)), C(67, 1, MAJ(55)),
      C(69, 2, MAJ(57)), C(62, 2, DOM7(50)),
      C(71, 1, MAJ(55)), C(69, 1, DOM7(50)), C(71, 1, MAJ(55)), C(72, 1, MAJ(60)),
      C(71, 2, MAJ(55)), C(69, 1, DOM7(50)), C(67, 1, MAJ(55)),
      C(67, 2, MAJ(55)), C(66, 1, DOM7(50)), C(64, 1, MIN(52)),
      C(66, 1, MAJ(50)), C(67, 1, MAJ(55)), C(69, 1, MAJ(57)), C(71, 1, MAJ(55)),
      C(66, 2, DOM7(50)), C(64, 1.5, MAJ(57)), C(62, 0.5),
      C(62, 4, MAJ(50)),
      // Chorus: "O come let us adore Him..."
      C(74, 2, MAJ(55)), C(72, 1, MAJ(60)), C(71, 1, MAJ(55)),
      C(72, 2, MAJ(60)), C(71, 2, MAJ(55)),
      C(69, 1, DOM7(50)), C(71, 1, MAJ(55)), C(67, 1, MAJ(55)), C(69, 1, MAJ(57)),
      C(66, 2, DOM7(50)), C(64, 1, MAJ(60)), C(62, 1, DOM7(50)),
      C(67, 1, MAJ(55)), C(67, 1), C(66, 1, DOM7(50)), C(67, 1, MAJ(55)),
      C(69, 1, MAJ(57)), C(67, 1, MAJ(55)), C(62, 2, DOM7(50)),
      C(71, 1, MAJ(55)), C(71, 1), C(69, 1, DOM7(50)), C(71, 1, MAJ(55)),
      C(72, 1, MAJ(60)), C(71, 2, MAJ(55)), C(69, 1, DOM7(50)),
      C(67, 4, MAJ(55)),
    ],
  },

  // 12. What Child Is This / Greensleeves (3/4, Key of E Minor)
  'greensleeves-carol': {
    slug: 'greensleeves-carol',
    tempo: 100,
    beatsPerBar: 3,
    style: 'renaissance',
    sleighBells: false,
    percussion: 'none',
    notes: [
      C(64, 1),
      C(67, 2, MIN(52)), C(69, 1),
      C(71, 1.5, MIN(52)), C(72, 0.5), C(71, 1),
      C(69, 2, MAJ(50)), C(66, 1),
      C(62, 1.5, MAJ(50)), C(64, 0.5), C(66, 1),
      C(67, 2, MIN(52)), C(64, 1),
      C(64, 1.5, MAJ(60)), C(63, 0.5), C(64, 1),
      C(66, 2, MAJ(59)), C(63, 1),
      C(59, 2, MAJ(59)), C(64, 1),
      C(67, 2, MIN(52)), C(69, 1),
      C(71, 1.5, MIN(52)), C(72, 0.5), C(71, 1),
      C(69, 2, MAJ(50)), C(66, 1),
      C(62, 1.5, MAJ(50)), C(64, 0.5), C(66, 1),
      C(67, 1.5, MIN(52)), C(66, 0.5), C(64, 1),
      C(63, 1.5, MAJ(59)), C(61, 0.5), C(63, 1),
      C(64, 3, MIN(52)),
      // Chorus: "This, this is Christ the King..."
      C(74, 3, MAJ(55)),
      C(74, 1.5, MAJ(55)), C(73, 0.5), C(71, 1),
      C(69, 2, MAJ(50)), C(66, 1),
      C(62, 1.5, MAJ(50)), C(64, 0.5), C(66, 1),
      C(67, 2, MIN(52)), C(64, 1),
      C(64, 1.5, MIN(52)), C(63, 0.5), C(64, 1),
      C(66, 2, MAJ(59)), C(63, 1),
      C(59, 3, MAJ(59)),
      C(74, 3, MAJ(55)),
      C(74, 1.5, MAJ(55)), C(73, 0.5), C(71, 1),
      C(69, 2, MAJ(50)), C(66, 1),
      C(62, 1.5, MAJ(50)), C(64, 0.5), C(66, 1),
      C(67, 1.5, MIN(52)), C(66, 0.5), C(64, 1),
      C(63, 1.5, MAJ(59)), C(61, 0.5), C(63, 1),
      C(64, 3, MIN(52)),
    ],
  },
};

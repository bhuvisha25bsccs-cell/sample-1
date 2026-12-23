import { GRADES, type Difficulty, type Grade, type Word } from './types';

/** [spelling, child-friendly meaning, difficulty, optional example sentence] */
type WordTuple = [string, string, Difficulty, string?];

const WORD_TUPLES_BY_GRADE: Record<Grade, WordTuple[]> = {
  1: [
    ['cat', 'a small furry pet that says meow', 'easy', 'The cat curled up on the mat.'],
    ['sun', 'the bright star that gives us daylight', 'easy'],
    ['dog', 'a friendly pet that wags its tail', 'easy', 'Our dog loves to chase a ball.'],
    ['cup', 'a small container you drink from', 'easy'],
    ['fish', 'an animal that swims and has fins', 'medium', 'A fish swam past the lily pad.'],
    ['star', 'a tiny twinkling light in the night sky', 'medium'],
    ['book', 'pages with a story or pictures inside', 'medium', 'I read a book before bed.'],
    ['rain', 'water drops falling from the clouds', 'medium'],
    ['chair', 'a seat with a back for one person', 'hard', 'Please sit on the blue chair.'],
    ['bread', 'a soft food made from flour', 'hard'],
    ['cloud', 'a fluffy white shape floating in the sky', 'hard', 'That cloud looks like a sheep.'],
    ['smile', 'a happy curve on your face', 'hard'],
  ],
  2: [
    ['pen', 'a tool used to write with ink', 'easy', 'I wrote my name with a pen.'],
    ['bed', 'the soft place where you sleep', 'easy'],
    ['leaf', 'a flat green part of a plant', 'easy', 'A leaf fell from the oak tree.'],
    ['game', 'something fun you play with rules', 'easy'],
    ['bird', 'an animal with feathers and wings', 'medium', 'A bird built a nest in the tree.'],
    ['cake', 'a sweet treat often eaten at parties', 'medium'],
    ['boat', 'a small vessel that floats on water', 'medium'],
    ['ring', 'a circle, or a band you wear on a finger', 'medium', 'She wore a shiny silver ring.'],
    ['plant', 'a living thing that grows in soil', 'hard', 'We water the plant every morning.'],
    ['black', 'the colour of night and shadows', 'hard'],
    ['clock', 'something that shows the time', 'hard'],
    ['frog', 'a small green jumper that lives near ponds', 'hard'],
  ],
  3: [
    ['mail', 'letters and parcels sent to people', 'easy', 'The postman brought a letter in the mail.'],
    ['tail', 'the part at the back of an animal', 'easy'],
    ['sail', 'a large cloth that catches wind on a boat', 'easy'],
    ['paint', 'coloured liquid used to make pictures', 'easy'],
    ['night', 'the dark time when the moon is out', 'medium', 'We saw stars in the night sky.'],
    ['eight', 'the number after seven', 'medium'],
    ['garden', 'a place where flowers and vegetables grow', 'medium', 'Grandma grows beans in her garden.'],
    ['bright', 'very full of light', 'medium'],
    ['monkey', 'a clever animal that climbs trees', 'hard', 'The monkey swung from a branch.'],
    ['castle', 'a large stone building with towers', 'hard'],
    ['circle', 'a round shape with no corners', 'hard', 'Draw a circle around the answer.'],
    ['listen', 'to pay careful attention to a sound', 'hard'],
  ],
  4: [
    ['quiet', 'making little or no noise', 'easy', 'The library is a quiet place.'],
    ['piece', 'a part of something bigger', 'easy'],
    ['field', 'a wide open area of grass or crops', 'easy'],
    ['voice', 'the sound you make when you speak', 'easy'],
    ['island', 'land surrounded by water', 'medium', 'We visited an island by boat.'],
    ['pencil', 'a wooden tool used for writing and drawing', 'medium'],
    ['pocket', 'a small bag sewn into clothing', 'medium', 'He put a smooth stone in his pocket.'],
    ['market', 'a place where people buy and sell food', 'medium'],
    ['answer', 'what you say or write to a question', 'hard', 'She knew the answer right away.'],
    ['forward', 'moving ahead, not backwards', 'hard'],
    ['weather', 'whether it is sunny, rainy, or windy', 'hard', 'The weather turned chilly in the afternoon.'],
    ['banana', 'a sweet yellow fruit you peel', 'hard'],
  ],
  5: [
    ['school', 'a place where children go to learn', 'easy', 'We walk to school together.'],
    ['water', 'the clear drink that fills rivers and seas', 'easy'],
    ['happy', 'feeling glad and cheerful', 'easy'],
    ['young', 'not old yet', 'easy'],
    ['bridge', 'a path built over a river or road', 'medium', 'The bridge crosses the wide river.'],
    ['planet', 'a large round world orbiting a star', 'medium'],
    ['frozen', 'turned to ice by cold', 'medium', 'The pond was frozen in winter.'],
    ['secret', 'something kept hidden from others', 'medium'],
    ['journey', 'a trip from one place to another', 'hard', 'Our journey took all afternoon.'],
    ['courage', 'being brave when something feels hard', 'hard'],
    ['breeze', 'a gentle wind', 'hard', 'A cool breeze moved through the trees.'],
    ['village', 'a small group of homes in the countryside', 'hard'],
  ],
  6: [
    ['friend', 'someone you like and trust', 'easy', 'My friend shares snacks with me.'],
    ['health', 'how well your body feels', 'easy'],
    ['world', 'the whole Earth and everyone on it', 'easy'],
    ['music', 'sounds arranged in a lovely way', 'easy'],
    ['nature', 'plants, animals, and the outdoors', 'medium', 'We studied nature on our walk.'],
    ['future', 'the time still to come', 'medium'],
    ['forest', 'a large area filled with trees', 'medium'],
    ['wonder', 'to feel curious and amazed', 'medium', 'I wonder how birds find their way.'],
    ['adventure', 'an exciting or unusual experience', 'hard', 'The story told of a jungle adventure.'],
    ['discover', 'to find something new', 'hard', 'Scientists discover new stars.'],
    ['generous', 'happy to share with others', 'hard', 'It was generous of him to lend a pencil.'],
    ['silence', 'complete quiet with no sound', 'hard', 'A silence fell over the room.'],
  ],
};

export const WORDS: readonly Word[] = GRADES.flatMap((grade) =>
  WORD_TUPLES_BY_GRADE[grade].map(([spelling, meaning, difficulty, example]) => ({
    id: `${grade}-${spelling}`,
    spelling,
    meaning,
    ...(example ? { example } : {}),
    grade,
    difficulty,
  })),
);

const WORD_BY_ID = new Map(WORDS.map((word) => [word.id, word]));

export function getWordById(id: string): Word | undefined {
  return WORD_BY_ID.get(id);
}

export interface WordValidationResult {
  valid: boolean;
  errors: string[];
}

/** Runtime guard for the bundled word data (also used by tests). */
export function validateWords(words: readonly Word[]): WordValidationResult {
  const errors: string[] = [];
  const seenIds = new Set<string>();
  const seenSpellings = new Set<string>();

  for (const word of words) {
    if (!word.id || seenIds.has(word.id)) errors.push(`Duplicate or missing id: ${word.id}`);
    seenIds.add(word.id);
    const normalized = word.spelling.trim().toLowerCase();
    if (!/^[a-z]+$/.test(normalized)) errors.push(`Invalid spelling: ${word.spelling}`);
    if (seenSpellings.has(normalized)) errors.push(`Duplicate spelling: ${word.spelling}`);
    seenSpellings.add(normalized);
    if (!word.meaning.trim()) errors.push(`Missing meaning for ${word.spelling}`);
    if (!GRADES.includes(word.grade)) errors.push(`Invalid grade for ${word.spelling}`);
    if (!['easy', 'medium', 'hard'].includes(word.difficulty)) {
      errors.push(`Invalid difficulty for ${word.spelling}`);
    }
  }

  return { valid: errors.length === 0, errors };
}

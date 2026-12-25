/** Runs along the alphabet, the digits and the keyboard, read in both directions and around. */
const runs = Object.freeze([
  'abcdefghijklmnopqrstuvwxyz',
  '0123456789',
  'qwertyuiopasdfghjklzxcvbnm',
  'qazwsxedcrfvtgbyhnujmikolp',
  '1qaz2wsx3edc4rfv5tgb6yhn7ujm8ik9ol0p',
  '1q2w3e4r5t6y7u8i9o0p',
  'zaq1xsw2cde3vfr4bgt5nhy6mju7ki8lo9p0',
]);

const lookAlikes: Readonly<Record<string, string>> = Object.freeze({
  '0': 'o',
  '1': 'i',
  '3': 'e',
  '4': 'a',
  '5': 's',
  '7': 't',
  '8': 'b',
  '@': 'a',
  $: 's',
  '!': 'i',
});

const minimumRunLength = 6;
const minimumDistinctCharacters = 4;
/** A short piece repeated is rejected whatever it says; a longer one only when it is a word. */
const shortPieceLength = 6;

const readLookAlikes = (text: string) => [...text].map((char) => lookAlikes[char] ?? char).join('');

const isRun = (text: string) =>
  text.length >= minimumRunLength &&
  runs.some((run) => {
    const forward = run.repeat(3);
    // eslint-disable-next-line @silverhand/fp/no-mutating-methods -- a new array
    const backward = [...forward].reverse().join('');

    return forward.includes(text) || backward.includes(text);
  });

const isPlainWord = (text: string, words: ReadonlySet<string>): boolean => {
  // One or two letters are no word: they are what is left when symbols are read as letters.
  if (text.length < 3) {
    return false;
  }

  if (words.has(text) || words.has(readLookAlikes(text)) || isRun(text)) {
    return true;
  }

  const repeatedPiece = Array.from({ length: Math.floor(text.length / 2) }, (_, index) =>
    text.slice(0, index + 1)
  ).find(
    (piece) => text.length % piece.length === 0 && piece.repeat(text.length / piece.length) === text
  );

  return (
    repeatedPiece !== undefined &&
    (repeatedPiece.length <= shortPieceLength || isPlainWord(repeatedPiece, words))
  );
};

const isLetter = (char: string) => char >= 'a' && char <= 'z';

/** Without what is not a letter at either end. Walks inwards, so a long password costs no more. */
const trimToLetters = (text: string) => {
  const characters = [...text];
  const start = characters.findIndex((char) => isLetter(char));

  return start < 0
    ? ''
    : characters.slice(start, characters.findLastIndex((char) => isLetter(char)) + 1).join('');
};

/**
 * Whether the whole password is one of the words once its disguise is taken off: digits and symbols
 * at either end, spaces and symbols inside, look-alike characters, or the word repeated. A word with
 * other letters around it is not.
 */
export const isDisguisedWord = (password: string, words: readonly string[]): boolean => {
  const lowerCased = password.toLowerCase();

  if (new Set(lowerCased).size < minimumDistinctCharacters) {
    return true;
  }

  // Symbols alone spell nothing; read as letters they would look like a repeated one.
  if (!/[\da-z]/.test(lowerCased)) {
    return false;
  }

  const wordSet = new Set(words.map((word) => word.toLowerCase().replaceAll(/[^\da-z]/g, '')));
  const core = trimToLetters(lowerCased);
  const readCore = trimToLetters(readLookAlikes(lowerCased));

  return [
    lowerCased.replaceAll(/[^\da-z]/g, ''),
    core,
    core.replaceAll(/[^\da-z]/g, ''),
    readCore,
    readCore.replaceAll(/[^a-z]/g, ''),
  ].some((candidate) => isPlainWord(candidate, wordSet));
};

const TONES = [
  "amber", "astral", "bright", "cosmic", "emerald", "frosty", "golden", "hidden",
  "indigo", "jade", "lucky", "lunar", "mellow", "neon", "noble", "onyx",
  "pearl", "pixel", "quiet", "rapid", "ruby", "rustic", "silver", "solar",
  "sonic", "stormy", "sunny", "swift", "turbo", "velvet", "vivid", "wild",
];

const COLORS = [
  "beige", "black", "blue", "bronze", "coral", "cyan", "gray", "green",
  "lime", "orange", "pink", "purple", "red", "teal", "white", "yellow",
];

const ANIMALS = [
  "badger", "bat", "bear", "bunny", "cat", "cobra", "crane", "crow",
  "deer", "dog", "dolphin", "eagle", "falcon", "ferret", "fox", "gecko",
  "hamster", "hawk", "koala", "lion", "lynx", "otter", "owl", "panda",
  "parrot", "penguin", "rabbit", "raven", "shark", "tiger", "whale", "wolf",
];

/** Same rule as in firestore.rules. */
const PLAYER_NAME = /^[\p{L}\p{N}][\p{L}\p{M}\p{N} _.-]{1,23}$/u;

export const PLAYER_NAME_MAX_LENGTH = 24;

/** FNV-1a, on 32 bits, then mixed so that close ids give far numbers. */
const hash = (text: string) => {
  let value = 0x811c9dc5;
  for (let i = 0; i < text.length; i += 1) {
    value = Math.imul(value ^ text.charCodeAt(i), 0x01000193);
  }
  value = Math.imul(value ^ (value >>> 16), 0x85ebca6b);
  return (value ^ (value >>> 13)) >>> 0;
};

/**
 * Name of a player who has not chosen one, like "emerald-blue-dog". Always the
 * same for a player, and it tells nothing about them.
 */
export const getDefaultPlayerName = (user_id: string) => {
  const number = hash(user_id);
  const color_index = Math.floor(number / TONES.length);
  const animal_index = Math.floor(color_index / COLORS.length);

  return [
    TONES[number % TONES.length],
    COLORS[color_index % COLORS.length],
    ANIMALS[animal_index % ANIMALS.length],
  ].join("-");
};

/** The name as it is stored, or null when it is not allowed. */
export const parsePlayerName = (text: string) => {
  const name = text.normalize("NFC").trim().replace(/\s+/g, " ");
  return PLAYER_NAME.test(name) ? name : null;
};

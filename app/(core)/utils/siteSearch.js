// Matching for the header search. Data: app/search-index.json/route.ts.

/** Lower case, no accents, "F = ma" the same as "f=ma". */
const normalize = (text) =>
  text
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/\s*=\s*/g, "=")
    .trim();

export const getWords = (query) =>
  normalize(query).split(/\s+/).filter(Boolean);

// Every word must match. Start of the name > a word of the name > inside the
// name > a word of the topics, other names or description.
const score = (item, words, t) => {
  const name = normalize(t(item.name));
  const names = ` ${name} ${normalize(item.name)}`;
  const rest = ` ${normalize(
    [...item.topics, ...item.topics.map(t), item.keys].join(" ")
  )}`;
  let total = 0;
  for (const word of words) {
    if (name.startsWith(word)) total += 8;
    else if (names.includes(` ${word}`)) total += 5;
    else if (word.length > 2 && names.includes(word)) total += 2;
    else if (rest.includes(` ${word}`)) total += 1;
    else return 0;
  }
  return total;
};

/** Matches of one category, best first. `t` lets a translated name match. */
export const searchItems = (items, query, t) => {
  const words = getWords(query);
  if (!words.length) return [];
  return items
    .map((item) => ({ item, points: score(item, words, t) }))
    .filter(({ points }) => points)
    .sort((a, b) => b.points - a.points)
    .map(({ item }) => item);
};

/** Splits a name around the typed words: odd parts are the matches. */
export const splitMatches = (name, query) => {
  const words = query.trim().split(/\s+/).filter(Boolean);
  if (!words.length) return [name];
  const escaped = words.map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  return name.split(new RegExp(`(${escaped.join("|")})`, "gi"));
};

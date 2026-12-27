import { sv, secondCaption } from './language'
// The second caption starts just before the question in each Swedish recording.
// Anchor to the text so a copy change cannot leave a sentence cut in half.
const cues: Record<string, [number, string]> = {
  heights: [2.04, 'Vad väljer du'],
  passage: [2.65, 'Går du först'],
  night: [3.05, 'Flyger du dit'],
  captain: [2.38, 'På ett magiskt'],
  prize: [1.71, 'En guldpokal'],
  book: [1.89, 'Vad gör du helst'],
  dragon: [3.98, 'Vad lär du'],
  flight: [2.1, 'Siktar ni'],
  talk: [4.5, 'Vill du baka'],
  mirror: [5.08, 'Väljer du'],
  sea: [4.06, 'Vill du dyka'],
  dive: [3.7, 'Simmar du'],
  woods: [3.62, 'Vill du bjuda'],
  chest: [3.7, 'Vad tar du'],
  broom: [1.72, 'Ska du'],
  cloak: [2.76, 'Smyger du'],
  castle: [2.94, 'Sätter du'],
  attic: [4.14, 'En rostig'],
  key: [4.72, 'Går du'],
  time: [4.54, 'Till dinosaurierna'],
  future: [2.7, 'Är du'],
  cloud: [3.02, 'Vad ska det'],
  sweets: [2.98, 'Öppnar du'],
  stars: [1.98, 'Följer du'],
  owl: [3.5, 'Ska den'],
  letter: [4.58, 'En vän som'],
  trick: [1.86, 'Ska den flyga'],
  snowman: [4.02, 'Tar du med'],
  pole: [1.66, 'Någon måste'],
  snow: [4.24, 'Åker du'],
  paint: [4.46, 'Vad ritar du'],
  door: [2.2, 'Vill du kliva'],
  planet: [2.6, 'Frågar du'],
  monster: [2.34, 'Vill du rida'],
}

export function captions(id: string, line: string) {
  const cue = cues[id]
  if (!cue) return
  const i = line.indexOf(sv ? cue[1] : secondCaption(id))
  if (i < 1) return
  return { first: line.slice(0, i).trim(), second: line.slice(i), at: cue[0] - 0.12 }
}

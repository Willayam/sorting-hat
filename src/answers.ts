import type { Choice, Question } from './stories'

export type Answer = 0 | 1 | 'again' | null

const clean = (s: string) =>
  s
    .normalize('NFC')
    .toLocaleLowerCase('sv-SE')
    .replace(/[^a-zåäö0-9]+/gu, ' ')
    .trim()

// Only treat a number as a position in a selection phrase. "Ett monster"
// describes the second drawing, and "vi två" can mean bringing a friend.
function position(s: string) {
  const name = s
    .replace(
      /^(?:(?:ja|mm|eh|jag|skulle|vill|vilja|gärna|helst|nog|ta|tar|välja|väljer|säger|tror|på|det|den|är|blir|ha|bild|bilden|till|som|nr|där|sidan|svar|svaret|nummer|alternativ|alternativet) )+/u,
      '',
    )
    .replace(
      /(?: (?:bilden|bild|sida|sidan|alternativet|svaret|tack|då|såklart|tror jag|vill jag ha|tar jag|väljer jag))+$/u,
      '',
    )
  if (/^(vänster|vänstra|första|ett|ettan|1|1 a)$/u.test(name)) return 0
  if (/^(höger|högra|andra|sista|två|tvåan|2|2 a)$/u.test(name)) return 1
  return null
}

// Short shared verbs can occur in either answer. A specific object wins
// over them, e.g. "flyga genom labyrinten" or "jag åker och läser kartan".
const weak = new Set([
  'åka',
  'åker',
  'flyga',
  'flyger',
  'läser',
  'läsa',
  'ta med',
  'visar',
  'visa',
  'dit',
  'fram',
  'öppna',
  'öppnar',
  'ordnar',
  'ordna',
  'först',
  'landa',
  'hitta',
  'hittar',
  'går',
  'gå',
  'träna',
  'tränar',
  'tid',
  'senare',
  'dag',
  'dagen',
  'kliva',
  'kliver',
  'går in',
  'titta',
  'tittar',
  'hoppa',
  'bära',
  'bär',
])

// Permit a single transcription error on distinctive words. Very short
// words, and the short verbs people use to frame their choice, need an exact hit.
function near(word: string, key: string) {
  if (word.length < 5 || key.length < 6 || Math.abs(word.length - key.length) > 1 || word[0] !== key[0])
    return false
  let i = 0
  while (i < word.length && word[i] === key[i]) i++
  return (
    word.slice(i + Number(word.length >= key.length)) === key.slice(i + Number(key.length >= word.length))
  )
}

function evidence(choice: Choice, s: string) {
  const words = s.split(' ')
  const padded = ' ' + s + ' '
  // Optional words often interrupt a phrase, e.g. "lära mig att prata".
  const phrase = padded.replace(/ (?:att|gärna|ju|nog|också|verkligen|såklart)(?= )/gu, '')
  let score = 0
  for (const raw of choice.words) {
    const key = clean(raw)
    if (padded.includes(' ' + key + ' ') || phrase.includes(' ' + key + ' ')) {
      if (!weak.has(key) || key === clean(choice.label)) return 3
      score = 2
    } else if (key.length >= 6 && !key.includes(' ') && !weak.has(key)) {
      // Whisper sometimes separates Swedish compounds, even into three words.
      for (let i = 0; i < words.length; i++) {
        const word = words[i]
        // A whole word may also be the noun at the end of a compound.
        if (!score && word.length > key.length + 2 && word.endsWith(key)) score = 1
        if (word[0] !== key[0]) continue
        if (
          i + 1 < words.length &&
          word.length >= 2 &&
          (words.slice(i, i + 2).join('') === key || words.slice(i, i + 3).join('') === key)
        )
          return 3
        if (!score && near(word, key)) score = 1
      }
    }
  }
  return score
}

function choiceFor(question: Question, s: string): 0 | 1 | null | 'unmatched' {
  const index = position(s)
  if (index !== null) return index
  const [a, b] = question.choices.map((c) => evidence(c, s))
  if (a === b) return a ? null : 'unmatched'
  if (a >= 2 && b >= 2 && s.includes(' och ')) return null
  return a > b ? 0 : 1
}

export function understand(question: Question, heard: string): Answer | 'unmatched' {
  let s = clean(heard)
  if (!s) return null
  if (
    /^(?:va|vad|igen|en gång till|vad sa du|va sa du|vad sade du|vad var det du sa|jag hörde inte|jag vill höra (?:det |frågan )?igen|(?:kan du )?(?:upprepa|ta om|ta om det|säga? (?:den |det |frågan )?(?:igen|en gång till)))(?: tack| frågan)?$/u.test(
      s,
    )
  )
    return 'again'
  // Room chatter and requests for help can mention a real option.
  if (
    /^(?:var är (?:min|din|mamma|pappa)|vem är|ska jag säga|vad ska(?: |$)|vilken ska|kan (?:du|ni) hjälpa|du får (?:bestämma|välja)|(?:jag|vi) vill gå hem|jag ska tänka|jag måste tänka|.* står där$)/u.test(
      s,
    )
  )
    return null
  if (
    /^(?:titta vad|jag har en fråga|en fråga till|kan jag fråga|jag tänker lite|du får tänka|vi ska åka|jag hämtar|vi går dit)(?: |$)/u.test(
      s,
    )
  )
    return null
  if (/ (?:nej|vänta|jag ångrar mig|jag menar|förresten)$/u.test(s)) return null
  // Correcting oneself is common. Keep the final explicit intention.
  s = s
    .split(
      / (?:nej(?: jag menar)?|jag menar|förresten|eller vänta|nej förresten|jag ändrar mig|jag ångrar mig|(?:men|fast) (?:hellre|jag (?:väljer|tar|vill))|eller nej) /u,
    )
    .at(-1)!
  s = s.replace(/^nej /u, '').replace(/ (?:istället för|i stället för) .+$/u, '')
  // Both "hellre flyga än prata" and "jag flyger hellre än pratar".
  if (s.includes('hellre '))
    s = s
      .split(' än ')[0]
      .replace(/(?:^| )hellre(?= |$)/u, '')
      .trim()
  if (
    /^(?:nej|ingen|tack|nej tack|vänta|pass|kanske|ingendera|ingen aning|jag vet inte|vet inte|ingen av dem)$/u.test(
      s,
    )
  )
    return null
  if (
    /(?:^| )(båda|både|inget|ingenting|ingen av|osäker|eller|varken|ingendera|vet inte|ingen aning|inte bestämt)( |$)/u.test(
      s,
    )
  )
    return null
  // Phrases like "inte synas" describe the cloak. Any other refusal
  // needs an explicit replacement, never infer the opposite from "inte X".
  for (const choice of question.choices) {
    const phrase = choice.words.find((w) => w.startsWith('inte ') && (' ' + s + ' ').includes(' ' + w + ' '))
    if (phrase) s = s.replace(phrase, clean(choice.label))
  }
  if (/(?:^| )inte(?: |$)/u.test(s)) {
    const parts = s.split(/ (?:utan|men|jag vill|jag tar|jag väljer|jag skulle|fast) /u)
    if (parts.length < 2 || /(?:^| )inte(?: |$)/u.test(parts.at(-1)!)) return null
    s = parts.at(-1)!
  }
  const answer = choiceFor(question, s)
  if (answer === 'unmatched' && s.split(' ').length > 9) return null
  return answer
}

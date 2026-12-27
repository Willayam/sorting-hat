import { understand, type Answer } from './answers'
import { sv, t } from './language'
import { notice, el } from './dom'
import type { Question } from './stories'

type Recognition = {
  processLocally: boolean
  lang: string
  maxAlternatives: number
  start(): void
  abort(): void
  onresult: (event: { results: SpeechRecognitionAlternative[][] }) => void
  onerror: (event: { error: string }) => void
  onend: () => void
}
type SpeechRecognitionAlternative = { transcript: string }
type Options = { langs: string[]; processLocally: true }
type Recognizer = {
  new (): Recognition
  available(options: Options): Promise<'available' | 'downloadable' | 'downloading' | 'unavailable'>
  install?(options: Options): Promise<boolean>
}
type SpeechWindow = Window & { SpeechRecognition?: Recognizer; webkitSpeechRecognition?: Recognizer }
const speech = window as SpeechWindow
const Engine = speech.SpeechRecognition ?? speech.webkitSpeechRecognition
const options: Options = { langs: [sv ? 'sv-SE' : 'en-US'], processLocally: true }

function english(question: Question, text: string): Answer {
  const clean = (s: string) =>
    s
      .toLowerCase()
      .replace(/[^a-z0-9 ]/g, ' ')
      .trim()
  const heard = clean(text).split(/\s+/)
  if (heard.includes('again') || heard.includes('repeat')) return 'again'
  if (heard.some((w) => ['both', 'not', 'neither', 'or', 'don', 'no'].includes(w))) return null
  const hits = question.choices.map(({ label }, i) => {
    const words = clean(label)
      .split(/\s+/)
      .filter((w) => w.length > 2 && !['the', 'its', 'how', 'use', 'with', 'through', 'there'].includes(w))
    const aliases = i === 0 ? ['one', 'first', 'left', '1'] : ['two', 'second', 'right', '2']
    return heard.some((word) => aliases.includes(word) || words.includes(word))
  })
  return hits[0] === hits[1] ? null : hits[0] ? 0 : 1
}

export class Ears {
  private recognition?: Recognition
  private installed = false
  private session = 0
  private button = el<HTMLButtonElement>('speak')

  // Never fall back to a cloud-backed recognizer. Tapping the two answers
  // works even in browsers that only support remote speech recognition.
  constructor() {
    // Some embedded browsers expose the API without a working speech
    // service. Only ask the OS about packs when a visitor chooses Speak.
    this.button.hidden = !Engine?.available || !('processLocally' in Engine.prototype)
    this.label()
  }

  private label() {
    this.button.textContent = this.recognition ? t('Listening…', 'Lyssnar…') : t('Speak', 'Svara med rösten')
    this.button.setAttribute('aria-pressed', String(!!this.recognition))
  }

  stop() {
    this.session++
    const active = this.recognition
    this.recognition = undefined
    active?.abort()
    this.label()
  }

  async toggle(q: Question, reply: (answer: Answer) => void) {
    if (this.recognition) return this.stop()
    if (!Engine || this.button.hidden || this.button.disabled) return
    const session = ++this.session
    try {
      if (!this.installed) {
        this.button.disabled = true
        const state = await Engine.available(options)
        if (this.session !== session) return
        this.installed = state === 'available'
        if (!this.installed && (state !== 'downloadable' || !Engine.install)) {
          this.button.hidden = true
          notice(t('Local speech is unavailable. Tap either answer.', 'Talstödet saknas. Välj en bild.'))
          return
        }
      }
      if (!this.installed) {
        if (
          !Engine.install ||
          !confirm(
            t(
              'Download the English speech pack? Answers are processed on this device.',
              'Hämta svenskt talstöd? Dina svar tolkas på den här enheten.',
            ),
          )
        )
          return
        this.button.textContent = t('Downloading…', 'Hämtar…')
        this.installed = await Engine.install(options)
        if (!this.installed) throw Error('Speech pack unavailable')
        if (this.session !== session) return
      }
      const mic = new Engine()
      mic.processLocally = true
      if (mic.processLocally !== true) throw Error('On-device speech unavailable')
      mic.lang = options.langs[0]
      mic.maxAlternatives = 3
      this.recognition = mic
      mic.onresult = ({ results }) => {
        if (this.session !== session) return
        const heard = results[0]?.[0]?.transcript ?? ''
        const answer = sv ? understand(q, heard) : english(q, heard)
        this.stop()
        reply(answer === 'unmatched' ? null : answer)
      }
      mic.onend = () => {
        if (this.session === session) this.stop()
      }
      mic.onerror = () => {
        if (this.session !== session) return
        this.stop()
        notice(t('Tap an answer or try the microphone again.', 'Välj en bild eller prova mikrofonen igen.'))
      }
      mic.start()
    } catch {
      if (this.session === session) {
        this.stop()
        notice(t('Voice unavailable. Tap either answer.', 'Talstödet saknas. Välj en bild.'))
      }
    } finally {
      this.button.disabled = false
      this.label()
    }
  }
}

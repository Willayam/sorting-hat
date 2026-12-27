import { understand, type Answer } from './answers'
import { Swedish } from './swedish'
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
const options: Options = { langs: ['en-US'], processLocally: true }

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
  private swedish = new Swedish()
  private recognition?: Recognition
  private active?: AbortController
  private installed = false
  private button = el<HTMLButtonElement>('speak')

  constructor() {
    // Never use a cloud-backed recognizer. Tapping the two answers works everywhere.
    this.button.hidden = sv
      ? !navigator.mediaDevices?.getUserMedia || !window.AudioWorkletNode || !window.WebAssembly
      : !Engine?.available || !('processLocally' in Engine.prototype)
    this.label()
  }

  private label(text = t('Speak', 'Svara med rösten')) {
    this.button.textContent = text
    this.button.setAttribute('aria-pressed', String(!!this.active))
  }

  stop() {
    this.active?.abort()
    this.active = undefined
    const mic = this.recognition
    this.recognition = undefined
    mic?.abort()
    this.label()
  }

  close() {
    this.stop()
    this.swedish.close()
  }

  async toggle(q: Question, ac: AudioContext, reply: (answer: Answer) => void) {
    if (this.active) return this.stop()
    if (this.button.hidden) return
    notice('')
    this.active = new AbortController()
    const { signal } = this.active
    const status = (text: string) => {
      if (!signal.aborted) this.label(text)
    }
    const result = (text?: string) => {
      if (signal.aborted) return
      this.stop()
      if (text === undefined) return
      const answer = sv ? understand(q, text) : english(q, text)
      reply(answer === 'unmatched' ? null : answer)
    }
    const failed = () => {
      if (signal.aborted) return
      this.stop()
      notice(t('Tap an answer or try the microphone again.', 'Välj en bild eller prova mikrofonen igen.'))
    }
    try {
      if (sv) {
        result(await this.swedish.answer(ac, status, signal))
        return
      }
      if (!Engine) return this.stop()
      if (!this.installed) {
        status('Checking…')
        const state = await Engine.available(options)
        if (signal.aborted) return
        this.installed = state === 'available'
        if (!this.installed) {
          if (state !== 'downloadable' || !Engine.install) {
            this.button.hidden = true
            notice('Local speech is unavailable. Tap either answer.')
            return this.stop()
          }
          if (!confirm('Download the English speech pack? Answers are processed on this device.'))
            return this.stop()
          status('Downloading…')
          this.installed = await Engine.install(options)
          if (signal.aborted) return
          if (!this.installed) return failed()
        }
      }
      const mic = new Engine()
      mic.processLocally = true
      if (mic.processLocally !== true) return failed()
      mic.lang = options.langs[0]
      mic.maxAlternatives = 1
      this.recognition = mic
      mic.onresult = ({ results }) => result(results[0]?.[0]?.transcript ?? '')
      mic.onend = () => result()
      mic.onerror = failed
      mic.start()
      status('Listening…')
    } catch {
      failed()
    }
  }
}

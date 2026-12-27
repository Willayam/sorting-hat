import { Stage, type Direction, type Phase } from './stage'
import { customVoice, Sound } from './sound'
import { Ears } from './hearing'
import { Camera } from './camera'
import { bindKeys } from './keys'
import { t as text } from './language'
import { questions, intros, starts, lines, houses, discoveries, turns, type House } from './stories'
import { el, query, notice, busy } from './dom'
import { Photo } from './photo'
import { image } from './assets'
import { captions } from './cues'
import { nextStep, type Response } from './sorting'

const clock = () => performance.now() / 1000
const pause = (seconds: number) => new Promise<void>((ok) => setTimeout(ok, seconds * 1000))
const choices = [el<HTMLButtonElement>('left'), el<HTMLButtonElement>('right')]
const fresh = (): Direction => ({
  phase: 'welcome',
  since: clock(),
  entrance: 0,
  reveal: Infinity,
  speech: { open: 0, round: 0 },
})

function icon(button: HTMLButtonElement, n: number) {
  const b = button.querySelector('b')!
  b.style.backgroundImage = 'url("art/icons' + (1 + Math.floor(n / 16)) + '.webp")'
  b.style.backgroundPosition = ((n % 4) * 100) / 3 + '% ' + ((Math.floor(n / 4) % 4) * 100) / 3 + '%'
}

function drawFrom(deck: string[], all: string[], last: string) {
  if (!deck.length) {
    deck.push(...all)
    for (let i = deck.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1))
      ;[deck[i], deck[j]] = [deck[j], deck[i]]
    }
    if (deck.at(-1) === last) deck.unshift(deck.pop()!)
  }
  return deck.pop()!
}

export class Ceremony {
  state = fresh()
  sound = new Sound()
  ears = new Ears()
  camera: Camera
  photo = new Photo()
  demo = false
  private epoch = 0
  private current = ''
  private cue?: ReturnType<typeof captions>
  private trail: string[] = []
  private answers: Response[] = []
  private secondStory = ''
  private turn = -1
  private get depth() {
    return this.trail.length
  }
  private reason = ''
  private result?: House
  private stories: string[] = []
  private greetings: string[] = []
  private prevStart = ''
  private prevGreeting = ''
  private inactive = 0
  private failed = false
  private saving?: Promise<void>
  private departed = false
  private started = false
  private countdown = 0
  private lastFrame = 0
  private panel = el<HTMLDialogElement>('panel')

  constructor(public stage: Stage) {
    this.camera = new Camera(stage.tracker)
    this.sound.onFailure = () =>
      notice(text('Audio unavailable. Follow the captions.', 'Ljudet saknas. Läs på skärmen.'))
    this.stage.tracker.onFailure = () => this.cameraFailed()
  }

  private cameraFailed() {
    this.home()
    if (!this.panel.open) this.panel.showModal()
  }

  private phase(phase: Phase) {
    this.state.phase = phase
    this.state.since = clock()
    document.body.dataset.phase = phase
    el('exit').hidden = phase === 'welcome'
    el('dialogue').hidden = !['speaking', 'listening', 'chosen', 'reason', 'thinking'].includes(phase)
    el('invitation').hidden = !['waiting', 'lost'].includes(phase)
    el('after').hidden = phase !== 'result'
    el('listening').hidden = phase !== 'listening'
    el('again').hidden = phase !== 'listening'
    el('options').hidden = !this.current || !['speaking', 'listening', 'chosen'].includes(phase)
    if (phase !== 'chosen') this.state.choice = undefined
    if (phase !== 'chosen') for (const b of choices) b.classList.remove('passed', 'accepted')
    if (phase !== 'result') el('keepsake').hidden = true
    if (phase !== 'waiting') el('invitation').classList.remove('found')
  }

  private display(sentence: string, chapter = '') {
    el('subtitle').textContent = sentence
    el('chapter').hidden = !chapter
    query('#chapter b').textContent = chapter
  }

  private invalidate() {
    this.epoch++
    this.cue = undefined
    this.ears.stop()
    this.sound.skip()
  }

  private clean() {
    this.invalidate()
    this.state = fresh()
    this.result = undefined
    this.current = this.reason = ''
    this.trail = []
    this.answers = []
    this.stage.tracker.focus.locked = false
    this.photo.clear()
    this.stage.clearPortrait()
    this.departed = false
    this.saving = undefined
    el('keepsake').removeAttribute('src')
    el<HTMLButtonElement>('photo').disabled = false
    query('#photo span').textContent = text('Save portrait', 'Spara kort')
    el('photo').hidden = true
    el('live').textContent = ''
  }
  private home() {
    this.clean()
    this.ears.close()
    this.camera.close()
    this.started = false
    this.sound.reset()
    busy()
    this.phase('welcome')
    this.controls()
  }

  private check(token: number) {
    return this.epoch === token
  }

  private async begin(demo: boolean) {
    this.clean()
    this.demo = demo
    this.started = false
    this.phase('setup')
    const token = this.epoch
    if (this.panel.open) this.panel.close()
    if (demo) this.camera.close()
    busy(demo ? text('Waking the hat…', 'Väcker hatten…') : text('Opening your camera…', 'Öppnar kameran…'))
    void this.sound.initialize().catch(() => this.muted(true))
    void this.sound.preload(['land', 'hall', 'chime'])
    try {
      if (demo) await this.stage.tracker.rehearse()
      else await this.camera.open()
    } catch (error) {
      if (!this.check(token)) return
      if (!demo) return this.cameraFailed()
      console.warn(error)
      this.home()
      notice(text('Couldn’t load the guest. Please reload.', 'Provbilden kunde inte läsas. Ladda om sidan.'))
      return
    }
    if (!this.check(token)) return
    busy()
    this.started = true
    this.controls()
    void this.sound.start()
    this.waitForGuest()
  }

  private waitForGuest() {
    this.clean()
    this.sound.endCues()
    this.phase('waiting')
    this.countdown = clock() + 0.2
    el('where').textContent = this.demo
      ? text('Welcome…', 'Välkommen…')
      : text('Move to the centre', 'Ställ dig i mitten')
    this.inactive = clock() + 1.95
  }
  private next() {
    if (this.state.phase !== 'result' || this.saving) return
    void this.begin(this.demo)
  }

  private async speak(id: string, token: number) {
    const played = !this.sound.mute && (await this.sound.say(id))
    if (this.check(token) && !played) {
      if (this.cue) {
        this.display(lines[id], text('Question ', 'Fråga ') + this.depth)
        el('options').hidden = false
        this.cue = undefined
      }
      await pause(Math.max(1.9, lines[id].length / 17))
    }
    return this.check(token)
  }

  private async land() {
    if (this.state.phase !== 'waiting' || !this.stage.tracker.focus.head) return
    this.stage.tracker.focus.locked = true
    const token = this.epoch
    this.phase('landing')
    this.state.entrance = clock()
    void this.sound.cue('land', 0.84)
    const greeting =
      !this.prevGreeting && customVoice('intro0')
        ? 'intro0'
        : drawFrom(
            this.greetings,
            intros.map((_, i) => 'intro' + i),
            this.prevGreeting,
          )
    const first = !this.prevStart ? 'dragon' : drawFrom(this.stories, starts, this.prevStart)
    const pool = this.prevStart ? starts : starts.filter((id) => id !== first)
    this.secondStory = drawFrom(this.stories, pool, first)
    this.prevStart = this.secondStory
    this.turn = (this.turn + 1) % turns.length
    this.prevGreeting = greeting
    void this.sound.preload([greeting, first, this.secondStory, 'turn' + this.turn, 'spell', 'fanfare'])
    await pause(1.07)
    if (!this.check(token)) return
    this.phase('speaking')
    this.display(lines[greeting])
    if (!(await this.speak(greeting, token))) return
    await pause(0.26)
    if (this.check(token)) void this.ask(first, true)
  }

  private async ask(id: string, advance: boolean) {
    this.invalidate()
    const token = this.epoch
    if (advance) this.trail.push(id)
    this.answers.length = this.depth - 1
    this.current = id
    this.phase('speaking')
    const q = questions[id]
    void this.sound.preload(
      q.choices.flatMap(({ next }, i) => {
        if (typeof next !== 'string') return [id + i, next.house]
        return discoveries[next] ? [next, 'clue' + next, discoveries[next].house] : [next]
      }),
    )
    for (const [index, choice] of q.choices.entries()) {
      const btn = choices[index]
      btn.querySelector('strong')!.textContent = choice.label
      icon(btn, choice.icon)
    }
    const cue = (this.cue = this.sound.mute ? undefined : captions(id, q.spoken))
    el('options').hidden = !!cue
    this.display(cue?.first || q.spoken, text('Question ', 'Fråga ') + this.depth)
    if (!(await this.speak(id, token))) return
    this.cue = undefined
    this.listen()
  }

  private listen() {
    this.phase('listening')
    el('options').hidden = false
    this.display(questions[this.current].prompt, text('Question ', 'Fråga ') + this.depth)
  }

  private speakAnswer() {
    if (this.state.phase !== 'listening') return
    void this.ears.toggle(questions[this.current], this.sound.ac, (answer) => {
      if (answer === 'again') this.repeat()
      else if (answer === null)
        notice(
          text('Try saying “one” or “two”, or tap your answer.', 'Säg ”ett” eller ”två” eller välj en bild.'),
        )
      else void this.choose(answer)
    })
  }

  private repeat() {
    if (this.current && ['speaking', 'listening'].includes(this.state.phase))
      void this.ask(this.current, false)
  }
  private undo() {
    const phase = this.state.phase
    if (!this.trail.length || !['speaking', 'listening', 'chosen', 'reason', 'thinking'].includes(phase))
      return
    // During the chime the current question is still the one the guest just answered.
    if ((phase === 'speaking' || phase === 'listening') && this.trail.length > 1) this.trail.pop()
    this.result = undefined
    this.reason = ''
    this.sound.endCues()
    void this.ask(this.trail.at(-1)!, false)
  }
  private async choose(index: 0 | 1) {
    if (!this.current || !['speaking', 'listening'].includes(this.state.phase)) return
    if (el('options').hidden) return
    notice('')
    this.invalidate()
    const token = this.epoch
    const id = this.current
    const picked = questions[id].choices[index]
    this.phase('chosen')
    const medal = choices[index].querySelector('.medal')!.getBoundingClientRect()
    this.state.choice = {
      u: (medal.left + 0.5 * medal.width) / innerWidth,
      v: (medal.top + 0.5 * medal.height) / innerHeight,
    }
    choices[index].classList.add('accepted')
    choices[1 - index].classList.add('passed')
    this.display(picked.label + '…')
    void this.sound.cue('chime', 0.65)
    await pause(0.84)
    if (!this.check(token)) return
    this.answers.push({ id, index })
    const step = nextStep(this.answers, this.secondStory)
    if ('ask' in step) {
      if (this.depth === 2) {
        this.phase('reason')
        const line = 'turn' + this.turn
        this.display(lines[line])
        if (!(await this.speak(line, token))) return
      }
      return this.ask(step.ask, true)
    }
    this.result = step.house
    this.reason = step.reason
    this.current = ''
    await this.declare()
  }

  private async declare() {
    const token = this.epoch
    const house = this.result!
    this.photo.inscription = lines[this.reason]
    this.phase('reason')
    this.display(lines[this.reason])
    if (!(await this.speak(this.reason, token))) return
    this.phase('thinking')
    this.display('…')
    void this.sound.cue('spell', 0.94)
    await pause(2.84)
    if (!this.check(token)) return
    this.state.house = house
    this.state.reveal = clock()
    this.phase('reveal')
    el('live').textContent = text('Welcome to ', 'Välkommen till ') + houses[house].name
    void this.sound.say(house)
    await pause(0.69)
    if (this.check(token)) void this.sound.cue('fanfare', 0.67)
  }

  private async finish() {
    this.ears.close()
    this.phase('result')
    const token = this.epoch
    this.inactive = clock() + 4.4
    const b = await this.photo.prepare()
    if (!this.check(token)) return
    if (b) {
      el<HTMLImageElement>('keepsake').src = this.photo.preview
      el('keepsake').hidden = false
      el('photo').hidden = false
    }
    // A results screen may be left open indefinitely. Stop the hardware.
    this.camera.close()
  }

  private async save() {
    if (this.saving || !this.result || this.state.phase !== 'result' || !this.photo.exists) return
    const token = this.epoch
    const button = el<HTMLButtonElement>('photo')
    button.disabled = true
    try {
      this.saving = this.photo.save(this.result)
      await this.saving
      if (this.check(token)) query('#photo span').textContent = text('Save again', 'Spara igen')
    } catch {
      if (this.check(token))
        notice(text('Couldn’t save. Try again.', 'Bilden kunde inte sparas. Prova igen.'))
    } finally {
      if (this.check(token)) {
        button.disabled = false
        this.saving = undefined
      }
    }
  }

  private lost() {
    this.invalidate()
    this.phase('lost')
    this.state.entrance = 0
    el('where').textContent = text('Come back to the centre', 'Kom tillbaka till mitten')
  }
  private async back() {
    if (!this.current && !this.result) {
      this.waitForGuest()
      return
    }
    const token = this.epoch
    this.phase('landing')
    this.state.entrance = clock()
    await pause(0.98)
    if (!this.check(token)) return
    if (this.result) void this.declare()
    else void this.ask(this.current, false)
  }
  private step(t: number) {
    const s = this.state,
      focus = this.stage.tracker.focus
    const gap = t - focus.seen
    const visible = !!focus.head && !focus.dropped && gap < 0.36
    const age = t - s.since
    if (
      this.cue &&
      s.phase === 'speaking' &&
      (this.sound.elapsed >= this.cue.at || this.sound.remaining < 1.8)
    ) {
      this.display(this.cue.second, text('Question ', 'Fråga ') + this.depth)
      el('options').hidden = false
      this.cue = undefined
    }
    if (s.phase === 'waiting') {
      const armed = visible && t > this.countdown
      el('invitation').classList.toggle('found', armed)
      const msg = this.demo
        ? text('Welcome…', 'Välkommen…')
        : armed
          ? text('Hold still for a moment…', 'Stå stilla en liten stund…')
          : text('Move to the centre', 'Ställ dig i mitten')
      if (el('where').textContent !== msg) el('where').textContent = msg
      if (armed && t - Math.max(focus.found, this.countdown) > (this.demo ? 0.28 : 1.04)) void this.land()
      if (this.demo && age > 6 && !visible) {
        this.home()
        notice(text('Please reload to try again.', 'Provbilden kunde inte läsas. Ladda om sidan.'))
      }
      return
    }
    if (s.phase === 'lost') {
      if (visible && t - focus.found > 0.51) void this.back()
      else if (age > 13) this.waitForGuest()
      return
    }
    if (s.phase === 'result') return
    if (s.phase === 'reveal') {
      if (gap > 1.18) this.departed = true
      if (age > 0.88 && !this.departed) this.photo.capture(this.stage, t, age)
      if (age > 4.25 || (gap > 0.33 && this.photo.exists)) void this.finish()
      return
    }
    if (gap > 1.16 && !this.demo) this.lost()
  }

  private frame = (ms: number) => {
    requestAnimationFrame(this.frame)
    if (!this.stage.ready || document.hidden || this.failed) return
    const t = ms / 1000
    // Limit GPU work on 120 Hz laptops. Face detection has its own 30 Hz clock.
    const interval = this.started ? 1 / 60 : 1 / 30
    if (t - this.lastFrame < interval - 0.001) return
    this.lastFrame = t
    if (this.started) void this.stage.tracker.tick(t)
    this.state.speech = this.sound.articulation()
    try {
      if (this.state.phase !== 'result') this.stage.render(t, this.state)
      if (this.started) this.step(t)
    } catch (e) {
      this.failed = true
      console.error(e)
      this.home()
      notice(text('Please reload to start again.', 'Något gick fel. Ladda om sidan för att börja om.'), 60000)
    }
    const hide = t > this.inactive && this.started && this.state.phase !== 'result'
    el('tools').classList.toggle('faded', hide)
    document.body.classList.toggle('inactive', hide)
  }

  private controls() {
    this.inactive = clock() + 2.8
    el('tools').classList.remove('faded')
    document.body.classList.remove('inactive')
  }
  private muted(value: boolean) {
    this.sound.mute = value
    query('#volume use').setAttribute('href', value ? '#i-muted' : '#i-volume')
    el('volume').setAttribute('aria-label', value ? text('Unmute', 'Ljud på') : text('Mute', 'Ljud av'))
  }
  private fullscreen() {
    if (document.fullscreenElement) void document.exitFullscreen()
    else
      void document.documentElement
        .requestFullscreen?.()
        .catch(() => notice(text('Fullscreen unavailable.', 'Helskärm är inte tillgänglig.')))
  }
  async init() {
    const start = el<HTMLButtonElement>('start'),
      demo = el<HTMLButtonElement>('demo')
    start.onclick = () => void this.begin(false)
    demo.onclick = () => void this.begin(true)
    el('backup').onclick = () => void this.begin(true)
    el('speak').onclick = () => this.speakAnswer()
    el('exit').onclick = () => this.home()
    el('volume').onclick = () => this.muted(!this.sound.mute)
    el('full').hidden = !document.fullscreenEnabled
    el('full').onclick = () => this.fullscreen()
    el('next').onclick = () => this.next()
    el('photo').onclick = () => void this.save()
    el('again').onclick = () => this.repeat()
    el('show').addEventListener('click', (e) => {
      if ((e.target as Element).closest('button')) return
      if (this.state.phase === 'waiting') void this.land()
    })
    for (const [idx, button] of choices.entries()) button.onclick = () => void this.choose(idx as 0 | 1)
    const showTools = (e: PointerEvent) => {
      if (!(e.target as Element).closest('#options,#again')) this.controls()
    }
    window.addEventListener('pointermove', showTools)
    window.addEventListener('pointerdown', showTools)
    bindKeys((event) => {
      if (event.repeat) return
      return {
        Tab: () => {
          this.controls()
          return false
        },
        f: () => this.fullscreen(),
        m: () => this.muted(!this.sound.mute),
        Escape: () => {
          if (!document.fullscreenElement) this.home()
        },
        n: () => this.next(),
        r: () => this.repeat(),
        v: () => this.speakAnswer(),
        Backspace: () => this.undo(),
        '1': () => void this.choose(0),
        '2': () => void this.choose(1),
        ArrowLeft: () => void this.choose(0),
        ArrowRight: () => void this.choose(1),
        p: () => void this.save(),
        Space: () => {
          if (!this.started || document.activeElement?.matches('button:focus-visible')) return false
          if (this.state.phase === 'waiting') void this.land()
          else if (this.state.phase === 'result') this.next()
        },
      }
    })
    window.addEventListener('resize', () => {
      if (this.stage.ready) this.stage.resize()
    })
    window.addEventListener('pagehide', () => {
      this.home()
    })
    document.addEventListener('visibilitychange', () => {
      if (document.hidden && this.started) {
        this.ears.stop()
        void this.sound.ac.suspend()
      } else if (this.started) {
        void this.sound.ac.resume()
        if (this.current && this.state.phase === 'listening') this.listen()
      }
    })
    try {
      await this.stage.load()
      await Promise.all([
        document.fonts.load('700 36px Cinzel'),
        document.fonts.load('600 40px "Cormorant Garamond"'),
        document.fonts.load('600 19px Manrope'),
      ])
      busy()
      document.body.classList.remove('loading')
      start.disabled = demo.disabled = false
      requestAnimationFrame(this.frame)
      void Promise.all([image('icons1'), image('icons2'), image('icons3')])
    } catch (e) {
      console.error(e)
      busy()
      notice(
        text(
          'Couldn’t load the hat. Try a browser with WebGL enabled.',
          'Kunde inte läsa in hatten. Öppna sidan i Chrome med grafikacceleration.',
        ),
        60000,
      )
    }
  }
}

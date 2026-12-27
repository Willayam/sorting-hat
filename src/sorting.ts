import { discoveries, finalQuestions, questions, type House } from './stories'

type Verdict = { house: House; reason: string }
type Step = { ask: string } | Verdict
export type Response = { id: string; index: 0 | 1 }

function vote({ id, index }: Response): Verdict {
  const { next } = questions[id].choices[index]
  return typeof next === 'string'
    ? { house: discoveries[next].house, reason: 'clue' + next }
    : { house: next.house, reason: id + index }
}

// Each two-part adventure is one clue. Recompute from the answers so repeat,
// undo and a lost camera connection can never leave a stale vote behind.
export function nextStep(answers: Response[], secondStory: string): Step {
  const last = answers.at(-1)!
  const next = questions[last.id].choices[last.index].next
  if (answers.length === 1 || answers.length === 3) {
    if (typeof next !== 'string') throw Error('Missing story follow-up')
    return { ask: next }
  }
  if (answers.length === 2) return { ask: secondStory }
  const first = vote(answers[1])
  const second = vote(answers[3])
  if (first.house === second.house) return second
  if (answers.length === 5) {
    // A standalone decision recalls the adventure that showed this trait.
    if (typeof next !== 'string') return vote(last)
    return first.house === next ? first : second
  }

  const fits = (house: string) => house === first.house || house === second.house
  // Continue the scene when its own final question tests the same two houses.
  if (
    typeof next === 'string' &&
    questions[next].choices.every((c) => typeof c.next !== 'string' && fits(c.next.house))
  )
    return { ask: next }
  const pair = Object.entries(finalQuestions).find(([, q]) =>
    q.choices.every((c) => typeof c.next === 'string' && fits(c.next)),
  )
  if (!pair) throw Error('Missing deciding question')
  return { ask: pair[0] }
}

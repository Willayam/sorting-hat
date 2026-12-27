export const el = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T
export const query = <T extends Element = HTMLElement>(selector: string) =>
  document.querySelector<T>(selector)!
let timer = 0
export function notice(text: string, duration = 3900) {
  const n = el('notice')
  n.textContent = text
  n.hidden = !text
  clearTimeout(timer)
  if (text) timer = window.setTimeout(() => (n.hidden = true), duration)
}
export function busy(text = '') {
  el('busy').hidden = !text
  query('#busy span').textContent = text
}

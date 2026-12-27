import './style.css'
import { Ceremony } from './ceremony'
import { Stage } from './stage'
import { el, notice, busy } from './dom'
import { setLanguage, sv, t } from './language'

setLanguage()
if (sv) {
  const language = el<HTMLAnchorElement>('language')
  language.href = '?lang=en'
  language.lang = 'en'
  language.textContent = 'English'
}
el('make').onclick = () => el<HTMLDialogElement>('kit').showModal()
el('copy').onclick = async () => {
  const commands = el('commands')
  try {
    await navigator.clipboard.writeText(commands.textContent!)
    el('copy').textContent = t('Copied', 'Kopierat')
    setTimeout(() => (el('copy').textContent = t('Copy', 'Kopiera')), 1800)
  } catch {
    window.getSelection()?.selectAllChildren(commands)
    el('copy').textContent = t('Select & copy', 'Markera och kopiera')
  }
}

try {
  busy(t('Waking the hat…', 'Väcker hatten…'))
  const app = new Ceremony(new Stage(el<HTMLCanvasElement>('scene')))
  void app.init()
} catch (error) {
  console.error(error)
  busy()
  notice(
    t(
      'The hat needs WebGL. Try enabling graphics acceleration.',
      'Hatten behöver 3D-grafik. Öppna sidan i Chrome med grafikacceleration.',
    ),
    60000,
  )
}

import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { parseArgs } from 'node:util'
import { lines } from '../src/stories.ts'

const model = 'eleven_multilingual_v2'
const clips = 'src/voice'
const cache = '.voice-cache'
const fail = (message) => {
  throw new Error(message)
}

function options() {
  try {
    return parseArgs({
      options: {
        all: { type: 'boolean' },
        line: { type: 'string' },
        'dry-run': { type: 'boolean' },
        reset: { type: 'boolean' },
        help: { type: 'boolean' },
      },
    }).values
  } catch {
    fail('Unknown option. Use npm run voice -- --help.')
  }
}

async function generate(voice, key, text) {
  let response
  try {
    response = await fetch(
      'https://api.elevenlabs.io/v1/text-to-speech/' +
        encodeURIComponent(voice) +
        '?output_format=mp3_44100_128',
      {
        method: 'POST',
        headers: { 'xi-api-key': key, 'Content-Type': 'application/json', Accept: 'audio/mpeg' },
        body: JSON.stringify({ text, model_id: model }),
        redirect: 'error',
        signal: AbortSignal.timeout(60000),
      },
    )
  } catch {
    fail('Could not reach ElevenLabs. Check your connection before trying again.')
  }
  if (response.status === 401 || response.status === 403)
    fail('Check your ElevenLabs key, text-to-speech access and available credits.')
  if (response.status === 404) fail('That voice is unavailable. Check your ElevenLabs voice ID.')
  if (response.status === 429) fail('ElevenLabs asked us to slow down. Wait a minute before resuming.')
  if (!response.ok)
    fail('ElevenLabs returned HTTP ' + response.status + '. Check your account and voice settings.')
  if (!response.headers.get('content-type')?.startsWith('audio/'))
    fail('Expected audio from ElevenLabs. No clip saved.')
  const audio = Buffer.from(await response.arrayBuffer())
  const mp3 = audio.toString('ascii', 0, 3) === 'ID3' || (audio[0] === 255 && (audio[1] & 224) === 224)
  if (audio.length < 512 || !mp3) fail('Invalid MP3. The previous clip is unchanged.')
  return audio
}

async function main() {
  const args = options()
  if (args.help) {
    console.log(
      'npm run voice replaces only the opening greeting.\n--line dragon  Replace a single clip by name\n--all          Replace the full Swedish script\n--dry-run      Count characters without contacting ElevenLabs\n--reset        Restore the included voice',
    )
    return
  }
  if (args.reset) {
    if (args.all || args.line !== undefined || args['dry-run']) fail('Use --reset on its own.')
    for (const id of Object.keys(lines)) {
      if (!existsSync(cache + '/' + id)) continue
      rmSync(clips + '/' + id + '.mp3', { force: true })
      rmSync(cache + '/' + id)
    }
    console.log('Restored the original voice. Restart npm start to hear it.')
    return
  }
  if (args.all && args.line !== undefined) fail('Choose either --all or --line.')
  const ids = args.all ? Object.keys(lines) : [args.line ?? 'intro0']
  if (ids.some((id) => !Object.hasOwn(lines, id) || !/^[a-zA-Z0-9]+$/.test(id)))
    fail('Unknown clip. Find a question ID in src/stories.ts.')
  if (existsSync('.env')) process.loadEnvFile('.env')
  const key = process.env.ELEVENLABS_API_KEY?.trim()
  const voice = process.env.ELEVENLABS_VOICE_ID?.trim()
  const pending = ids
    .map((id) => {
      const path = clips + '/' + id + '.mp3'
      const stamp = cache + '/' + id
      const hash = createHash('sha256')
        .update(JSON.stringify([voice, model, lines[id]]))
        .digest('hex')
      return { id, path, stamp, hash }
    })
    .filter(
      ({ path, stamp, hash }) =>
        !existsSync(path) || !existsSync(stamp) || readFileSync(stamp, 'utf8') !== hash,
    )
  const characters = pending.reduce((total, { id }) => total + lines[id].length, 0)
  console.log(
    pending.length +
      ' clips to generate, ' +
      characters +
      ' characters, ' +
      (ids.length - pending.length) +
      ' cached.',
  )
  if (args['dry-run'] || !pending.length) return
  if (!key || !voice)
    fail('Copy .env.example to .env and set ELEVENLABS_API_KEY and ELEVENLABS_VOICE_ID. No request sent.')
  if (!/^[a-zA-Z0-9_-]+$/.test(voice)) fail('Use the voice ID from ElevenLabs, without a URL.')
  mkdirSync(clips, { recursive: true })
  mkdirSync(cache, { recursive: true })
  for (const { id, path, stamp, hash } of pending) {
    console.log('Generating ' + id + '…')
    const audio = await generate(voice, key, lines[id])
    writeFileSync(path + '.tmp', audio)
    renameSync(path + '.tmp', path)
    writeFileSync(stamp, hash)
  }
  console.log('Saved locally. Restart npm start to try the new voice.')
}
main().catch((error) => {
  console.error(error.message)
  process.exitCode = 1
})

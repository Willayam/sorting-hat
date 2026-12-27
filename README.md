# The Sorting Hat

[Play in English](https://williamlarsten.com/sorting-hat/?lang=en) · [Spela på svenska](https://williamlarsten.com/sorting-hat/?lang=sv) · [Use this template](https://github.com/Willayam/sorting-hat/generate) · [Download ZIP](https://github.com/Willayam/sorting-hat/archive/refs/heads/main.zip)

I built this for a party. A 3D leather hat drops onto your head, asks you about two little adventures and chooses your house. You get a portrait to keep.

The voice is Swedish. Choose English or Swedish captions and answers. Try it without a camera to play with a fictional guest. All 89 voice clips, the hat, sound effects and face tracking models are included. **No account, API key or backend required.**

[![The floating hat in the great hall](docs/sorting-hat.jpg)](https://williamlarsten.com/sorting-hat/)

## Run your own copy

Install [Node.js](https://nodejs.org/) 22.18 or newer. Unzip the download, open a terminal in the folder containing `package.json`, then run

```sh
npm ci
npm start
```

The browser opens automatically. Choose **Try without a camera** for a quick test. Your first adventure starts with a dragon. Try **Fly** in one round and **Talk** after reloading to see how the story branches.

To start from Git instead, run `git clone https://github.com/Willayam/sorting-hat.git` and `cd sorting-hat` before the two commands above.

## Try a different voice

This is optional. Only the local voice command talks to ElevenLabs. It sends the written lines you choose. Generating speech uses credits on your account.

1. Make a copy of [.env.example](.env.example) called `.env` in the project folder. Use `cp .env.example .env` in your terminal or `copy .env.example .env` in Windows Command Prompt.
2. Open `.env` in a text editor. Set `ELEVENLABS_API_KEY` to your own key with text-to-speech access and `ELEVENLABS_VOICE_ID` to the ID of a voice you can use. Choose a voice that speaks Swedish. [ElevenLabs speech API](https://elevenlabs.io/docs/api-reference/text-to-speech/convert)
3. Stop the dev server with Ctrl+C. Run `npm run voice` to make **only the greeting**, then `npm start`. Start a round to hear it. The original clips fill in every other line.

| Command | What it does |
| --- | --- |
| `npm run voice -- --all --dry-run` | Counts the remaining lines and characters without making any requests. |
| `npm run voice -- --line dragon` | Replaces the first question. |
| `npm run voice -- --all` | Generates the full script. Run it again to resume if interrupted. |
| `npm run voice -- --reset` | Removes generated overrides and restores the included voice. |

Restart the dev server after changing the voice. Unchanged lines are cached per voice, model and text. To use your own recordings, place MP3s named after the line IDs in `src/voice/`, for example `src/voice/intro0.mp3`.

Keep `.env` private. Never use a `VITE_` prefix for the key. Git ignores the key, generated clips and local cache. Any audio in a published build is public.

## Play at an event

- Choose **Wear the hat** and allow the camera. One person stands or sits in the middle. If you have no camera or decline access, the sample guest works through the whole ceremony.
- Tap an illustration, press **1** or **2**, or use the arrow keys. Press **R** to replay a question or **Backspace** to change your last answer. **M** mutes the sound, **F** toggles fullscreen and **Esc** leaves the ceremony.
- For Swedish speech, select **Svenska** and tap **Svara med rösten** after a question. The first time, approve the optional 35 MB download and microphone access. When you see **Lyssnar…**, say the answer in your own words, or say “ett” or “två”. Tap again to cancel. The microphone closes after each answer.
- In English, **Speak** appears on browsers that provide [on-device speech recognition](https://developer.mozilla.org/en-US/docs/Web/API/SpeechRecognition/available_static). Your browser may need to download an English language pack. Say “one” or “two”, or name the choice.
- Choose **Save portrait** to download a 1200 × 1800 JPEG. **Play again** starts the next round.

Camera images, speech recognition and sorting stay on the device. The page never uploads portraits or asks for a service key. It stops the camera at the result or when you exit. If the hat cannot load, check that your browser has WebGL 2 and graphics acceleration enabled.

## Make it yours

- [Swedish stories and voice script](src/stories.ts) has eight starting adventures. Keep the question IDs stable when editing a line, then regenerate its audio. [English captions](src/language.ts) and [caption timing](src/cues.ts) follow the same IDs.
- [Sorting](src/sorting.ts) uses two answers per adventure. Matching houses finish in four questions. A split vote adds a fifth question about the two houses in play.
- [Hat animation](src/hat.ts) drives the leather folds from the audio waveform. [The stage](src/stage.ts) draws the guest, scarf and house reveal. [The portrait](src/card.ts) lays out the souvenir.
- [Camera tracking](src/vision.worker.ts) runs MediaPipe in a worker. The camera-free mode skips that download.
- [Swedish speech](src/swedish.ts) uses [KB-Whisper tiny](https://huggingface.co/KBLab/kb-whisper-tiny) on your device. [Answer matching](src/answers.ts) checks the two choices for synonyms, uncertainty and corrections. Adjust the aliases in the Swedish stories to match your questions.

## Publish a copy

Run `npm run build`, then `npm run preview` to check the build. Upload only `dist/` to a static host on HTTPS. Keep the trailing slash on the address if you host in a folder. The browser needs a secure origin to use the camera. No server credentials are needed in production.

The included `_headers` file enables faster Swedish speech on Cloudflare Pages and Netlify. On other hosts, serve the page and its workers with `Cross-Origin-Opener-Policy: same-origin` and `Cross-Origin-Embedder-Policy: require-corp` to enable multiple CPU threads. Without those headers, the model runs on one thread and may take a few seconds longer to answer.

You’re welcome to copy, adapt and test this code. This is an unofficial fan experiment. The fictional guest is generated artwork. Third-party names, characters and assets belong to their owners. Use your own artwork, voice and branding for your project. [Component credits](public/credits/Components.txt)

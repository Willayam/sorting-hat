import { FaceLandmarker, ImageSegmenter, type NormalizedLandmark } from '@mediapipe/tasks-vision'
import loader from '@mediapipe/tasks-vision/vision_wasm_module_internal.js?url'
import binary from '@mediapipe/tasks-vision/vision_wasm_module_internal.wasm?url'
import { choose, clamp, range, type Head } from './focus'
import { Profile } from './profile'

// The tracker only needs local model files. MediaPipe also schedules usage
// reports when a session lasts long enough. Restrict fetch in this dedicated
// worker, including when a copy is served without a Content Security Policy.
const fetchAsset = globalThis.fetch.bind(globalThis)
globalThis.fetch = async (input, init) => {
  const request = new Request(input, init)
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin)
    throw new TypeError('The tracker can only read local assets')
  return fetchAsset(request, { redirect: 'error' })
}

const profile = new Profile()

let face: FaceLandmarker
let segment: ImageSegmenter | undefined
const faceInput = new OffscreenCanvas(512, 512)
const faceCtx = faceInput.getContext('2d', { alpha: false })!
const maskInput = new OffscreenCanvas(256, 256)
const maskCtx = maskInput.getContext('2d', { alpha: false })!
const maskCanvas = new OffscreenCanvas(256, 256)
const maskOut = maskCanvas.getContext('2d')!
const alpha = maskOut.createImageData(256, 256)

async function setup(url: string) {
  const files = {
    wasmLoaderPath: new URL(loader, self.location.href).href,
    wasmBinaryPath: new URL(binary, self.location.href).href,
  }
  const factory = (await import(/* @vite-ignore */ files.wasmLoaderPath)).default
  const base = (name: string) => {
    // The ESM loader executes once. MediaPipe consumes the factory on each create.
    Object.assign(globalThis, { ModuleFactory: factory })
    return {
      baseOptions: { modelAssetPath: url + name, delegate: 'CPU' as const },
      runningMode: 'VIDEO' as const,
    }
  }
  face = await FaceLandmarker.createFromOptions(files, {
    ...base('face_landmarker.task'),
    numFaces: 4,
    minFaceDetectionConfidence: 0.42,
    minFacePresenceConfidence: 0.48,
    minTrackingConfidence: 0.5,
  })
  try {
    segment = await ImageSegmenter.createFromOptions(files, {
      ...base('selfie_segmenter.tflite'),
      outputCategoryMask: false,
      outputConfidenceMasks: true,
    })
  } catch (error) {
    console.warn('Background unavailable', error)
  }
  self.postMessage({ type: 'ready', cutout: !!segment })
}

function pose(p: NormalizedLandmark[], x: number, y: number, n: number): Head {
  const dist = (i: number, j: number, z = false) =>
    Math.hypot(p[i].x - p[j].x, p[i].y - p[j].y, z ? p[i].z - p[j].z : 0)
  const w = Math.max(dist(234, 454, true), dist(127, 356, true) * 0.99)
  const u = (p[33].x + p[263].x) / 2,
    v = (p[33].y + p[263].y) / 2
  const a = Math.atan2(p[263].y - p[33].y, p[263].x - p[33].x)
  const jaw = dist(152, 10, true)
  const yaw = clamp(Math.asin(clamp((p[454].z - p[234].z) / w, -1, 1)), -1.19, 1.19)
  // The eye line foreshortens in profile. The hat turns around the centre of
  // the skull, roughly six tenths of a head width behind the forehead.
  const roll = clamp(a, -0.91, 0.91) * (1 - 0.74 * range(Math.abs(yaw), 0.65, 1.16))
  const depth = 0.6 * w * range(Math.abs(yaw), 0.055, 0.32)
  const pitch = clamp(((p[1].y - v) / jaw - 0.196) * 1.25, -0.2, 0.195)
  const topX = p[10].x * 0.6 + (u + Math.sin(roll) * 0.41 * w) * 0.4 - depth * Math.sin(yaw) * Math.cos(roll)
  const topY = p[10].y * 0.6 + (v - Math.cos(roll) * 0.41 * w) * 0.4 - depth * Math.sin(yaw) * Math.sin(roll)
  return {
    x: x + n * topX,
    y: y + n * topY,
    w: n * w,
    eyes: y + n * v,
    roll,
    yaw,
    pitch,
    open: (dist(159, 145) + dist(386, 374)) / w,
    smile: dist(61, 291) / w,
  }
}

function track(frame: ImageBitmap, time: number, cutout: boolean, locked: boolean, prior?: Head) {
  const n = Math.min(frame.width, frame.height)
  const x = (frame.width - n) * 0.5,
    y = Math.max(0, (frame.height - n) * 0.34)
  faceCtx.drawImage(frame, x, y, n, n, 0, 0, 512, 512)
  const result = face.detectForVideo(faceInput, time)
  const faces = result.faceLandmarks.map((p) => pose(p, x, y, n))
  let matte: ImageBitmap | undefined
  let crop: { x: number; y: number; n: number } | undefined
  const selected = choose(faces, frame.width, frame.height, prior, locked)
  const bridge = profile.eligible(locked ? prior : undefined, time)
  if (cutout && segment && (selected || bridge)) {
    // Crop only the guest that Focus will actually display. A face on the
    // side should never displace the mask during a turn.
    let subject = selected ?? prior!
    const size = Math.min(n, Math.max(subject.w * 3.84, 0.39 * n))
    const x0 = clamp(subject.x - size / 2, 0, frame.width - size)
    const y0 = clamp(subject.y - 0.31 * size, 0, frame.height - size)
    crop = { x: x0, y: y0, n: size }
    maskCtx.drawImage(frame, x0, y0, size, size, 0, 0, 256, 256)
    segment.segmentForVideo(maskInput, time, (r) => {
      const a = r.confidenceMasks![0].getAsFloat32Array()
      if (!selected) {
        const estimate = profile.follow(a, crop!, subject)
        if (!estimate) return
        subject = estimate
        faces.unshift(estimate)
      } else if (locked) profile.measure(a, crop!, subject, time)
      for (let i = 0; i < a.length; i++) {
        const d = clamp((a[i] - 0.24) * 2.1)
        const x = (x0 + (size * (i % 256)) / 256 - subject.x) / subject.w
        const y = (y0 + (size * Math.floor(i / 256)) / 256 - subject.y) / subject.w
        const shoulder = clamp((y - 1.08) / 0.74)
        const limit = 0.78 + 0.67 * shoulder
        const side = clamp((limit + 0.19 - Math.abs(x)) / 0.28)
        const bottom = clamp((254 - Math.floor(i / 256)) / 17)
        alpha.data[4 * i + 3] = 255 * d * d * (3 - 2 * d) * side * side * (3 - 2 * side) * bottom
      }
      maskOut.putImageData(alpha, 0, 0)
      matte = maskCanvas.transferToImageBitmap()
    })
  }
  self.postMessage(
    { type: 'frame', faces, matte, frame, time, crop },
    { transfer: matte ? [frame, matte] : [frame] },
  )
}

self.onmessage = async ({ data }) => {
  try {
    if (data.url) await setup(data.url)
    else track(data.frame, data.time, data.cutout, data.locked, data.prior)
  } catch (e) {
    data.frame?.close()
    self.postMessage({ type: 'error', message: String(e) })
  }
}

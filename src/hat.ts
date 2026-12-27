import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import type { Speech } from './sound'
import { clamp, mix } from './focus'

const { sin, min, max } = Math
export type Attitude = 'idle' | 'landing' | 'story' | 'listen' | 'thinking' | 'announce' | 'pose'

export class Hat {
  scene = new T.Scene()
  camera = new T.OrthographicCamera(-2.6, 2.6, 3.15, -1.05, 0.1, 18)
  renderer: T.WebGLRenderer
  private model!: T.Object3D
  private crown!: T.Mesh
  private front!: T.Object3D
  private tails!: T.Object3D
  private rimLight = new T.DirectionalLight('#b7cfff', 3.65)
  private houseLight = new T.Color()
  get canvas() {
    return this.renderer.domElement
  }
  private last = 0
  private mouth = 0
  private purse = 0
  private emphasis = 0
  private weighing = 0
  private attention = 0
  private thought = 0
  private lift = 0
  private bend = 0
  private velocity = 0
  private previous = 0
  private nextBlink = 1.8
  private blinkAt = -4
  private reduced = matchMedia('(prefers-reduced-motion: reduce)').matches

  constructor() {
    this.renderer = new T.WebGLRenderer({
      alpha: true,
      antialias: true,
      premultipliedAlpha: true,
      powerPreference: 'high-performance',
    })
    this.renderer.setSize(832, 672, false)
    this.renderer.setClearColor(0, 0)
    this.camera.position.z = 9
    this.renderer.toneMapping = T.ACESFilmicToneMapping
    this.renderer.toneMappingExposure = 1.07
    this.scene.add(new T.HemisphereLight(0xffdecc, 0x725b49, 0.34))
    const light = (color: string, strength: number, x: number, y: number, z: number) => {
      const lamp = new T.DirectionalLight(color, strength)
      lamp.position.set(x, y, z)
      this.scene.add(lamp)
    }
    light('#ffebcf', 2.11, -4, 6, 2.2)
    light('#ffeddb', 0.51, 4, 0.9, 3)
    light('#f5bb85', 0.45, -0.67, -4, 1)
    this.rimLight.position.set(4, 4, -3)
    this.scene.add(this.rimLight)
    light('#ffce8b', 2.95, -4, 0.6, -3)
  }

  async load() {
    const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
    const { scene } = await loader.loadAsync('art/sorteringshatten.glb')
    const room = new RoomEnvironment()
    const pmrem = new T.PMREMGenerator(this.renderer)
    this.scene.environment = pmrem.fromScene(room, 0.05).texture
    this.scene.environmentIntensity = 0.23
    room.dispose()
    pmrem.dispose()
    scene.traverse((o) => {
      if (o instanceof T.Mesh) {
        const m = o.material as T.MeshStandardMaterial
        if (m.map) m.map.anisotropy = 4
        if (m.normalMap) m.normalMap.anisotropy = 4
      }
    })
    this.model = scene.getObjectByName('Hat')!
    this.front = scene.getObjectByName('Front')!
    this.tails = scene.getObjectByName('Tails')!
    this.crown = scene.getObjectByName('Crown') as T.Mesh
    const stitches = scene.getObjectByName('Repairs') as T.Mesh
    stitches.morphTargetInfluences = this.crown.morphTargetInfluences
    this.scene.add(scene)
    await this.renderer.compileAsync(this.scene, this.camera)
  }

  // The two leather tabs are rendered *behind* the segmented performer.
  // It lets the guest turn their head without a tab passing across the face.
  lining(t: number, drop: number, pitch: number, yaw: number, roll: number) {
    this.model.rotation.set(pitch, yaw, roll, 'ZXY')
    this.model.scale.y = 1
    this.tails.scale.y = max(0.03, drop)
    this.tails.rotation.z = (this.reduced ? 0 : 0.021 * sin(t * 2.7)) + 0.07 * roll
    this.layer(true)
  }

  layer(behind: boolean) {
    this.front.visible = !behind
    this.tails.visible = behind
    this.camera.position.y = behind ? -1.85 : 0
    this.renderer.render(this.scene, this.camera)
    return this.canvas
  }

  draw(t: number, mood: Attitude, speech: Speech, pitch: number, yaw: number, roll: number, color?: string) {
    const weights = this.crown.morphTargetInfluences!
    const names = this.crown.morphTargetDictionary!
    const dt = min(0.05, max(0.001, t - this.last))
    this.last = t
    const ease = (rate: number) => 1 - Math.exp(-rate * dt)
    this.mouth = mix(this.mouth, speech.open, ease(speech.open > this.mouth ? 51 : 29))
    this.purse = mix(this.purse, speech.round, ease(26))
    this.emphasis = mix(this.emphasis, speech.open, ease(speech.open > this.emphasis ? 12 : 5))
    this.weighing = mood === 'thinking' ? this.weighing + dt : 0
    this.attention = mix(this.attention, mood === 'listen' ? 1 : 0, ease(4))
    this.thought = mix(this.thought, mood === 'thinking' ? 1 : 0, ease(3.6))
    this.lift = mix(this.lift, mood === 'announce' || mood === 'pose' ? 1 : 0, ease(4.5))
    const still = this.reduced ? 0 : 1
    const idle = mood === 'idle' ? still : 0
    const speaking = this.mouth,
      thinking = this.thought,
      listening = this.attention
    const weigh = thinking * still * sin(this.weighing * 2.85)
    const z = roll + idle * (sin(0.97 * t) * 0.049 - 0.03)
    const x = pitch + idle * (0.04 * sin(0.97 * t)) - 0.012
    const y = yaw + idle * (0.23 * sin(0.74 * t) + 0.06 * sin(1.33 * t))
    this.model.rotation.set(x, y, z, 'ZXY')
    this.model.scale.y =
      1 + still * (0.008 * sin(2 * t) + 0.022 * this.emphasis + 0.025 * this.lift - 0.016 * thinking)
    // The light tip trails changes of direction at the base.
    const delta = clamp(z - this.previous, -0.32, 0.32)
    this.previous = z
    this.velocity += dt * (-39 * this.bend - 5.3 * this.velocity) - delta * 8.5
    this.bend = clamp(this.bend + this.velocity * dt, -0.83, 0.83)
    if (t > this.nextBlink) {
      this.blinkAt = t
      this.nextBlink = t + 1.9 + Math.random() * 3.05
    }
    const blink = still * max(0, 1 - Math.abs(t - this.blinkAt - 0.11) / 0.122)
    const brow = still * (sin(1.61 * t) * 0.089 + 0.057 * sin(t * 2.94))
    weights[names.Speak] = clamp(speaking * 1.14)
    weights[names.Round] = this.purse
    weights[names.Smile] =
      0.09 + 0.39 * listening + 0.897 * this.lift + 0.22 * this.emphasis - 0.23 * thinking
    weights[names.Left] =
      0.038 +
      0.38 * this.emphasis +
      listening * 0.84 +
      thinking * 0.14 +
      brow -
      blink * 0.58 +
      0.25 * this.lift +
      0.39 * weigh
    weights[names.Right] =
      0.041 +
      0.37 * this.emphasis +
      listening * 0.052 +
      thinking * 0.33 -
      brow -
      blink * 0.6 +
      0.205 * this.lift -
      0.51 * weigh
    weights[names.Bend] =
      still *
      (0.46 * listening -
        0.16 * thinking -
        0.58 * weigh +
        0.23 * this.emphasis +
        0.127 * sin(1.65 * t) +
        this.bend)
    weights[names.Nod] =
      0.58 * thinking +
      0.62 * listening -
      0.22 * this.lift +
      still * (0.079 + 0.098 * sin(1.4 * t) + this.emphasis * 0.28 + 0.24 * weigh)
    this.rimLight.color.lerp(this.houseLight.set(color || '#b7cfff'), ease(3.78))
    this.rimLight.intensity = 2.78 + 3.89 * this.lift
    this.layer(false)
  }
}

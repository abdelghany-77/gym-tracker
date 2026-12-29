/**
 * TalktoFit Interactive 360° Three.js Exercise Player (MIT License).
 * Adapted from https://github.com/cihataykas/talktofit-3d-exercises
 * Enhanced with software-WebGL pacing, RoomEnvironment PBR reflections,
 * instant Front/Side/Back/3-4 camera presets, and full listener cleanup.
 */
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { Library, sharedTalktoFitLibrary } from "./asset";
import { paintMuscles, paintSpot } from "./paint";
import { Skin } from "./skin";

const FOV = 6;
const GOOD = 0x34d399;
const BAD = 0xf43f5e;
const STEEL = [0xd4dcde, 0xbac1c2];

const ease = (t) => t * t * (3 - 2 * t);
const prefersReducedMotion = () =>
  typeof window !== "undefined" &&
  window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

let cachedIsSoftwareGl = null;
function detectSoftwareGl() {
  if (cachedIsSoftwareGl !== null) return cachedIsSoftwareGl;
  if (typeof document === "undefined") {
    cachedIsSoftwareGl = true;
    return true;
  }
  try {
    const gl = document.createElement("canvas").getContext("webgl2");
    if (!gl) {
      cachedIsSoftwareGl = true;
      return true;
    }
    const ext = gl.getExtension("WEBGL_debug_renderer_info");
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || "");
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    cachedIsSoftwareGl =
      /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    cachedIsSoftwareGl = true;
  }
  return cachedIsSoftwareGl;
}

const _up = new THREE.Vector3(0, 1, 0);
const _head = new THREE.Vector3();
const _tail = new THREE.Vector3();
const _rayOrigin = new THREE.Vector2();
const _triA = new THREE.Vector3();
const _triB = new THREE.Vector3();
const _triC = new THREE.Vector3();
const _triHit = new THREE.Vector3();

export function buildEquipment(asset) {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute(
    "position",
    new THREE.BufferAttribute(asset.floats("positions"), 3),
  );
  geometry.setAttribute(
    "normal",
    new THREE.BufferAttribute(asset.floats("normals"), 3),
  );
  geometry.setIndex(
    new THREE.BufferAttribute(asset.array("indices", Uint16Array), 1),
  );
  let start = 0;
  const materials = asset.header.colors.map((color, i) => {
    geometry.addGroup(start, asset.header.counts[i], i);
    start += asset.header.counts[i];
    const isSteel = STEEL.includes(color);
    return new THREE.MeshStandardMaterial({
      color,
      roughness: isSteel ? 0.35 : 0.62,
      metalness: isSteel ? 0.65 : 0.05,
      side: THREE.DoubleSide,
    });
  });
  return new THREE.Mesh(geometry, materials);
}

export function buildPrimitive([shape, width, depth, color]) {
  const geometry =
    shape === 0
      ? new THREE.CylinderGeometry(0.5, 0.5, 1, 24)
      : shape === 1
        ? new THREE.BoxGeometry()
        : new THREE.SphereGeometry(0.5, 24, 16);
  const isSteel = STEEL.includes(color);
  const mesh = new THREE.Mesh(
    geometry,
    new THREE.MeshStandardMaterial({
      color,
      roughness: isSteel ? 0.35 : 0.72,
      metalness: isSteel ? 0.55 : 0.04,
    }),
  );
  mesh.scale.set(width, 1, depth);
  return mesh;
}

export function stretchPart(mesh, ends, at) {
  _tail.set(ends[at], ends[at + 1], ends[at + 2]);
  _head.set(ends[at + 3], ends[at + 4], ends[at + 5]);
  const length = _tail.distanceTo(_head);
  mesh.visible = length > 0.0001;
  if (!mesh.visible) return;
  mesh.position.lerpVectors(_tail, _head, 0.5);
  mesh.scale.y = length;
  mesh.quaternion.setFromUnitVectors(_up, _head.sub(_tail).divideScalar(length));
}

export function placePart(mesh, at, i) {
  mesh.position.set(at[i], at[i + 1], at[i + 2]);
  mesh.quaternion.set(at[i + 3], at[i + 4], at[i + 5], at[i + 6]).normalize();
}

export function buildFloorShadow(spots) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 512;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    for (const [x, z, radius, opacity] of spots) {
      const [cx, cy, r] = [(x + 1.25) * 204.8, (z + 1.25) * 204.8, radius * 204.8];
      const fade = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
      fade.addColorStop(0, `rgba(0, 0, 0, ${opacity})`);
      fade.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = fade;
      ctx.fillRect(0, 0, 512, 512);
    }
  }
  const map = new THREE.CanvasTexture(canvas);
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(2.5, 2.5),
    new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false }),
  );
  mesh.rotation.x = -Math.PI / 2;
  return mesh;
}

export class ExercisePlayer {
  constructor(canvas, options = {}) {
    this.canvas = canvas;
    this.options = options;
    this.library = options.data
      ? new Library(options.data)
      : sharedTalktoFitLibrary;
    this.isSoftwareGl = detectSoftwareGl();

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 200);
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: !this.isSoftwareGl,
      alpha: true,
      powerPreference: "high-performance",
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 0.96;
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(2, window.devicePixelRatio || 1),
    );

    // Procedural studio reflections for metallic barbells & dumbbells
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.envTarget = pmrem.fromScene(new RoomEnvironment(), 0.04);
    this.scene.environment = this.envTarget.texture;
    pmrem.dispose();

    this.paint = {
      tint: { value: new THREE.Color() },
      bias: { value: 0 },
      gain: { value: 0 },
      most: { value: 0 },
    };
    this.accent = new THREE.Color();
    this.skins = new Map();
    this.loaded = null;
    this.request = null;
    this.raf = 0;
    this.timerId = 0;
    this.disposed = false;
    this.last = 0;
    this.clock = 0;
    this.running = !prefersReducedMotion();
    this.weights = { good: 1 };
    this.change = null;
    this.move = null;
    this.home = null;
    this.opacity = [];
    this.muscle = 0;
    this.mistake = null;
    this.wrong = false;
    this.speed = 1;

    this.setColors(options.accent ?? 0xf43f5e, options.background ?? null);

    // 3-point balanced studio rig tuned for crisp anatomical muscle shading on dark stage
    this.scene.add(new THREE.HemisphereLight(0xf8fafc, 0x334155, 0.85));
    for (const [strength, x, y, z] of [
      [1.45, -2.5, 5, 3.5],
      [0.68, 2.2, 2.2, -3],
      [0.35, 1.2, -0.5, 2.2],
    ]) {
      const light = new THREE.DirectionalLight(0xffffff, strength);
      light.position.set(x, y, z);
      this.scene.add(light);
    }

    this.controls = new OrbitControls(this.camera, canvas);
    this.controls.enablePan = false;
    this.controls.enableDamping = !this.isSoftwareGl;
    this.controls.dampingFactor = 0.08;
    this.controls.autoRotateSpeed = 0.85;
    this.controls.addEventListener("start", () => {
      this.move = null;
      this.controls.autoRotate = false;
    });
    this.controls.addEventListener("change", () => this.wake());

    this.size = new ResizeObserver(() => this.resize());
    this.size.observe(canvas);

    this._down = [0, 0];
    this._onPointerDown = (e) => {
      this._down = [e.clientX, e.clientY];
    };
    this._onPointerUp = (e) => {
      if (Math.hypot(e.clientX - this._down[0], e.clientY - this._down[1]) < 5) {
        this.pick(e);
      }
    };
    canvas.addEventListener("pointerdown", this._onPointerDown);
    canvas.addEventListener("pointerup", this._onPointerUp);
  }

  get playing() {
    return this.running;
  }

  get frame() {
    return Math.floor(this.clock);
  }

  get frames() {
    return this.loaded?.skin.frames ?? 0;
  }

  get fps() {
    return this.loaded?.skin.clip.header.fps ?? 30;
  }

  async load(id, sex = "male", opacity = []) {
    this.request?.abort();
    const request = (this.request = new AbortController());
    const clip = await this.library.clip(id, sex, request.signal);
    const { rig, prop, stationary, pieces = [], rigid = [] } = clip.header;
    const machineNames = [...pieces.map(([name]) => name), ...rigid];
    const [bones, moving, fixed, texture, ...machine] = await Promise.all([
      this.library.rig(rig),
      prop ? this.library.equipment(prop) : null,
      stationary ? this.library.equipment(stationary) : null,
      this.texture(sex),
      ...machineNames.map((name) => this.library.equipment(name)),
    ]);
    if (request.signal.aborted || this.disposed) return false;

    const skin = new Skin(clip, bones);
    this.clear();

    const group = new THREE.Group();
    const body = new THREE.BufferGeometry();
    const count = skin.weld.length;
    for (const [name, size] of [
      ["position", 3],
      ["normal", 3],
      ["paint", 1],
    ]) {
      body.setAttribute(
        name,
        new THREE.BufferAttribute(new Float32Array(count * size), size),
      );
    }
    body.setAttribute(
      "uv",
      new THREE.BufferAttribute(bones.array("uv", Uint16Array), 2, true),
    );
    body.setIndex(new THREE.BufferAttribute(skin.indices, 1));

    const figure = new THREE.Mesh(body, this.skinMaterial(texture));
    figure.frustumCulled = false;
    group.add(figure);

    if (fixed) group.add(buildEquipment(fixed));

    const turning = [];
    machine.forEach((asset, i) => {
      if (!asset) return;
      const mesh = buildEquipment(asset);
      if (i < pieces.length) placePart(mesh, pieces[i], 1);
      else turning.push(mesh);
      group.add(mesh);
    });

    const props = [];
    if (moving) {
      const mesh = buildEquipment(moving);
      const joints = skin.propJoints.length ? skin.propJoints : [null];
      joints.forEach((joint, i) => props.push([joint, i ? mesh.clone() : mesh]));
      group.add(...props.map(([, object]) => object));
    }

    const parts = [];
    for (const part of clip.header.parts ?? []) {
      const mesh = buildPrimitive(part);
      group.add(mesh);
      if (part.length === 4) parts.push(mesh);
      else stretchPart(mesh, part, 4);
    }

    if (clip.header.shadows) group.add(buildFloorShadow(clip.header.shadows));

    this.scene.add(group);
    this.loaded = { skin, group, body, props, parts, rigid: turning };
    this.clock = 0;
    this.last = 0;
    this.weights = { good: 1 };
    this.change = this.move = this.mistake = null;
    this.wrong = false;
    this.muscle = 0;
    this.opacity = opacity.map((o) => 0.8 * o);

    // Resize first so camera aspect matches current canvas container
    this.resize(false);
    this.home = this.view(clip.header.camera);
    this.controls.autoRotate = !prefersReducedMotion() && !this.isSoftwareGl;
    this.look(this.home);
    this.draw();
    this.repaint();
    this.wake();
    return true;
  }

  play() {
    this.running = true;
    this.wake();
  }

  pause() {
    this.running = false;
    this.wake();
  }

  seek(frame) {
    if (!this.frames) return;
    this.clock =
      ((Math.round(frame) % this.frames) + this.frames) % this.frames;
    this.draw();
    this.wake();
  }

  select(muscle) {
    this.muscle = muscle;
    this.repaint();
    this.wake();
  }

  /** Instant camera presets ("iso" | "front" | "side" | "back") around the exercise */
  setAnglePreset(preset) {
    if (!this.home) return;
    this.controls.autoRotate = false;
    if (preset === "iso" || preset === "reset") {
      this.go({
        target: this.home.target.clone(),
        from: this.home.from.clone(),
        distance: this.home.distance,
      });
      this.wake();
      return;
    }
    const dir =
      preset === "front"
        ? new THREE.Vector3(0, 0.14, 1).normalize()
        : preset === "side"
          ? new THREE.Vector3(1, 0.14, 0.08).normalize()
          : new THREE.Vector3(0, 0.16, -1).normalize();
    this.go({
      target: this.home.target.clone(),
      from: dir,
      distance: this.home.distance,
    });
    this.wake();
  }

  compare(mistake, wrong = true) {
    if (!this.loaded) return;
    const place = mistake?.region !== this.mistake?.region;
    this.mistake = mistake;
    this.wrong = Boolean(mistake) && wrong;
    const to = this.wrong ? mistake.id : "good";
    if (prefersReducedMotion()) {
      this.change = null;
      this.weights = { [to]: 1 };
      this.draw();
    } else if (this.weights[to] !== 1) {
      this.change = { from: { ...this.weights }, to, time: 0 };
    } else {
      this.change = null;
    }
    if (place) {
      const guide =
        mistake && this.loaded.skin.clip.header.guides?.[mistake.region];
      const view = guide ? this.view(guide) : this.home;
      if (view) this.go(view);
    }
    this.repaint();
    this.wake();
  }

  setColors(accent, background) {
    this.accent.set(accent);
    this.scene.background =
      background === null ? null : new THREE.Color(background);
    this.repaint();
    this.wake();
  }

  dispose() {
    this.disposed = true;
    this.request?.abort();
    cancelAnimationFrame(this.raf);
    clearTimeout(this.timerId);
    this.raf = 0;
    this.timerId = 0;
    this.size.disconnect();
    this.canvas.removeEventListener("pointerdown", this._onPointerDown);
    this.canvas.removeEventListener("pointerup", this._onPointerUp);
    this.controls.dispose();
    this.clear();
    this.envTarget?.dispose();
    for (const skin of this.skins.values()) {
      void skin.then((t) => t.dispose()).catch(() => {});
    }
    this.renderer.dispose();
  }

  clear() {
    if (!this.loaded) return;
    this.scene.remove(this.loaded.group);
    this.loaded.group.traverse((object) => {
      if (!(object instanceof THREE.Mesh)) return;
      object.geometry.dispose();
      for (const material of [object.material].flat()) {
        if (material instanceof THREE.MeshBasicMaterial) material.map?.dispose();
        material.dispose();
      }
    });
    this.loaded = null;
  }

  texture(sex) {
    let skin = this.skins.get(sex);
    if (!skin) {
      const loader = new THREE.TextureLoader();
      loader.setCrossOrigin("anonymous");
      skin = this.library
        .skinBlobUrl(sex)
        .then(async (blobUrl) => {
          try {
            const texture = await loader.loadAsync(blobUrl);
            texture.colorSpace = THREE.SRGBColorSpace;
            texture.flipY = false;
            texture.needsUpdate = true;
            texture.anisotropy = Math.min(
              4,
              this.renderer.capabilities.getMaxAnisotropy(),
            );
            return texture;
          } finally {
            URL.revokeObjectURL(blobUrl);
          }
        })
        .catch((err) => {
          this.skins.delete(sex);
          throw err;
        });
      this.skins.set(sex, skin);
    }
    return skin;
  }

  skinMaterial(map) {
    const material = new THREE.MeshStandardMaterial({
      map,
      color: 0xaab7c7,
      roughness: 0.72,
      metalness: 0.02,
      envMapIntensity: 0.32,
      side: THREE.DoubleSide,
    });
    material.onBeforeCompile = (shader) => {
      for (const [name, uniform] of Object.entries(this.paint)) {
        shader.uniforms["paint_" + name] = uniform;
      }
      shader.vertexShader = shader.vertexShader
        .replace(
          "#include <common>",
          "#include <common>\nattribute float paint;\nvarying float vPaint;",
        )
        .replace("#include <begin_vertex>", "#include <begin_vertex>\nvPaint = paint;");
      shader.fragmentShader = shader.fragmentShader
        .replace(
          "#include <common>",
          "#include <common>\nvarying float vPaint;\nuniform vec3 paint_tint;\nuniform float paint_bias, paint_gain, paint_most;",
        )
        .replace(
          "#include <map_fragment>",
          `#include <map_fragment>
          float mark = smoothstep(0.0, 1.0, clamp(paint_bias + vPaint * paint_gain, 0.0, 1.0));
          diffuseColor.rgb = mix(diffuseColor.rgb, paint_tint, paint_most * mark);`,
        );
    };
    return material;
  }

  repaint() {
    if (!this.loaded) return;
    const { skin, body } = this.loaded;
    const radius =
      this.mistake &&
      skin.clip.header.guides?.[this.mistake.region]?.radius;
    const spot =
      this.mistake && radius
        ? paintSpot(skin, this.mistake.region, radius)
        : null;
    const weights = spot ?? paintMuscles(skin, this.opacity, this.muscle);
    const { tint, bias, gain, most } = this.paint;
    if (spot) {
      tint.value.set(this.wrong ? BAD : GOOD);
      most.value = 0.9;
      bias.value = 0;
      gain.value = 1.2;
    } else {
      tint.value.copy(this.accent);
      most.value = 0.92;
      bias.value = 0.04;
      gain.value = 1.25;
    }
    const paint = body.getAttribute("paint");
    skin.weld.forEach((id, i) => paint.setX(i, weights[id]));
    paint.needsUpdate = true;
  }

  draw() {
    if (!this.loaded) return;
    const { skin, body, props, parts, rigid } = this.loaded;
    skin.pose(this.frame, this.weights);
    const position = body.getAttribute("position").array;
    const normal = body.getAttribute("normal").array;
    for (let i = 0; i < skin.weld.length; i++) {
      const k = 3 * skin.weld[i];
      for (let c = 0; c < 3; c++) {
        position[3 * i + c] = skin.points[k + c];
        normal[3 * i + c] = skin.normals[k + c];
      }
    }
    body.getAttribute("position").needsUpdate = true;
    body.getAttribute("normal").needsUpdate = true;
    for (const [joint, object] of props) {
      if (joint === null) object.position.copy(skin.bar);
      else skin.hold(joint, object.position, object.quaternion);
    }
    parts.forEach((part, i) => stretchPart(part, skin.ends, 6 * i));
    rigid.forEach((part, i) => placePart(part, skin.places, 7 * i));
    this.options.onFrame?.(this.frame);
  }

  afterDraw(cb) {
    if (this.disposed) return;
    const gl = this.renderer.getContext();
    if (typeof gl?.fenceSync !== "function") {
      this.timerId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.timerId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.timerId = window.setTimeout(cb, 80);
      }
    };
    this.timerId = window.setTimeout(poll, 5);
  }

  wake() {
    if (this.disposed || this.raf || this.timerId) return;
    this.raf = requestAnimationFrame((time) => this.tick(time));
  }

  tick(time) {
    this.raf = 0;
    this.timerId = 0;
    if (this.disposed) return;

    const dt = Math.min(1 / 12, this.last ? (time - this.last) / 1000 : 0);
    this.last = time;
    let stale = false;

    if (this.loaded) {
      if (this.change) {
        const change = this.change;
        change.time += dt;
        const t = Math.min(1, change.time / 0.6);
        this.weights = Object.fromEntries(
          Object.entries(change.from).map(([k, w]) => [k, w * (1 - ease(t))]),
        );
        this.weights[change.to] = (this.weights[change.to] ?? 0) + ease(t);
        if (t === 1) {
          this.weights = { [change.to]: 1 };
          this.change = null;
        }
        stale = true;
      }

      if (this.move) {
        const move = this.move;
        move.time += dt;
        const t = ease(Math.min(1, move.time / 0.44));
        this.look({
          target: move.from.target.clone().lerp(move.to.target, t),
          from: move.from.from.clone().lerp(move.to.from, t).normalize(),
          distance:
            move.from.distance + (move.to.distance - move.from.distance) * t,
        });
        if (t === 1) this.move = null;
      }

      if (this.running) {
        const before = this.frame;
        const rush = this.loaded.skin.rushes ? (this.weights.tempo ?? 0) : 0;
        this.clock =
          (this.clock + dt * this.fps * this.speed * (1 + rush)) % this.frames;
        stale ||= before !== this.frame;
      }

      if (stale) this.draw();
      if (this.running && !this.mistake && !this.move) {
        this.controls.update(dt);
      }
    }

    this.renderer.render(this.scene, this.camera);

    const needsNext =
      this.loaded && (this.running || this.change || this.move);
    if (needsNext) {
      if (this.isSoftwareGl) {
        this.afterDraw(() => this.tick(performance.now()));
      } else {
        this.wake();
      }
    } else {
      this.last = 0;
    }
  }

  view({ center, from, height, width }) {
    const tall = Math.max(height, width / this.camera.aspect) * 0.88;
    return {
      target: new THREE.Vector3(...center),
      from: new THREE.Vector3(...from).normalize(),
      distance: tall / (2 * Math.tan(THREE.MathUtils.degToRad(FOV / 2))),
    };
  }

  look({ target, from, distance }) {
    this.controls.target.copy(target);
    this.camera.position.copy(target).addScaledVector(from, distance);
    this.camera.lookAt(target);
  }

  go(to) {
    if (prefersReducedMotion()) return this.look(to);
    const from = this.camera.position.clone().sub(this.controls.target);
    const distance = from.length();
    this.move = {
      from: {
        target: this.controls.target.clone(),
        from: from.normalize(),
        distance,
      },
      to,
      time: 0,
    };
  }

  resize(shouldWake = true) {
    const { clientWidth, clientHeight } = this.canvas;
    if (!clientWidth || !clientHeight) return;
    this.renderer.setSize(clientWidth, clientHeight, false);
    this.camera.aspect = clientWidth / clientHeight;
    this.camera.updateProjectionMatrix();
    const header = this.loaded?.skin.clip.header;
    if (header) {
      this.home = this.view(header.camera);
      const guide = this.mistake && header.guides?.[this.mistake.region];
      this.move = null;
      this.look(guide ? this.view(guide) : this.home);
    }
    if (shouldWake) this.wake();
  }

  pick(event) {
    if (!this.loaded || !this.options.onMuscle) return;
    const box = this.canvas.getBoundingClientRect();
    const ray = new THREE.Raycaster();
    _rayOrigin.set(
      ((event.clientX - box.left) / box.width) * 2 - 1,
      1 - ((event.clientY - box.top) / box.height) * 2,
    );
    ray.setFromCamera(_rayOrigin, this.camera);
    const { points, triangles, clip } = this.loaded.skin;
    let nearest = Infinity;
    let muscle = 0;
    let start = 0;
    clip.header.counts.forEach((size, group) => {
      for (let i = start; i < start + size; i += 3) {
        _triA.fromArray(points, 3 * triangles[i]);
        _triB.fromArray(points, 3 * triangles[i + 1]);
        _triC.fromArray(points, 3 * triangles[i + 2]);
        if (!ray.ray.intersectTriangle(_triA, _triB, _triC, false, _triHit)) {
          continue;
        }
        const distance = _triHit.distanceTo(ray.ray.origin);
        if (distance < nearest) {
          nearest = distance;
          muscle = group;
        }
      }
      start += size;
    });
    this.options.onMuscle(muscle);
  }
}

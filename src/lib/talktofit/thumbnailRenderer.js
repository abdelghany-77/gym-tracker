/**
 * Shared single-context offscreen WebGL snapshot engine for TalktoFit 3D exercises.
 * Renders authentic 3D thumbnails (athlete + benches/machines/barbells + highlighted muscles)
 * using ONE WebGL context for the entire app and caches every rendered WebP/PNG permanently
 * in Cache Storage (`talktofit-3d-thumbs-v1`) for instant offline display.
 */
import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { sharedTalktoFitLibrary } from "./asset";
import { paintMuscles } from "./paint";
import { Skin } from "./skin";
import {
  buildEquipment,
  buildPrimitive,
  stretchPart,
  placePart,
  buildFloorShadow,
} from "./player";

export const TALKTOFIT_THUMB_CACHE_NAME = "talktofit-3d-thumbs-v1";

const THUMB_WIDTH = 448;
const THUMB_HEIGHT = 280;
const THUMB_FOV = 6;
const ACCENT_COLOR = 0xe11d48;

const memoryUrls = new Map();
const inFlight = new Map();
const queue = [];
let draining = false;
let engine = null;
let webglDisabled = false;

function thumbCacheUrl(talktofitId, sex) {
  return `https://talktofit-thumbs.local/v1/${encodeURIComponent(talktofitId)}-${sex}.webp`;
}

function canOpenCaches() {
  return typeof caches !== "undefined" && typeof caches.open === "function";
}

function canRunWebGL() {
  if (webglDisabled) return false;
  if (typeof window === "undefined" || typeof document === "undefined") {
    return false;
  }
  try {
    const testCanvas = document.createElement("canvas");
    const gl =
      testCanvas.getContext("webgl2") ||
      testCanvas.getContext("webgl") ||
      testCanvas.getContext("experimental-webgl");
    if (!gl) {
      webglDisabled = true;
      return false;
    }
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    return true;
  } catch {
    webglDisabled = true;
    return false;
  }
}

export function canRender3DThumbnails() {
  return canRunWebGL();
}

function getOrCreateEngine() {
  if (engine) return engine;
  if (!canRunWebGL()) return null;

  const canvas = document.createElement("canvas");
  canvas.width = THUMB_WIDTH;
  canvas.height = THUMB_HEIGHT;

  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
    preserveDrawingBuffer: true,
    powerPreference: "high-performance",
  });
  renderer.setSize(THUMB_WIDTH, THUMB_HEIGHT, false);
  renderer.setPixelRatio(1);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.98;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(
    THUMB_FOV,
    THUMB_WIDTH / THUMB_HEIGHT,
    0.1,
    200,
  );

  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTarget = pmrem.fromScene(new RoomEnvironment(), 0.04);
  scene.environment = envTarget.texture;
  pmrem.dispose();

  // Balanced 3-point studio lighting matching the live 3D player
  scene.add(new THREE.HemisphereLight(0xf8fafc, 0x334155, 0.88));
  for (const [strength, x, y, z] of [
    [1.48, -2.5, 5, 3.5],
    [0.7, 2.2, 2.2, -3],
    [0.36, 1.2, -0.5, 2.2],
  ]) {
    const light = new THREE.DirectionalLight(0xffffff, strength);
    light.position.set(x, y, z);
    scene.add(light);
  }

  const paintUniforms = {
    tint: { value: new THREE.Color(ACCENT_COLOR) },
    bias: { value: 0.04 },
    gain: { value: 1.25 },
    most: { value: 0.92 },
  };

  const skins = new Map();

  const onContextLost = (e) => {
    e.preventDefault();
    engine = null;
  };
  canvas.addEventListener("webglcontextlost", onContextLost);

  engine = {
    canvas,
    renderer,
    scene,
    camera,
    envTarget,
    paintUniforms,
    skins,
    getSkinTexture(sex) {
      let pending = skins.get(sex);
      if (!pending) {
        const loader = new THREE.TextureLoader();
        loader.setCrossOrigin("anonymous");
        pending = sharedTalktoFitLibrary
          .skinBlobUrl(sex)
          .then(async (blobUrl) => {
            try {
              const tex = await loader.loadAsync(blobUrl);
              tex.colorSpace = THREE.SRGBColorSpace;
              tex.flipY = false;
              tex.needsUpdate = true;
              return tex;
            } finally {
              URL.revokeObjectURL(blobUrl);
            }
          })
          .catch((err) => {
            skins.delete(sex);
            throw err;
          });
        skins.set(sex, pending);
      }
      return pending;
    },
    createSkinMaterial(map) {
      const material = new THREE.MeshStandardMaterial({
        map,
        color: 0xaab7c7,
        roughness: 0.72,
        metalness: 0.02,
        envMapIntensity: 0.32,
        side: THREE.DoubleSide,
      });
      material.onBeforeCompile = (shader) => {
        for (const [name, uniform] of Object.entries(paintUniforms)) {
          shader.uniforms["paint_" + name] = uniform;
        }
        shader.vertexShader = shader.vertexShader
          .replace(
            "#include <common>",
            "#include <common>\nattribute float paint;\nvarying float vPaint;",
          )
          .replace(
            "#include <begin_vertex>",
            "#include <begin_vertex>\nvPaint = paint;",
          );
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
    },
  };

  return engine;
}

/** Pick an iconic mid-action frame near peak contraction so each exercise is immediately recognizable. */
function pickActionFrame(skin) {
  const depth = skin.depth;
  if (!depth || depth.length < 2) return 0;
  let maxVal = -Infinity;
  let maxIdx = 0;
  for (let i = 0; i < depth.length; i++) {
    if (depth[i] > maxVal) {
      maxVal = depth[i];
      maxIdx = i;
    }
  }
  // 70% toward peak depth shows clear dynamic execution (e.g., mid-press / mid-curl / bottom of squat)
  return Math.max(0, Math.min(depth.length - 1, Math.round(maxIdx * 0.72)));
}

function canvasToBlob(canvas) {
  return new Promise((resolve) => {
    canvas.toBlob(
      (webpBlob) => {
        if (webpBlob && webpBlob.size > 0) {
          resolve(webpBlob);
          return;
        }
        canvas.toBlob((pngBlob) => resolve(pngBlob), "image/png");
      },
      "image/webp",
      0.86,
    );
  });
}

async function renderOneSnapshot(talktofitId, sex, opacityValues) {
  const eng = getOrCreateEngine();
  if (!eng) return null;

  const clip = await sharedTalktoFitLibrary.clip(talktofitId, sex);
  const { rig, prop, stationary, pieces = [], rigid = [] } = clip.header;
  const machineNames = [...pieces.map(([name]) => name), ...rigid];

  const [bones, moving, fixed, texture, ...machine] = await Promise.all([
    sharedTalktoFitLibrary.rig(rig),
    prop ? sharedTalktoFitLibrary.equipment(prop) : null,
    stationary ? sharedTalktoFitLibrary.equipment(stationary) : null,
    eng.getSkinTexture(sex),
    ...machineNames.map((name) => sharedTalktoFitLibrary.equipment(name)),
  ]);

  const skin = new Skin(clip, bones);
  const frame = pickActionFrame(skin);
  skin.pose(frame, { good: 1 });

  const group = new THREE.Group();
  const body = new THREE.BufferGeometry();
  const count = skin.weld.length;
  const positions = new Float32Array(count * 3);
  const normals = new Float32Array(count * 3);
  const paintArr = new Float32Array(count);

  const weights = paintMuscles(
    skin,
    opacityValues.map((o) => 0.8 * o),
    0,
  );
  for (let i = 0; i < count; i++) {
    const id = skin.weld[i];
    const k = 3 * id;
    positions[3 * i] = skin.points[k];
    positions[3 * i + 1] = skin.points[k + 1];
    positions[3 * i + 2] = skin.points[k + 2];
    normals[3 * i] = skin.normals[k];
    normals[3 * i + 1] = skin.normals[k + 1];
    normals[3 * i + 2] = skin.normals[k + 2];
    paintArr[i] = weights[id];
  }

  body.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  body.setAttribute("normal", new THREE.BufferAttribute(normals, 3));
  body.setAttribute("paint", new THREE.BufferAttribute(paintArr, 1));
  body.setAttribute(
    "uv",
    new THREE.BufferAttribute(bones.array("uv", Uint16Array), 2, true),
  );
  body.setIndex(new THREE.BufferAttribute(skin.indices, 1));

  const figure = new THREE.Mesh(body, eng.createSkinMaterial(texture));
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

  if (moving) {
    const mesh = buildEquipment(moving);
    const joints = skin.propJoints.length ? skin.propJoints : [null];
    joints.forEach((joint, i) => {
      const obj = i ? mesh.clone() : mesh;
      if (joint === null) obj.position.copy(skin.bar);
      else skin.hold(joint, obj.position, obj.quaternion);
      group.add(obj);
    });
  }

  let movingPartIdx = 0;
  for (const part of clip.header.parts ?? []) {
    const mesh = buildPrimitive(part);
    if (part.length === 4) {
      stretchPart(mesh, skin.ends, 6 * movingPartIdx++);
    } else {
      stretchPart(mesh, part, 4);
    }
    group.add(mesh);
  }

  turning.forEach((part, i) => placePart(part, skin.places, 7 * i));
  if (clip.header.shadows) group.add(buildFloorShadow(clip.header.shadows));

  // Position camera using clip framing tuned tightly for crisp card thumbnails
  const { center, from, height, width } = clip.header.camera;
  const target = new THREE.Vector3(...center);
  const dir = new THREE.Vector3(...from).normalize();
  const tall = Math.max(height, width / eng.camera.aspect) * 0.86;
  const distance = tall / (2 * Math.tan(THREE.MathUtils.degToRad(THUMB_FOV / 2)));

  eng.camera.position.copy(target).addScaledVector(dir, distance);
  eng.camera.lookAt(target);
  eng.camera.updateProjectionMatrix();

  eng.scene.add(group);
  eng.renderer.render(eng.scene, eng.camera);
  const blob = await canvasToBlob(eng.canvas);
  eng.scene.remove(group);

  // Immediately dispose per-exercise GPU geometries & materials (keep shared skin texture!)
  group.traverse((obj) => {
    if (!(obj instanceof THREE.Mesh)) return;
    obj.geometry.dispose();
    for (const mat of [obj.material].flat()) {
      if (mat instanceof THREE.MeshBasicMaterial) mat.map?.dispose();
      mat.dispose();
    }
  });

  if (!blob) return null;

  const cacheKey = thumbCacheUrl(talktofitId, sex);
  if (canOpenCaches()) {
    try {
      const cache = await caches.open(TALKTOFIT_THUMB_CACHE_NAME);
      await cache.put(
        cacheKey,
        new Response(blob, {
          status: 200,
          headers: { "Content-Type": blob.type || "image/webp" },
        }),
      );
    } catch {
      // ignore storage quota errors
    }
  }

  return URL.createObjectURL(blob);
}

async function drainQueue() {
  if (draining) return;
  draining = true;
  try {
    while (queue.length > 0) {
      // Prioritize most recently visible cards (LIFO feel while preserving order for initial grid)
      const task = queue.shift();
      if (!task || task.canceled) continue;

      try {
        const url = await renderOneSnapshot(
          task.talktofitId,
          task.sex,
          task.opacityValues,
        );
        if (url) {
          memoryUrls.set(task.key, url);
        }
        task.resolve(url);
      } catch {
        task.resolve(null);
      } finally {
        inFlight.delete(task.key);
      }

      // Yield briefly to keep scrolling smooth at 60fps
      await new Promise((r) => setTimeout(r, 8));
    }
  } finally {
    draining = false;
  }
}

/**
 * Synchronously retrieves an already-loaded thumbnail Object URL from memory (0ms).
 */
export function getCachedThumbnailUrlSync(talktofitId, sex = "male") {
  if (!talktofitId) return null;
  return memoryUrls.get(`${talktofitId}:${sex}`) || null;
}

/**
 * Loads or generates a real 3D WebGL thumbnail for a TalktoFit exercise.
 * 1. Instant memory hit (0ms)
 * 2. Instant persistent Cache Storage hit (~2ms, works 100% offline)
 * 3. Single-context offscreen WebGL snapshot render (cached permanently afterwards)
 */
export function requestTalktoFitThumbnail(
  talktofitId,
  sex = "male",
  opacityValues = [],
) {
  if (!talktofitId) {
    return { promise: Promise.resolve(null), cancel: () => {} };
  }

  const key = `${talktofitId}:${sex}`;
  const mem = memoryUrls.get(key);
  if (mem) {
    return { promise: Promise.resolve(mem), cancel: () => {} };
  }

  if (inFlight.has(key)) {
    return { promise: inFlight.get(key), cancel: () => {} };
  }

  let taskRef = null;
  let canceled = false;

  const promise = (async () => {
    // 1. Check permanent Cache Storage first (works 100% offline!)
    if (canOpenCaches()) {
      try {
        const cache = await caches.open(TALKTOFIT_THUMB_CACHE_NAME);
        const hit = await cache.match(thumbCacheUrl(talktofitId, sex));
        if (hit && hit.ok) {
          const blob = await hit.blob();
          const url = URL.createObjectURL(blob);
          memoryUrls.set(key, url);
          inFlight.delete(key);
          return url;
        }
      } catch {
        // fall through to WebGL render
      }
    }

    if (canceled || !canRunWebGL()) {
      inFlight.delete(key);
      return null;
    }

    // 2. Queue offscreen WebGL render on our single shared context
    return new Promise((resolve) => {
      taskRef = {
        key,
        talktofitId,
        sex,
        opacityValues,
        canceled: false,
        resolve,
      };
      queue.push(taskRef);
      void drainQueue();
    });
  })();

  inFlight.set(key, promise);

  return {
    promise,
    cancel: () => {
      canceled = true;
      if (taskRef) {
        taskRef.canceled = true;
        inFlight.delete(key);
        taskRef.resolve(null);
      }
    },
  };
}

/** Clears cached 3D thumbnails when the user resets offline storage. */
export async function clearThumbnailCache() {
  for (const url of memoryUrls.values()) {
    try {
      URL.revokeObjectURL(url);
    } catch {
      // ignore
    }
  }
  memoryUrls.clear();
  if (canOpenCaches()) {
    try {
      await caches.delete(TALKTOFIT_THUMB_CACHE_NAME);
    } catch {
      // ignore
    }
  }
}

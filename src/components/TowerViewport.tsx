import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import type { CameraPresetId, TowerBlueprint } from '../lib/towerTypes';
import { VoxelMaterialLibrary } from '../lib/voxelMaterials';

interface TowerViewportProps {
  blueprint: TowerBlueprint;
  sliceMaxY: number;
  cutawayFront: boolean;
  duskMode: boolean;
  animateFlow: boolean;
  flushPulseTick: number;
  cameraPreset: { id: CameraPresetId; nonce: number };
}

const _dummy = new THREE.Object3D();
const _targetPos = new THREE.Vector3();
const _targetLook = new THREE.Vector3();

function detectSoftwareWebGL(): boolean {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) ?? '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export function playBellChime() {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    const freqs = [293.66, 587.33, 880]; // Deep D4 clock tower chime harmonics
    freqs.forEach((f, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = i === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(f, now);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(i === 0 ? 0.14 : 0.05 / (i + 1), now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 2.4 - i * 0.4);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 2.5);
    });
    window.setTimeout(() => ctx.close().catch(() => {}), 2600);
  } catch {
    // Audio unavailable
  }
}

function getCameraGoal(preset: CameraPresetId, bp: TowerBlueprint): { pos: [number, number, number]; look: [number, number, number] } {
  const { heights, bounds } = bp;
  switch (preset) {
    case 'sorter':
      return {
        pos: [10, 8, 16],
        look: [0, 2.5, -2.5],
      };
    case 'clock':
      return {
        pos: [18, heights.clockCenterY + 2, 24],
        look: [0, heights.clockCenterY, 0],
      };
    case 'spawn':
      return {
        pos: [22, heights.spawnStartY + 12, 22],
        look: [0, heights.spawnStartY + 4, 0],
      };
    case 'top':
      return {
        pos: [4, bounds.height + 34, 24],
        look: [0, 8, 0],
      };
    case 'overview':
    default: {
      const h = bounds.height;
      return {
        pos: [h * 0.62 + 12, h * 0.56 + 10, h * 0.72 + 16],
        look: [0, h * 0.44, 0],
      };
    }
  }
}

function createEntranceSignTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, 256, 64);
  ctx.fillStyle = 'rgba(226, 232, 240, 0.78)';
  ctx.font = '600 22px "Outfit", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('SOUTH  +Z  ENTRANCE', 128, 32);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(128, 128, 18, 128, 128, 120);
  grad.addColorStop(0, 'rgba(0,0,0,0.52)');
  grad.addColorStop(0.55, 'rgba(0,0,0,0.22)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

export function TowerViewport({
  blueprint,
  sliceMaxY,
  cutawayFront,
  duskMode,
  animateFlow,
  flushPulseTick,
  cameraPreset,
}: TowerViewportProps) {
  const mountRef = useRef<HTMLDivElement>(null);

  // Refs holding mutable scene hooks so React re-renders never tear down WebGL
  const stateRef = useRef({
    blueprint,
    sliceMaxY,
    cutawayFront,
    duskMode,
    animateFlow,
    flushTimer: 0,
    rebuildVoxels: null as null | (() => void),
    applyTheme: null as null | (() => void),
    startCameraTween: null as null | ((preset: CameraPresetId) => void),
  });

  stateRef.current.blueprint = blueprint;
  stateRef.current.sliceMaxY = sliceMaxY;
  stateRef.current.cutawayFront = cutawayFront;
  stateRef.current.duskMode = duskMode;
  stateRef.current.animateFlow = animateFlow;

  // Mount Three.js engine once
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setSize(container.clientWidth || 1280, container.clientHeight || 720);
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x16202e);
    scene.fog = new THREE.FogExp2(0x16202e, 0.0068);

    // Studio environment map for authentic copper/gold/iron metallic sheen
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    scene.environment = pmremGenerator.fromScene(roomEnv, 0.04).texture;
    roomEnv.dispose();
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(
      40,
      (container.clientWidth || 1280) / (container.clientHeight || 720),
      0.5,
      450,
    );
    const initialGoal = getCameraGoal('overview', stateRef.current.blueprint);
    camera.position.set(...initialGoal.pos);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(...initialGoal.look);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.maxPolarAngle = Math.PI * 0.495;
    controls.minDistance = 8;
    controls.maxDistance = 175;
    controls.update();

    let camTweenActive = false;
    controls.addEventListener('start', () => {
      camTweenActive = false;
    });

    // 3-point warm/cool lighting rig
    const hemiLight = new THREE.HemisphereLight(0xaad0f5, 0x3b4834, 0.9);
    hemiLight.position.set(0, 80, 0);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff1d6, 2.2);
    keyLight.position.set(36, 72, 42);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(2048, 2048);
    keyLight.shadow.camera.near = 10;
    keyLight.shadow.camera.far = 180;
    const sd = 42;
    keyLight.shadow.camera.left = -sd;
    keyLight.shadow.camera.right = sd;
    keyLight.shadow.camera.top = 75;
    keyLight.shadow.camera.bottom = -15;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.04;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x7ca7e6, 0.75);
    rimLight.position.set(-40, 34, -36);
    scene.add(rimLight);

    // Warm local clock/hearth accent point lights for dusk atmosphere
    const clockGlowLight = new THREE.PointLight(0xffcb6e, 24, 28, 1.5);
    clockGlowLight.position.set(0, 21, 9);
    scene.add(clockGlowLight);

    const sorterGlowLight = new THREE.PointLight(0xffaa4c, 16, 20, 1.6);
    sorterGlowLight.position.set(0, 4, 3);
    scene.add(sorterGlowLight);

    // Procedural material library
    const matLib = new VoxelMaterialLibrary(renderer.capabilities.getMaxAnisotropy());

    // Natural meadow terrain plateau fading into fog (never floating in a void!)
    const groundTex = matLib.createGrassGroundTexture();
    const groundMat = new THREE.MeshStandardMaterial({
      map: groundTex,
      roughness: 0.96,
      metalness: 0.0,
    });
    const groundGeo = new THREE.CircleGeometry(190, 48);
    groundGeo.rotateX(-Math.PI / 2);
    const groundMesh = new THREE.Mesh(groundGeo, groundMat);
    groundMesh.position.y = -0.52;
    groundMesh.receiveShadow = true;
    scene.add(groundMesh);

    // Contact shadow grounding plane directly under the tower
    const shadowTex = createContactShadowTexture();
    const shadowPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(34, 34),
      new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, opacity: 0.55, depthWrite: false }),
    );
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.y = -0.49;
    scene.add(shadowPlane);

    // Coordinate sign label indicating South (+Z) entrance
    const signTex = createEntranceSignTexture();
    const signPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(14, 3.5),
      new THREE.MeshBasicMaterial({ map: signTex, transparent: true, depthWrite: false }),
    );
    signPlane.rotation.x = -Math.PI / 2;
    signPlane.position.set(0, -0.47, 13.5);
    scene.add(signPlane);

    // Dedicated voxel group + animated overlay groups
    const voxelGroup = new THREE.Group();
    scene.add(voxelGroup);

    // Glowing item frame indicators on the front of the sorter chests
    const frameGroup = new THREE.Group();
    scene.add(frameGroup);

    // Live animated falling mob drops & sorter bus items
    const itemFlowGroup = new THREE.Group();
    scene.add(itemFlowGroup);

    const dropGeo = new THREE.BoxGeometry(0.36, 0.36, 0.36);
    const flowItems: Array<{ mesh: THREE.Mesh; phase: number; laneIdx: number; speed: number }> = [];

    // Flush pulse translucent overlay plane inside spawn floors
    const flushOverlayGroup = new THREE.Group();
    scene.add(flushOverlayGroup);
    const flushMat = new THREE.MeshStandardMaterial({
      color: 0x3ea4ff,
      emissive: 0x1d70c9,
      emissiveIntensity: 0.65,
      transparent: true,
      opacity: 0.0,
      roughness: 0.12,
      depthWrite: false,
    });

    // Clear and rebuild voxel InstancedMeshes whenever blueprint, slice, cutaway, or dusk changes
    const disposeGroup = (group: THREE.Group, disposeGeo = false) => {
      while (group.children.length > 0) {
        const child = group.children[0];
        group.remove(child);
        if (disposeGeo && child instanceof THREE.Mesh) {
          child.geometry?.dispose();
          if (Array.isArray(child.material)) child.material.forEach((m) => m.dispose());
          else child.material?.dispose();
        }
      }
    };

    const rebuildVoxels = () => {
      disposeGroup(voxelGroup, false);
      disposeGroup(frameGroup, true);
      disposeGroup(itemFlowGroup, false);
      disposeGroup(flushOverlayGroup, true);
      flowItems.length = 0;

      const { blueprint: bp, sliceMaxY: maxY, cutawayFront: cut, duskMode: dusk } = stateRef.current;
      clockGlowLight.position.y = bp.heights.clockCenterY;

      // Group visible blocks by Minecraft block ID
      const grouped = new Map<string, typeof bp.blocks>();
      for (const b of bp.blocks) {
        if (b.y > maxY) continue;
        // Front cutaway slices away the southern shell walls to expose the sorter, gears, and drop chute
        if (cut && b.z >= 2 && b.y >= 1 && b.y <= bp.heights.spawnEndY - 1 && (b.zone === 'walls' || (b.zone === 'spawn_floors' && b.z >= 5))) {
          continue;
        }
        let arr = grouped.get(b.id);
        if (!arr) {
          arr = [];
          grouped.set(b.id, arr);
        }
        arr.push(b);
      }

      for (const [blockId, blocks] of grouped.entries()) {
        if (blocks.length === 0) continue;
        const def = matLib.getDef(blockId);
        const geo = matLib.getGeometry(def.shape);
        const mat = matLib.getMaterial(blockId, dusk);
        const mesh = new THREE.InstancedMesh(geo, mat, blocks.length);
        mesh.castShadow = !def.transparent && !isSoftwareGl && def.shape === 'box';
        mesh.receiveShadow = !def.transparent && !isSoftwareGl;

        for (let i = 0; i < blocks.length; i++) {
          const b = blocks[i];
          _dummy.position.set(b.x, b.y, b.z);
          _dummy.rotation.set(0, 0, 0);
          _dummy.scale.set(1, 1, 1);

          // Rotate wall torches & water slightly for visual readability
          if (blockId === 'minecraft:redstone_wall_torch') {
            _dummy.rotation.x = 0.25;
            _dummy.position.z += 0.14;
          }
          _dummy.updateMatrix();
          mesh.setMatrixAt(i, _dummy.matrix);
        }
        mesh.instanceMatrix.needsUpdate = true;
        mesh.computeBoundingSphere();
        voxelGroup.add(mesh);
      }

      // Add glowing item frame color tiles onto sorter chests
      const frameGeo = new THREE.BoxGeometry(0.62, 0.62, 0.08);
      const itemIconGeo = new THREE.BoxGeometry(0.4, 0.4, 0.06);
      const frameBorderMat = new THREE.MeshStandardMaterial({
        color: 0xd9a74a,
        roughness: 0.4,
        metalness: 0.6,
        emissive: 0x805a14,
        emissiveIntensity: dusk ? 0.8 : 0.35,
      });

      for (const lane of bp.sorterLanes) {
        if (2 > maxY) continue;
        const plate = new THREE.Mesh(frameGeo, frameBorderMat);
        plate.position.set(lane.x, 2.0, -0.46);
        frameGroup.add(plate);

        const iconMat = new THREE.MeshStandardMaterial({
          color: new THREE.Color(lane.color),
          emissive: new THREE.Color(lane.color),
          emissiveIntensity: dusk ? 0.55 : 0.18,
          roughness: 0.5,
        });
        const icon = new THREE.Mesh(itemIconGeo, iconMat);
        icon.position.set(lane.x, 2.0, -0.4);
        frameGroup.add(icon);
      }

      // Render recognizable voxel villagers and scare zombies inside Iron Farm pods
      const bodyGeo = new THREE.BoxGeometry(0.46, 0.72, 0.34);
      const headGeo = new THREE.BoxGeometry(0.42, 0.44, 0.42);
      const villagerRobeMat = new THREE.MeshStandardMaterial({ color: 0x6e472b, roughness: 0.85 });
      const villagerSkinMat = new THREE.MeshStandardMaterial({ color: 0xc29372, roughness: 0.82 });
      const zombieShirtMat = new THREE.MeshStandardMaterial({ color: 0x268c8c, roughness: 0.82 });
      const zombieSkinMat = new THREE.MeshStandardMaterial({ color: 0x4b7a3f, roughness: 0.84 });

      for (const ent of bp.entities) {
        if (ent.y > maxY) continue;
        if (ent.type === 'villager') {
          const robe = new THREE.Mesh(bodyGeo, villagerRobeMat);
          robe.position.set(ent.x, ent.y - 0.14, ent.z);
          const head = new THREE.Mesh(headGeo, villagerSkinMat);
          head.position.set(ent.x, ent.y + 0.42, ent.z);
          frameGroup.add(robe, head);
        } else if (ent.type === 'zombie') {
          const shirt = new THREE.Mesh(bodyGeo, zombieShirtMat);
          shirt.position.set(ent.x, ent.y - 0.14, ent.z);
          const head = new THREE.Mesh(headGeo, zombieSkinMat);
          head.position.set(ent.x, ent.y + 0.42, ent.z);
          frameGroup.add(shirt, head);
        }
      }

      // Animated mob-drop cubes moving down chute -> sorter bus
      const lanes = bp.sorterLanes.filter((l) => !l.isOverflow);
      for (let i = 0; i < Math.max(8, lanes.length * 2); i++) {
        const laneIdx = i % Math.max(1, lanes.length);
        const col = lanes[laneIdx]?.color ?? '#94a3b8';
        const mat = new THREE.MeshStandardMaterial({
          color: new THREE.Color(col),
          emissive: new THREE.Color(col),
          emissiveIntensity: dusk ? 0.75 : 0.3,
          roughness: 0.45,
        });
        const m = new THREE.Mesh(dropGeo, mat);
        itemFlowGroup.add(m);
        flowItems.push({
          mesh: m,
          phase: i / Math.max(8, lanes.length * 2),
          laneIdx,
          speed: 0.14 + (i % 3) * 0.025,
        });
      }

      // Flush water wave indicators inside spawn chambers
      const waterGeo = new THREE.BoxGeometry(0.95, 0.25, 0.95);
      for (const w of bp.flushWaterCoords) {
        if (w.y > maxY) continue;
        const wm = new THREE.Mesh(waterGeo, flushMat);
        wm.position.set(w.x, w.y + 0.08, w.z);
        flushOverlayGroup.add(wm);
      }
    };

    const applyTheme = () => {
      const dusk = stateRef.current.duskMode;
      const bg = dusk ? 0x0d121d : 0x26354a;
      scene.background = new THREE.Color(bg);
      (scene.fog as THREE.FogExp2).color.setHex(bg);
      (scene.fog as THREE.FogExp2).density = dusk ? 0.0085 : 0.0055;

      hemiLight.color.setHex(dusk ? 0x4b6399 : 0xb8daf8);
      hemiLight.groundColor.setHex(dusk ? 0x1e2420 : 0x4a593f);
      hemiLight.intensity = dusk ? 0.55 : 1.05;

      keyLight.color.setHex(dusk ? 0xffb36b : 0xfff3db);
      keyLight.intensity = dusk ? 0.75 : 2.35;

      rimLight.color.setHex(dusk ? 0x6082cc : 0x8bb6ed);
      rimLight.intensity = dusk ? 0.95 : 0.75;

      clockGlowLight.intensity = dusk ? 42 : 16;
      sorterGlowLight.intensity = dusk ? 28 : 10;

      groundMat.color.setHex(dusk ? 0x5c6475 : 0xbec9b8);
    };

    stateRef.current.rebuildVoxels = rebuildVoxels;
    stateRef.current.applyTheme = applyTheme;
    stateRef.current.startCameraTween = (preset: CameraPresetId) => {
      const goal = getCameraGoal(preset, stateRef.current.blueprint);
      _targetPos.set(...goal.pos);
      _targetLook.set(...goal.look);
      camTweenActive = true;
    };

    applyTheme();
    rebuildVoxels();

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Animation loop paced properly for both GPU and software WebGL
    let frameId = 0;
    let disposed = false;
    let lastTime = performance.now();

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 6);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      // Smooth damped camera preset transitions
      if (camTweenActive) {
        camera.position.x = THREE.MathUtils.damp(camera.position.x, _targetPos.x, 5.5, dt);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, _targetPos.y, 5.5, dt);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, _targetPos.z, 5.5, dt);
        controls.target.x = THREE.MathUtils.damp(controls.target.x, _targetLook.x, 5.5, dt);
        controls.target.y = THREE.MathUtils.damp(controls.target.y, _targetLook.y, 5.5, dt);
        controls.target.z = THREE.MathUtils.damp(controls.target.z, _targetLook.z, 5.5, dt);
        if (
          camera.position.distanceTo(_targetPos) < 0.15 &&
          controls.target.distanceTo(_targetLook) < 0.15
        ) {
          camTweenActive = false;
        }
      }

      controls.update();

      // Update animated item flow down drop chute -> sorter bus
      const { animateFlow: flowing, blueprint: bp, sliceMaxY: maxY } = stateRef.current;
      itemFlowGroup.visible = flowing;
      if (flowing && flowItems.length > 0) {
        const lanes = bp.sorterLanes.filter((l) => !l.isOverflow);
        const startX = lanes[0]?.x ?? -4;
        for (const item of flowItems) {
          item.phase = (item.phase + dt * item.speed) % 1;
          const t = item.phase;
          const targetLaneX = lanes[item.laneIdx]?.x ?? 0;

          if (t < 0.52) {
            // Falling down central 2x2 drop chute
            const ft = t / 0.52;
            const y = THREE.MathUtils.lerp(bp.heights.spawnStartY + 1, 5.2, ft * ft);
            item.mesh.position.set(0.5, y, 0.5);
            item.mesh.visible = y <= maxY;
          } else if (t < 0.68) {
            // Feeding along hopper conduit into sorter bus start
            const bt = (t - 0.52) / 0.16;
            item.mesh.position.set(
              THREE.MathUtils.lerp(0.5, startX, bt),
              5.1,
              THREE.MathUtils.lerp(0.5, -3, bt),
            );
            item.mesh.visible = 5.1 <= maxY;
          } else {
            // Sliding east across item bus until reaching matching filter hopper, then dropping into chest!
            const st = (t - 0.68) / 0.32;
            const x = THREE.MathUtils.lerp(startX, targetLaneX, Math.min(1, st * 1.35));
            const y = st < 0.72 ? 4.3 : THREE.MathUtils.lerp(4.3, 1.8, (st - 0.72) / 0.28);
            item.mesh.position.set(x, y, -3);
            item.mesh.visible = y <= maxY;
          }
          item.mesh.rotation.y += dt * 1.8;
        }
      }

      // Flush wave pulse decay
      if (stateRef.current.flushTimer > 0) {
        stateRef.current.flushTimer = Math.max(0, stateRef.current.flushTimer - dt);
        const pulse = Math.sin((stateRef.current.flushTimer / 3.2) * Math.PI);
        flushMat.opacity = Math.max(0, pulse * 0.78);
        flushMat.emissiveIntensity = 0.5 + pulse * 0.9;
      } else {
        flushMat.opacity = 0;
      }

      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    tick();

    const handleResize = () => {
      if (!container || disposed) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);
    const resizeObs = new ResizeObserver(handleResize);
    resizeObs.observe(container);

    const onContextLost = (e: Event) => e.preventDefault();
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObs.disconnect();
      window.removeEventListener('resize', handleResize);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      controls.dispose();
      disposeGroup(voxelGroup, false);
      disposeGroup(frameGroup, true);
      disposeGroup(flushOverlayGroup, true);
      dropGeo.dispose();
      flushMat.dispose();
      groundGeo.dispose();
      groundMat.dispose();
      shadowPlane.geometry.dispose();
      shadowTex.dispose();
      signPlane.geometry.dispose();
      signTex.dispose();
      matLib.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  // Trigger lightweight rebuild when blueprint, cutaway, or lighting changes
  useEffect(() => {
    stateRef.current.applyTheme?.();
    stateRef.current.rebuildVoxels?.();
  }, [blueprint, sliceMaxY, cutawayFront, duskMode]);

  // Trigger damped camera glide when user picks a camera preset
  useEffect(() => {
    if (cameraPreset.nonce > 0) {
      stateRef.current.startCameraTween?.(cameraPreset.id);
    }
  }, [cameraPreset]);

  // Trigger water flush visual pulse
  useEffect(() => {
    if (flushPulseTick > 0) {
      stateRef.current.flushTimer = 3.2;
    }
  }, [flushPulseTick]);

  return (
    <div
      ref={mountRef}
      className="w-full h-full cursor-grab active:cursor-grabbing"
      aria-label="Interactive 3D preview of the Minecraft mob farming clock tower"
    />
  );
}

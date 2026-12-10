import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { createBotanicalTextures } from '../engine/botanicalTextures';
import { BotanicalTimelineDirector, TOTAL_DURATION } from '../engine/TimelineDirector';

export interface BotanicalViewportProps {
  isPlaying: boolean;
  timelineTimeRef: React.MutableRefObject<number>;
  autoCamera: boolean;
  onUserOrbitStart: () => void;
  onTimeSync: (time: number, chapter: number) => void;
  onEnded: () => void;
}

export function BotanicalViewport({
  isPlaying,
  timelineTimeRef,
  autoCamera,
  onUserOrbitStart,
  onTimeSync,
  onEnded,
}: BotanicalViewportProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const [webglUnavailable, setWebglUnavailable] = useState(false);

  const isPlayingRef = useRef(isPlaying);
  const autoCameraRef = useRef(autoCamera);
  const onUserOrbitStartRef = useRef(onUserOrbitStart);
  const onTimeSyncRef = useRef(onTimeSync);
  const onEndedRef = useRef(onEnded);

  useEffect(() => {
    isPlayingRef.current = isPlaying;
  }, [isPlaying]);

  useEffect(() => {
    autoCameraRef.current = autoCamera;
  }, [autoCamera]);

  useEffect(() => {
    onUserOrbitStartRef.current = onUserOrbitStart;
  }, [onUserOrbitStart]);

  useEffect(() => {
    onTimeSyncRef.current = onTimeSync;
  }, [onTimeSync]);

  useEffect(() => {
    onEndedRef.current = onEnded;
  }, [onEnded]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    // Probe Software WebGL (SwiftShader / llvmpipe / WARP)
    const isSoftwareGl = (() => {
      try {
        const gl = document.createElement('canvas').getContext('webgl2');
        if (!gl) return true;
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param));
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglUnavailable(true);
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.appendChild(renderer.domElement);

    const handleContextLost = (e: Event) => {
      e.preventDefault();
    };
    const handleContextRestored = () => {
      renderer.setSize(container.clientWidth, container.clientHeight);
    };
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', handleContextRestored);

    // Scene & Studio PMREM Environment
    const scene = new THREE.Scene();
    const initialBg = new THREE.Color(0xcde2d0);
    scene.background = initialBg;
    const fog = new THREE.FogExp2(initialBg.getHex(), 0.018);
    scene.fog = fog;

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmremGenerator.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();
    pmremGenerator.dispose();

    // Camera & OrbitControls
    const camera = new THREE.PerspectiveCamera(
      42,
      Math.max(1, container.clientWidth) / Math.max(1, container.clientHeight),
      0.1,
      120
    );
    camera.position.set(-2.5, 4.2, 11.5);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.minDistance = 1.2;
    controls.maxDistance = 24;
    controls.maxPolarAngle = Math.PI * 0.52;
    controls.target.set(0, 2.4, 0);

    const onControlsStart = () => {
      if (autoCameraRef.current) {
        autoCameraRef.current = false;
        onUserOrbitStartRef.current();
      }
    };
    controls.addEventListener('start', onControlsStart);

    // 3-Point + Hemisphere Studio/Garden Lighting Rig (<= 3 shadow casters)
    const hemiLight = new THREE.HemisphereLight(0xd9f2ff, 0x2d4a2a, 0.85);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff1d6, 2.1);
    keyLight.position.set(6, 11, 7);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.width = 2048;
    keyLight.shadow.mapSize.height = 2048;
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 32;
    keyLight.shadow.camera.left = -8;
    keyLight.shadow.camera.right = 8;
    keyLight.shadow.camera.top = 8;
    keyLight.shadow.camera.bottom = -8;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xa3e4d7, 1.05);
    rimLight.position.set(-6, 7, -7);
    scene.add(rimLight);

    const fillLight = new THREE.DirectionalLight(0xd6eaf8, 0.55);
    fillLight.position.set(-5, 3, 6);
    scene.add(fillLight);

    // Procedural Textures & Timeline Director
    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const textures = createBotanicalTextures(maxAniso);
    const director = new BotanicalTimelineDirector(textures, isSoftwareGl);
    scene.add(director.root);

    // Pre-warm shaders on GPU
    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Resize Observer
    const handleResize = () => {
      if (!container) return;
      const w = Math.max(1, container.clientWidth);
      const h = Math.max(1, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    const resizeObs = new ResizeObserver(handleResize);
    resizeObs.observe(container);

    // Zero-GC Animation Loop with Software-WebGL afterDraw Pacing
    const clock = new THREE.Clock();
    let frameId = 0;
    let disposed = false;
    let lastSyncPush = 0;
    let lastChapter = -1;
    const _currentBg = new THREE.Color(0xcde2d0);

    function afterDraw(cb: () => void) {
      if (disposed) return;
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync ? gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) : null;
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function tick() {
      if (disposed) return;

      const dt = Math.min(clock.getDelta(), 0.08);
      const elapsed = clock.getElapsedTime();

      if (isPlayingRef.current) {
        const nextT = timelineTimeRef.current + dt;
        if (nextT >= TOTAL_DURATION) {
          timelineTimeRef.current = TOTAL_DURATION;
          isPlayingRef.current = false;
          onEndedRef.current();
        } else {
          timelineTimeRef.current = nextT;
        }
      }

      const out = director.evaluate(timelineTimeRef.current, elapsed);

      // Smoothly damp background color & horizon fog
      const bgAlpha = 1 - Math.exp(-3.5 * dt);
      _currentBg.lerp(out.bgColor, bgAlpha);
      (scene.background as THREE.Color).copy(_currentBg);
      fog.color.copy(_currentBg);
      fog.density = THREE.MathUtils.damp(fog.density, out.fogDensity, 3.5, dt);

      // Smoothly damp camera when cinematic auto-follow is active
      if (autoCameraRef.current) {
        const camLambda = 4.2;
        camera.position.x = THREE.MathUtils.damp(camera.position.x, out.cameraPos.x, camLambda, dt);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, out.cameraPos.y, camLambda, dt);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, out.cameraPos.z, camLambda, dt);

        controls.target.x = THREE.MathUtils.damp(controls.target.x, out.cameraTarget.x, camLambda, dt);
        controls.target.y = THREE.MathUtils.damp(controls.target.y, out.cameraTarget.y, camLambda, dt);
        controls.target.z = THREE.MathUtils.damp(controls.target.z, out.cameraTarget.z, camLambda, dt);
      }
      controls.update();

      // Throttle React scrubber UI updates (~15Hz) + immediate on chapter change
      if (elapsed - lastSyncPush > 0.065 || out.activeChapter !== lastChapter) {
        lastSyncPush = elapsed;
        lastChapter = out.activeChapter;
        onTimeSyncRef.current(timelineTimeRef.current, out.activeChapter);
      }

      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    }

    // Initialize first frame camera immediately before starting loop
    const initOut = director.evaluate(timelineTimeRef.current, 0);
    camera.position.copy(initOut.cameraPos);
    controls.target.copy(initOut.cameraTarget);
    _currentBg.copy(initOut.bgColor);
    (scene.background as THREE.Color).copy(_currentBg);
    fog.color.copy(_currentBg);
    controls.update();

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObs.disconnect();
      controls.removeEventListener('start', onControlsStart);
      controls.dispose();
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', handleContextRestored);

      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh || obj instanceof THREE.Points) {
          obj.geometry?.dispose();
          if (Array.isArray(obj.material)) {
            obj.material.forEach((m) => m.dispose());
          } else {
            obj.material?.dispose();
          }
        }
      });
      textures.dispose();
      envTarget.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [timelineTimeRef]);

  if (webglUnavailable) {
    return (
      <div className="w-full h-full flex items-center justify-center bg-[#0c1a14]">
        <svg viewBox="0 0 120 120" className="w-24 h-24 text-emerald-400/70" fill="none">
          <circle cx="60" cy="60" r="42" stroke="currentColor" strokeWidth="2.5" />
          <path
            d="M60 88 C60 65, 42 52, 42 36 C42 26, 52 22, 60 32 C68 22, 78 26, 78 36 C78 52, 60 65, 60 88 Z"
            fill="currentColor"
            fillOpacity="0.35"
            stroke="currentColor"
            strokeWidth="2.5"
          />
        </svg>
      </div>
    );
  }

  return <div ref={mountRef} className="w-full h-full" />;
}

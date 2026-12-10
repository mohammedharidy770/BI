import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { createBotanicalTextures } from '../engine/botanicalTextures';
import { BotanicalTimelineDirector, CHAPTER_START_TIMES, TOTAL_DURATION } from '../engine/TimelineDirector';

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
  const [fallbackTime, setFallbackTime] = useState(0);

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

  // Keep the lesson timeline fully interactive when the browser blocks WebGL.
  useEffect(() => {
    if (!webglUnavailable) return;
    let frameId = 0;
    let disposed = false;
    let lastFrame = 0;
    let lastUiUpdate = 0;

    const tick = (now: number) => {
      if (disposed) return;
      const dt = lastFrame ? Math.min((now - lastFrame) / 1000, 0.08) : 0;
      lastFrame = now;

      if (isPlayingRef.current && dt > 0) {
        const nextTime = Math.min(TOTAL_DURATION, timelineTimeRef.current + dt);
        timelineTimeRef.current = nextTime;
        let chapter = 0;
        for (let i = CHAPTER_START_TIMES.length - 1; i >= 0; i--) {
          if (nextTime >= CHAPTER_START_TIMES[i]) {
            chapter = i;
            break;
          }
        }
        if (now - lastUiUpdate >= 80 || nextTime >= TOTAL_DURATION) {
          lastUiUpdate = now;
          setFallbackTime(nextTime);
          onTimeSyncRef.current(nextTime, chapter);
        }
        if (nextTime >= TOTAL_DURATION) {
          isPlayingRef.current = false;
          onEndedRef.current();
        }
      } else if (now - lastUiUpdate >= 80) {
        lastUiUpdate = now;
        setFallbackTime(timelineTimeRef.current);
      }

      frameId = window.requestAnimationFrame(tick);
    };

    frameId = window.requestAnimationFrame(tick);
    return () => {
      disposed = true;
      window.cancelAnimationFrame(frameId);
    };
  }, [webglUnavailable, timelineTimeRef]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    // Detect blocked WebGL before constructing Three.js. Some browsers disable
    // GPU contexts entirely; those browsers use the interactive 2D fallback.
    let isSoftwareGl = false;
    try {
      const probeCanvas = document.createElement('canvas');
      const gl = probeCanvas.getContext('webgl2') || probeCanvas.getContext('webgl');
      if (!gl) {
        setWebglUnavailable(true);
        return;
      }
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      isSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    } catch {
      setWebglUnavailable(true);
      return;
    }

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
    const chapter = CHAPTER_START_TIMES.reduce((active, start, index) => fallbackTime >= start ? index : active, 0);
    const chapterTitles = [
      'تركيب الزهرة',
      'تكوين حبوب اللقاح',
      'تكوين الكيس الجنيني',
      'التلقيح والإخصاب المزدوج',
      'تكوين البذرة والثمرة',
      'المراجعة النهائية',
    ];
    return (
      <div className="relative flex h-full w-full items-center justify-center overflow-hidden bg-[radial-gradient(ellipse_at_50%_42%,#1d4937_0%,#10271e_48%,#08130f_100%)] px-5">
        <div className="absolute inset-0 opacity-20" style={{backgroundImage:'radial-gradient(#9bd8ad 1px, transparent 1px)',backgroundSize:'34px 34px'}} />
        <div className="relative z-10 flex w-full max-w-xl flex-col items-center gap-5 text-center">
          <div className="text-xs font-semibold tracking-[0.28em] text-emerald-200/60">BOTANICAL LESSON · 2D MODE</div>
          <div className="flex h-64 w-64 items-center justify-center rounded-full border border-emerald-200/15 bg-emerald-100/[0.04] shadow-[0_0_90px_rgba(74,222,128,0.10)] sm:h-80 sm:w-80">
            <svg viewBox="0 0 320 320" className="h-[88%] w-[88%]" fill="none" aria-label={chapterTitles[chapter]}>
              <path d="M160 177 C158 215 162 252 160 290" stroke="#78b88a" strokeWidth="8" strokeLinecap="round" />
              <path d="M159 245 C117 202 83 222 91 250 C108 272 137 263 159 245Z" fill="#397c51" stroke="#8fc99a" strokeWidth="3" />
              <path d="M161 265 C202 220 238 238 229 264 C211 284 182 280 161 265Z" fill="#397c51" stroke="#8fc99a" strokeWidth="3" />
              {chapter === 1 ? <g stroke="#f6d77b" strokeWidth="3" fill="#f6d77b" fillOpacity=".22"><circle cx="126" cy="130" r="22"/><circle cx="194" cy="130" r="22"/><circle cx="126" cy="184" r="22"/><circle cx="194" cy="184" r="22"/><circle cx="160" cy="157" r="7" fill="#f6d77b"/></g>
              : chapter === 2 ? <g stroke="#9ed8b1" strokeWidth="3"><ellipse cx="160" cy="157" rx="49" ry="76" fill="#397c51" fillOpacity=".25"/>{Array.from({length:8},(_,i)=><circle key={i} cx={144+(i%2)*32} cy={112+Math.floor(i/2)*29} r="7" fill="#f6d77b" />)}</g>
              : chapter === 3 ? <g stroke="#f6d77b" strokeWidth="4" strokeLinecap="round"><path d="M160 56V174 M160 126 C140 145 138 165 143 188 M160 126 C180 145 182 165 177 188"/><circle cx="160" cy="52" r="9" fill="#f6d77b"/><circle cx="143" cy="190" r="7" fill="#f6d77b"/><circle cx="177" cy="190" r="7" fill="#f6d77b"/></g>
              : chapter >= 4 ? <g stroke="#f6d77b" strokeWidth="3"><path d="M160 88 C95 105 95 205 160 224 C225 205 225 105 160 88Z" fill="#b5a64f" fillOpacity=".35"/><ellipse cx="160" cy="158" rx="22" ry="39" fill="#f6d77b" fillOpacity=".7"/><path d="M160 88 Q150 69 166 55" stroke="#8fc99a" strokeWidth="6" strokeLinecap="round"/></g>
              : <g transform="translate(160 125)" stroke="#e6b96a" strokeWidth="3" fill="#d77e9a" fillOpacity=".8">{Array.from({length:8},(_,i)=><ellipse key={i} cx="0" cy="-43" rx="21" ry="42" transform={`rotate(${i*45})`} />)}<circle r="22" fill="#f6d77b" stroke="#fff0b5"/></g>}
              <circle cx="160" cy="157" r="4" fill="#f6d77b" />
            </svg>
          </div>
          <div>
            <div className="mb-2 text-sm text-emerald-100/60">المشهد {chapter + 1} من 6</div>
            <h2 className="text-2xl font-bold text-emerald-50 sm:text-3xl">{chapterTitles[chapter]}</h2>
            <p className="mt-2 text-sm text-emerald-100/55">وضع عرض بديل يعمل دون تسريع رسومي أو WebGL</p>
          </div>
        </div>
      </div>
    );
  }

  return <div ref={mountRef} className="w-full h-full" />;
}

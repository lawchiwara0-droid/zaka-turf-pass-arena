import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  CheckCircle2,
  Download,
  Loader2,
  Shield,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import { PWAInstallState } from '../hooks/usePWAInstall';
import {
  createCartoonSkyDome,
  createHighwayEnvironment,
  createHighwayPickupTruck,
  createPhotorealHorizonBackdrop,
  createPhotorealVehicleRig,
  PhotorealHorizonRig,
} from '../three/highwayModels';
import { AvatarGender, RigUpgrades, TrackId, VehicleId } from '../types/game';
import {
  OfflineExportResult,
  exportStandaloneOfflineHtml,
} from '../utils/offlineHtmlExporter';
import {
  getFleetVehicleSprite,
  loadPhotorealFleetSprites,
  loadPhotorealHorizonCanvas,
  loadPhotorealPickupSprites,
  PHOTOREAL_HIGHWAY_BACKDROP_SRC,
} from '../utils/photorealAssets';
import { soundEngine } from '../utils/soundEngine';

interface TitleSplashScreenProps {
  selectedTrack: TrackId;
  primaryGender: AvatarGender;
  selectedVehicle?: VehicleId;
  rigUpgrades: RigUpgrades;
  crewName: string;
  muted: boolean;
  pwaInstall: PWAInstallState;
  onEnterArena: () => void;
  onOpenOfflineDownload: () => void;
  onToggleMute: () => void;
}

function detectSoftwareWebGL(): { supported: boolean; isSoftware: boolean } {
  const probe = document.createElement('canvas');
  const gl =
    (probe.getContext('webgl2') as WebGL2RenderingContext | null) ||
    (probe.getContext('webgl') as WebGLRenderingContext | null);
  if (!gl) return { supported: false, isSoftware: false };
  const debugExt = gl.getExtension('WEBGL_debug_renderer_info');
  const rendererName = debugExt
    ? String(gl.getParameter(debugExt.UNMASKED_RENDERER_WEBGL) || '')
    : String(gl.getParameter(gl.RENDERER) || '');
  const isSoftware = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(rendererName);
  gl.getExtension('WEBGL_lose_context')?.loseContext();
  return { supported: true, isSoftware };
}

export const TitleSplashScreen: React.FC<TitleSplashScreenProps> = ({
  selectedTrack,
  primaryGender,
  selectedVehicle = 'pickup',
  rigUpgrades,
  crewName,
  muted,
  pwaInstall,
  onEnterArena,
  onOpenOfflineDownload,
  onToggleMute,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [webglUnavailable, setWebglUnavailable] = useState<boolean>(false);
  const [exportingHtml, setExportingHtml] = useState<boolean>(false);
  const [exportNote, setExportNote] = useState<OfflineExportResult | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);

  const handleInstallAppClick = async () => {
    soundEngine.unlock();
    soundEngine.playClick();
    if (pwaInstall.isInstallable) {
      const accepted = await pwaInstall.install();
      if (!accepted) {
        onOpenOfflineDownload();
      }
    } else {
      onOpenOfflineDownload();
    }
  };

  const handleDownloadOfflineHtmlClick = async () => {
    if (exportingHtml) return;
    soundEngine.unlock();
    soundEngine.playClick();
    setExportingHtml(true);
    setExportError(null);
    try {
      const res = await exportStandaloneOfflineHtml();
      setExportNote(res);
      soundEngine.playCashPickup();
    } catch {
      setExportError('Could not build offline HTML file. Tap Install / Offline options.');
    } finally {
      setExportingHtml(false);
    }
  };

  const propsRef = useRef({
    selectedTrack,
    primaryGender,
    selectedVehicle,
    rigUpgrades,
    crewName,
  });
  propsRef.current = {
    selectedTrack,
    primaryGender,
    selectedVehicle,
    rigUpgrades,
    crewName,
  };

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const { supported, isSoftware } = detectSoftwareWebGL();
    if (!supported) {
      setWebglUnavailable(true);
      return;
    }

    const width = Math.max(320, container.clientWidth);
    const height = Math.max(360, container.clientHeight);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftware,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(isSoftware ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.shadowMap.enabled = !isSoftware;
    if (!isSoftware) {
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    }

    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const onLost = (e: Event) => {
      e.preventDefault();
      setWebglUnavailable(true);
    };
    const onRestored = () => setWebglUnavailable(false);
    renderer.domElement.addEventListener('webglcontextlost', onLost);
    renderer.domElement.addEventListener('webglcontextrestored', onRestored);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xc7956d);
    scene.fog = new THREE.FogExp2(0xc7956d, 0.0048);

    const skyDome = createCartoonSkyDome();
    scene.add(skyDome.mesh);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmrem.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();
    pmrem.dispose();

    const hemi = new THREE.HemisphereLight(0x9fb8d1, 0x6b3d24, 0.85);
    scene.add(hemi);

    const sun = new THREE.DirectionalLight(0xffe1b3, 2.75);
    sun.position.set(22, 22, -48);
    sun.castShadow = !isSoftware;
    if (!isSoftware) {
      sun.shadow.mapSize.set(1024, 1024);
      sun.shadow.camera.near = 4;
      sun.shadow.camera.far = 115;
      const d = 28;
      sun.shadow.camera.left = -d;
      sun.shadow.camera.right = d;
      sun.shadow.camera.top = d;
      sun.shadow.camera.bottom = -d;
      sun.shadow.bias = -0.0005;
      sun.shadow.normalBias = 0.02;
      sun.shadow.radius = 2.5;
    }
    scene.add(sun);

    // Grounded golden-hour horizon sun disc + subtle atmospheric haze halo
    const sunDiscGeo = new THREE.CircleGeometry(13, 24);
    const sunDiscMat = new THREE.MeshBasicMaterial({
      color: 0xffe8b8,
      fog: false,
      toneMapped: false,
    });
    const sunDisc = new THREE.Mesh(sunDiscGeo, sunDiscMat);
    sunDisc.position.set(16, 17, -195);

    const sunHaloGeo = new THREE.RingGeometry(13, 26, 28);
    const sunHaloMat = new THREE.MeshBasicMaterial({
      color: 0xc79369,
      transparent: true,
      opacity: 0.28,
      fog: false,
      toneMapped: false,
    });
    const sunHalo = new THREE.Mesh(sunHaloGeo, sunHaloMat);
    sunHalo.position.set(16, 17, -195.2);
    scene.add(sunDisc, sunHalo);

    const camera = new THREE.PerspectiveCamera(50, width / height, 0.25, 250);
    camera.position.set(4.1, 2.25, 6.2);
    camera.lookAt(0, 1.15, -3.5);

    const env = createHighwayEnvironment(renderer.capabilities.getMaxAnisotropy());
    scene.add(env.root);

    let truckRig = createHighwayPickupTruck(
      propsRef.current.selectedTrack,
      propsRef.current.rigUpgrades,
      propsRef.current.primaryGender,
      propsRef.current.crewName
    );
    truckRig.root.position.set(0, 0, 0);
    truckRig.root.rotation.y = -0.22;
    scene.add(truckRig.root);

    const handleResize = () => {
      if (!container) return;
      const w = Math.max(320, container.clientWidth);
      const h = Math.max(360, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    const ro = new ResizeObserver(handleResize);
    ro.observe(container);

    const _camPos = new THREE.Vector3(4.1, 2.25, 6.2);
    const _camLook = new THREE.Vector3(0, 1.15, -3.5);

    let elapsed = 0;
    let wheelAngle = 0;
    let lastTime = performance.now();
    let rafId = 0;
    let swTimerId = 0;
    let disposed = false;
    let horizonRig: PhotorealHorizonRig | null = null;

    // Preload photorealistic Zaka horizon & 5-vehicle fleet sprites cleanly in the background
    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    loadPhotorealHorizonCanvas()
      .then((canvas) => {
        if (disposed) return;
        horizonRig = createPhotorealHorizonBackdrop(canvas, maxAniso);
        scene.add(horizonRig.mesh);
        skyDome.mesh.visible = false;
        sunDisc.visible = false;
        sunHalo.visible = false;
      })
      .catch(() => {
        // Fallback to procedural skyDome cleanly
      });
    void loadPhotorealPickupSprites().catch(() => {});
    loadPhotorealFleetSprites()
      .then((fleet) => {
        if (disposed) return;
        const activeSprite = getFleetVehicleSprite(fleet, propsRef.current.selectedVehicle);
        if (!activeSprite) return;
        scene.remove(truckRig.root);
        truckRig.dispose();
        truckRig = createPhotorealVehicleRig(
          activeSprite,
          propsRef.current.selectedTrack,
          propsRef.current.rigUpgrades,
          propsRef.current.primaryGender,
          propsRef.current.crewName,
          propsRef.current.selectedVehicle
        );
        truckRig.root.position.set(0, 0, 0);
        truckRig.root.rotation.y = 0;
        scene.add(truckRig.root);
      })
      .catch(() => {});

    const glCtx = renderer.getContext();
    const isWebGL2 =
      typeof WebGL2RenderingContext !== 'undefined' && glCtx instanceof WebGL2RenderingContext;

    const afterDraw = (next: () => void) => {
      if (disposed) return;
      if (isSoftware && isWebGL2) {
        const sync = glCtx.fenceSync(glCtx.SYNC_GPU_COMMANDS_COMPLETE, 0);
        glCtx.flush();
        const check = () => {
          if (disposed) {
            if (sync) glCtx.deleteSync(sync);
            return;
          }
          const st = sync ? glCtx.clientWaitSync(sync, 0, 0) : glCtx.ALREADY_SIGNALED;
          if (st === glCtx.TIMEOUT_EXPIRED) {
            swTimerId = window.setTimeout(check, 20);
          } else {
            if (sync) glCtx.deleteSync(sync);
            swTimerId = window.setTimeout(next, 60);
          }
        };
        swTimerId = window.setTimeout(check, 20);
      } else if (isSoftware) {
        swTimerId = window.setTimeout(next, 80);
      } else {
        rafId = window.requestAnimationFrame(next);
      }
    };

    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      elapsed += dt;

      // Smooth sunset cruise/idle along the Zaka highway
      const cruiseSpeed = 8.5;
      const distDelta = cruiseSpeed * dt;
      env.updateScroll(distDelta, elapsed);

      // Subtle engine idle + suspension cruise ripple
      truckRig.chassisGroup.position.y =
        Math.sin(elapsed * 22) * 0.004 + Math.sin(elapsed * 2.1) * 0.015;
      truckRig.chassisGroup.rotation.z = Math.sin(elapsed * 0.9) * 0.008;
      truckRig.brakeMat.emissiveIntensity = 1.1 + Math.sin(elapsed * 2.5) * 0.25;

      wheelAngle -= distDelta / 0.45;
      for (const w of truckRig.wheels) {
        w.rotation.x = wheelAngle;
      }

      truckRig.updateExhaust(dt, elapsed, cruiseSpeed, false);

      // Slow cinematic hero orbit around the idling truck
      _camPos.x = Math.sin(elapsed * 0.22) * 1.45 + 3.6;
      _camPos.y = 2.15 + Math.sin(elapsed * 0.35) * 0.14;
      _camPos.z = 5.9 + Math.cos(elapsed * 0.22) * 0.75;
      camera.position.copy(_camPos);

      _camLook.set(0, 1.15, -3.2);
      camera.lookAt(_camLook);

      renderer.render(scene, camera);
      afterDraw(tick);
    };

    if (isSoftware) {
      swTimerId = window.setTimeout(tick, 16);
    } else {
      rafId = window.requestAnimationFrame(tick);
    }

    return () => {
      disposed = true;
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(swTimerId);
      ro.disconnect();
      renderer.domElement.removeEventListener('webglcontextlost', onLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onRestored);

      skyDome.dispose();
      env.dispose();
      truckRig.dispose();
      if (horizonRig) {
        scene.remove(horizonRig.mesh);
        horizonRig.dispose();
        horizonRig = null;
      }
      sunDiscGeo.dispose();
      sunDiscMat.dispose();
      sunHaloGeo.dispose();
      sunHaloMat.dispose();
      envTarget.dispose();
      renderer.dispose();
    };
  }, []);

  return (
    <section
      aria-label="Zaka Turf & Pass Arena Title Screen"
      className="relative min-h-screen w-full overflow-hidden bg-[#0B0E14] text-[#F4F1EA] flex flex-col justify-between"
    >
      {/* Live 3D Sunset Highway & Double-Cab Pickup Background */}
      <div className="absolute inset-0">
        {webglUnavailable ? (
          <img
            src={PHOTOREAL_HIGHWAY_BACKDROP_SRC}
            alt="Zaka Pass Highway sunset vista"
            className="h-full w-full object-cover object-center opacity-75"
          />
        ) : (
          <div ref={mountRef} className="h-full w-full" />
        )}

        {/* Sleek dark gradient overlay (no backdrop-blur over active WebGL canvas) */}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0B0E14] via-[#0B0E14]/55 to-[#0B0E14]/75" />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#0B0E14]/80 via-[#0B0E14]/35 to-[#0B0E14]/75" />
      </div>

      {/* Top Audio Toggle Strip */}
      <div className="relative z-10 mx-auto flex w-full max-w-7xl items-center justify-between px-4 pt-4 sm:px-6 sm:pt-6">
        <div className="text-xs font-bold uppercase tracking-[0.22em] text-amber-300/90">
          Masvingo · Zaka District
        </div>

        <button
          type="button"
          onClick={onToggleMute}
          aria-label={muted ? 'Unmute arcade sound effects' : 'Mute arcade sound effects'}
          className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-white/15 bg-[#0B0E14]/85 px-3 text-xs font-semibold text-slate-200 transition hover:border-amber-400/50 hover:text-white whitespace-nowrap shrink-0"
        >
          {muted ? (
            <VolumeX className="h-4 w-4 text-slate-400" aria-hidden="true" />
          ) : (
            <Volume2 className="h-4 w-4 text-amber-400" aria-hidden="true" />
          )}
          <span>{muted ? 'Audio Muted' : 'Audio Ready'}</span>
        </button>
      </div>

      {/* Centered GTA-Style Emblem, Title & Launch Actions */}
      <div className="relative z-10 mx-auto flex w-full max-w-4xl flex-col items-center justify-center px-4 py-8 text-center">
        {/* GTA-Style Crest Emblem */}
        <div className="mb-5 inline-flex items-center gap-2.5 rounded-xl border-2 border-amber-400/80 bg-[#0B0E14]/88 px-4 py-2 shadow-[0_0_28px_rgba(245,158,11,0.28)]">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-amber-400 to-amber-600 text-black shadow-inner">
            <Shield className="h-5 w-5 fill-black/15 stroke-[2.4]" aria-hidden="true" />
          </div>
          <span className="font-display text-sm sm:text-base font-extrabold tracking-[0.18em] text-amber-300 uppercase">
            Zaka Turf Edition
          </span>
        </div>

        {/* Bold GTA-Style Title Lockup */}
        <h1
          className="font-display text-5xl sm:text-7xl lg:text-8xl font-extrabold uppercase tracking-wider text-[#F4F1EA] leading-[0.94]"
          style={{
            textShadow: '0 6px 26px rgba(0, 0, 0, 0.85), 0 0 38px rgba(245, 158, 11, 0.22)',
          }}
        >
          ZAKA TURF <span className="text-amber-400">&amp;</span> PASS ARENA
        </h1>

        <p className="mt-4 max-w-2xl text-sm sm:text-lg font-medium tracking-wide text-slate-200 drop-shadow-[0_2px_10px_rgba(0,0,0,0.9)]">
          Zaka District Schools Hub · Respect Is Earned. Passing Is Power.
        </p>

        {/* Primary & Secondary Launch Actions */}
        <div className="mt-8 flex flex-col items-center justify-center gap-3.5 w-full">
          <button
            type="button"
            onClick={onEnterArena}
            className="inline-flex min-h-[56px] w-full sm:w-auto items-center justify-center gap-2.5 rounded-xl border border-amber-300 bg-gradient-to-r from-amber-400 via-amber-500 to-amber-400 px-10 py-3.5 text-base sm:text-lg font-extrabold tracking-wide text-black shadow-[0_0_32px_rgba(245,158,11,0.48)] transition hover:brightness-110 active:scale-[0.98] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-amber-300"
          >
            <span>▶ ENTER ARENA</span>
          </button>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 w-full sm:w-auto">
            <button
              type="button"
              onClick={() => void handleInstallAppClick()}
              className="inline-flex min-h-[48px] w-full sm:w-auto items-center justify-center gap-2 rounded-xl border border-sky-400/65 bg-[#0B0E14]/90 px-5 py-3 text-sm font-bold text-sky-100 shadow-lg transition hover:border-sky-300 hover:bg-sky-500/20 hover:text-white active:scale-[0.98] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-sky-400"
            >
              {pwaInstall.isInstalled ? (
                <>
                  <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" aria-hidden="true" />
                  <span>✅ App Installed (APK / PC Options)</span>
                </>
              ) : (
                <>
                  <Zap className="h-4 w-4 text-sky-300 shrink-0" aria-hidden="true" />
                  <span>⚡ Install App on This Device</span>
                </>
              )}
            </button>

            <button
              type="button"
              disabled={exportingHtml}
              onClick={() => void handleDownloadOfflineHtmlClick()}
              className="inline-flex min-h-[48px] w-full sm:w-auto items-center justify-center gap-2 rounded-xl border border-emerald-400/65 bg-[#0B0E14]/90 px-5 py-3 text-sm font-bold text-emerald-200 shadow-lg transition hover:border-emerald-300 hover:bg-emerald-500/20 hover:text-white active:scale-[0.98] disabled:opacity-65 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-emerald-400"
            >
              {exportingHtml ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin text-emerald-300 shrink-0" aria-hidden="true" />
                  <span>Building Offline HTML...</span>
                </>
              ) : (
                <>
                  <Download className="h-4 w-4 text-emerald-300 shrink-0" aria-hidden="true" />
                  <span>📲 Download Offline HTML</span>
                </>
              )}
            </button>
          </div>

          {exportNote && (
            <div className="inline-flex flex-wrap items-center justify-center gap-2 rounded-lg border border-emerald-400/50 bg-[#0B0E14]/92 px-3.5 py-2 text-xs font-semibold text-emerald-200">
              <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" aria-hidden="true" />
              <span>
                Saved {exportNote.fileName} ({Math.max(1, Math.round(exportNote.sizeBytes / 1024))} KB ·{' '}
                {exportNote.questionCount} Qs)
              </span>
              <button
                type="button"
                onClick={onOpenOfflineDownload}
                className="underline text-amber-300 hover:text-amber-200 ml-1"
              >
                .APK / .EXE Options
              </button>
            </div>
          )}

          {exportError && (
            <div className="rounded-lg border border-red-500/50 bg-[#0B0E14]/92 px-3.5 py-2 text-xs text-red-200">
              {exportError}
            </div>
          )}
        </div>
      </div>

      {/* Permanently Hardcoded Authorship Strip (No Edit Option) */}
      <footer className="relative z-10 border-t border-white/10 bg-[#090C11]/90 py-4 px-4 text-center">
        <p className="text-xs sm:text-sm font-semibold tracking-wide text-slate-200">
          Created by Lawson Chiwara · Zaka District Schools Hub
        </p>
      </footer>
    </section>
  );
};

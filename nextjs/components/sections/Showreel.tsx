'use client';

import { useEffect, useRef, useState, type CSSProperties } from 'react';
import gsap from 'gsap';
import { MotionPathPlugin } from 'gsap/MotionPathPlugin';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';

gsap.registerPlugin(useGSAP, ScrollTrigger, MotionPathPlugin);

export interface ShowreelMediaConfig {
  src: string;
  poster?: string;
  initialAspectRatio?: number;
  title: string;
}

/** Easily replaceable showreel source (currently a featured project film; ready for full agency showreel). */
const SHOWREEL_MEDIA: ShowreelMediaConfig = {
  src: '/videos/showreel.mp4',
  poster: '/images/showreel-poster.webp',
  initialAspectRatio: 1080 / 1920,
  title: 'Cliqover featured film',
};

/** showreel (S06): 5-phase 3D Edge-to-Face Reveal + Cinema + Exit into #method */
export default function Showreel() {
  const sectionRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const washRef = useRef<HTMLDivElement>(null);
  const topLineRef = useRef<HTMLSpanElement>(null);
  const botLineRef = useRef<HTMLSpanElement>(null);

  // Nested 3D transform wrappers (separated for independent tuning)
  const trajRef = useRef<HTMLDivElement>(null);
  const rotRef = useRef<HTMLDivElement>(null);
  const scaleRef = useRef<HTMLDivElement>(null);
  const edgeSpecRef = useRef<HTMLSpanElement>(null);
  const rimRef = useRef<HTMLSpanElement>(null);
  const glareRef = useRef<HTMLDivElement>(null);

  const videoRef = useRef<HTMLVideoElement>(null);
  const assetCanvasRef = useRef<HTMLCanvasElement>(null);
  const phoneGroupRef = useRef<import('three').Group | null>(null);
  const phoneScreenRef = useRef<import('three').MeshBasicMaterial | null>(null);
  const phoneRotationRef = useRef({ x: 8, y: -137, z: -88 });
  const revealProgressRef = useRef(0);
  const controlsRef = useRef<HTMLDivElement>(null);
  const dotRef = useRef<HTMLSpanElement>(null);

  const [aspectRatio, setAspectRatio] = useState<number>(SHOWREEL_MEDIA.initialAspectRatio ?? 9 / 16);
  const [shouldLoadVideo, setShouldLoadVideo] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const userPaused = useRef(false);
  const playbackWindow = useRef(false);
  const [isMuted, setIsMuted] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const syncPhoneRotation = () => {
    const rot = rotRef.current;
    if (!rot) return;
    const { x, y, z } = phoneRotationRef.current;
    const phone = phoneGroupRef.current;
    if (phone) {
      phone.rotation.set(x * Math.PI / 180, y * Math.PI / 180, z * Math.PI / 180, 'ZYX');
      gsap.set(rot, { rotationX: 0, rotationY: 0, rotationZ: 0 });
    } else {
      gsap.set(rot, { rotationX: x, rotationY: y, rotationZ: z });
    }
  };

  useEffect(() => {
    const canvas = assetCanvasRef.current;
    const video = videoRef.current;
    if (!shouldLoadVideo || !canvas || !video || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    let disposed = false;
    let frame = 0;
    let observer: IntersectionObserver;
    let cleanup = () => {};

    const mount = async () => {
      const THREE = await import('three');
      const { createSmartphone, createStudioEnvironment } = await import('@/components/ui/showreel-phone-asset');
      if (disposed) return;
      let renderer: import('three').WebGLRenderer;
      try {
        renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
      } catch {
        return;
      }
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      const scene = new THREE.Scene();
      const environment = createStudioEnvironment(renderer);
      scene.environment = environment.texture;
      const phone = createSmartphone(video);
      scene.add(phone.group);
      phoneGroupRef.current = phone.group;
      phoneScreenRef.current = phone.screenMaterial;
      phone.screenMaterial.color.setScalar(Math.max(0, Math.min(1, (revealProgressRef.current - 0.535) / 0.075)));
      syncPhoneRotation();
      scene.add(new THREE.HemisphereLight(0xe6e9f4, 0x222229, 2.1));
      const key = new THREE.DirectionalLight(0xf7f7ff, 3.3);
      key.position.set(-5, 9, 12);
      scene.add(key);
      const rim = new THREE.DirectionalLight(0xffffff, 2.8);
      rim.position.set(6, 2, -9);
      scene.add(rim);
      const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 100);
      camera.position.z = 25.5;
      const resize = () => {
        const width = canvas.clientWidth;
        const height = canvas.clientHeight;
        renderer.setSize(width, height, false);
        camera.aspect = width / height;
        camera.updateProjectionMatrix();
      };
      const sizeObserver = new ResizeObserver(resize);
      sizeObserver.observe(canvas);
      resize();
      let visible = false;
      const draw = () => {
        frame = 0;
        if (!visible || disposed) return;
        renderer.render(scene, camera);
        frame = requestAnimationFrame(draw);
      };
      observer = new IntersectionObserver(([entry]) => {
        visible = Boolean(entry?.isIntersecting);
        if (visible && !frame) frame = requestAnimationFrame(draw);
      }, { rootMargin: '150px' });
      observer.observe(canvas);
      canvas.parentElement?.setAttribute('data-phone-asset', 'ready');
      cleanup = () => {
        sizeObserver.disconnect();
        observer.disconnect();
        cancelAnimationFrame(frame);
        canvas.parentElement?.removeAttribute('data-phone-asset');
        phoneGroupRef.current = null;
        phoneScreenRef.current = null;
        syncPhoneRotation();
        phone.dispose();
        environment.dispose();
        renderer.dispose();
      };
    };
    mount().catch(() => {});
    return () => { disposed = true; cleanup(); };
  }, [shouldLoadVideo]);

  useEffect(() => {
    const onFullscreenChange = () => setIsFullscreen(document.fullscreenElement === videoRef.current && Boolean(videoRef.current));
    document.addEventListener('fullscreenchange', onFullscreenChange);

    const section = sectionRef.current;
    let observer: IntersectionObserver | null = null;
    if (section && 'IntersectionObserver' in window) {
      observer = new IntersectionObserver(
        (entries) => {
          const entry = entries[0];
          if (!entry) return;
          if (entry.isIntersecting) {
            setShouldLoadVideo(true);
            const vid = videoRef.current;
            if (vid && vid.paused && playbackWindow.current && !userPaused.current) vid.play().catch(() => {});
          } else {
            const vid = videoRef.current;
            if (vid && !vid.paused) vid.pause();
          }
        },
        { rootMargin: '400px 0px', threshold: 0.01 }
      );
      observer.observe(section);
    } else {
      setShouldLoadVideo(true);
    }

    return () => {
      document.removeEventListener('fullscreenchange', onFullscreenChange);
      observer?.disconnect();
    };
  }, []);

  const handleLoadedMetadata = () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth || !video.videoHeight) return;
    setAspectRatio(video.videoWidth / video.videoHeight);
    ScrollTrigger.refresh();
  };

  const togglePlay = () => {
    const video = videoRef.current;
    if (!video) return;
    userPaused.current = !video.paused;
    if (video.paused) {
      video.play().catch(() => {});
    } else {
      video.pause();
    }
  };

  const toggleMute = () => {
    const video = videoRef.current;
    if (!video) return;
    const nextMuted = !video.muted;
    video.muted = nextMuted;
    setIsMuted(nextMuted);
    if (!nextMuted && video.paused) {
      userPaused.current = false;
      video.play().catch(() => {});
    }
  };

  const toggleFullscreen = () => {
    const video = videoRef.current as (HTMLVideoElement & { webkitEnterFullscreen?: () => void }) | null;
    if (!video) return;
    if (document.fullscreenElement === video) {
      document.exitFullscreen().catch(() => {});
      return;
    }
    if (video.requestFullscreen) {
      video.requestFullscreen().catch(() => {
        video.webkitEnterFullscreen?.();
      });
    } else {
      video.webkitEnterFullscreen?.();
    }
  };

  useGSAP(
    () => {
      if (typeof window === 'undefined') return;
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

      const section = sectionRef.current;
      const stage = stageRef.current;
      const wash = washRef.current;
      const topLine = topLineRef.current;
      const botLine = botLineRef.current;
      const traj = trajRef.current;
      const rot = rotRef.current;
      const scaleWrap = scaleRef.current;
      const edgeSpec = edgeSpecRef.current;
      const rim = rimRef.current;
      const glare = glareRef.current;
      const controls = controlsRef.current;
      const dot = dotRef.current;

      if (
        !section ||
        !stage ||
        !wash ||
        !topLine ||
        !botLine ||
        !traj ||
        !rot ||
        !scaleWrap ||
        !edgeSpec ||
        !glare ||
        !controls ||
        !dot
      ) {
        return;
      }

      const topSolid = topLine.querySelector('.showreel__solid');
      const topStroke = topLine.querySelector('.showreel__stroke');
      const botSolid = botLine.querySelector('.showreel__solid');
      const botStroke = botLine.querySelector('.showreel__stroke');

      const screenShade = section.querySelector('.showreel__screen-shade');
      const floor = section.querySelector('.showreel__shadow');
      gsap.set([topLine, botLine], { xPercent: -50, yPercent: -50 });
      gsap.set(topLine, { y: '-17vh' });
      gsap.set(botLine, { y: '17vh' });
      const camera = section.querySelector('.showreel__scene');
      const rails = section.querySelectorAll('.showreel__rail');
      gsap.set(traj, { xPercent: 0, yPercent: 0, z: -120 });
      syncPhoneRotation();
      gsap.set(scaleWrap, { scale: () => window.innerWidth < 650 ? 0.46 : 0.68 });
      gsap.set(controls, { autoAlpha: 0, y: 8 });
      gsap.set(screenShade, { opacity: 1 });

      const entry = gsap.timeline();
      entry.from(topLine, { x: '-9vw', autoAlpha: 0, duration: 0.18 }, 0)
        .from(botLine, { x: '9vw', autoAlpha: 0, duration: 0.18 }, 0)
        .from([traj, floor], { autoAlpha: 0, duration: 0.12 }, 0.06);

      // The rail catches the light before the glass faces the viewer.
      const master = gsap.timeline({ onUpdate() {
        const progress = this.progress();
        revealProgressRef.current = progress;
        phoneScreenRef.current?.color.setScalar(Math.max(0, Math.min(1, (progress - 0.535) / 0.075)));
        const open = progress >= 0.55 && progress < 0.84;
        if (playbackWindow.current === open) return;
        playbackWindow.current = open;
        const film = videoRef.current;
        if (!film) return;
        if (!open) film.pause();
        else if (!userPaused.current) film.play().catch(() => {});
      } });
      // One continuous track. The rail leads the bank and the glass turns last.
      master.to(traj, {
        motionPath: { path: [
          { xPercent: 0, yPercent: 0 }, { xPercent: -13, yPercent: 12 },
          { xPercent: 12, yPercent: 6 }, { xPercent: 17, yPercent: -2 },
          { xPercent: 7, yPercent: -4 }, { xPercent: -1.2, yPercent: -0.7 },
          { xPercent: 0, yPercent: 0 },
        ], curviness: 1.15 },
        duration: 0.56, ease: 'sine.inOut',
      }, 0)
        .to(traj, { z: 76, duration: 0.29, ease: 'sine.inOut' }, 0.10)
        .to(traj, { z: 0, duration: 0.17, ease: 'sine.inOut' }, 0.39)
        .to(camera, { perspectiveOrigin: '60% 43%', duration: 0.3, ease: 'sine.inOut' }, 0.05)
        .to(camera, { perspectiveOrigin: '50% 50%', duration: 0.22, ease: 'sine.inOut' }, 0.35)
        .to(phoneRotationRef.current, { x: -6, y: -120, z: -81, duration: 0.15, ease: 'sine.inOut', onUpdate: syncPhoneRotation }, 0.055)
        .to(phoneRotationRef.current, { y: -76, duration: 0.10, ease: 'sine.inOut', onUpdate: syncPhoneRotation }, 0.16)
        .to(phoneRotationRef.current, { x: 9, y: 3, z: 2.4, duration: 0.27, ease: 'power2.inOut', onUpdate: syncPhoneRotation }, 0.205)
        .to(phoneRotationRef.current, { x: 0, y: 0, z: 0, duration: 0.12, ease: 'sine.inOut', onUpdate: syncPhoneRotation }, 0.475)
        .to(scaleWrap, { scale: 1, duration: 0.34, ease: 'sine.inOut' }, 0.18)
        .fromTo(rails, { backgroundPosition: '50% 0%' }, { backgroundPosition: '50% 100%', duration: 0.39, ease: 'sine.inOut' }, 0.04)
        .to(edgeSpec, { xPercent: 270, duration: 0.24, ease: 'sine.inOut' }, 0.05)
        .fromTo(floor, { xPercent: -18, scaleX: 0.78 }, { xPercent: 8, scaleX: 0.46, opacity: 0.18, duration: 0.32, ease: 'sine.inOut' }, 0.05)
        .fromTo(glare, { xPercent: 0, opacity: 0 }, { xPercent: 160, opacity: 0.85, duration: 0.17 }, 0.29)
        .to(glare, { xPercent: 248, opacity: 0, duration: 0.13 }, 0.46)
        .to(topLine, { x: '-30.5vw', y: '-11vh', scale: 0.88, duration: 0.32, ease: 'sine.inOut' }, 0.055)
        .to(botLine, { x: '30.5vw', y: '12vh', scale: 0.96, duration: 0.30, ease: 'sine.inOut' }, 0.15)
        .to(topSolid, { opacity: 0, duration: 0.15 }, 0.14)
        .to(topStroke, { opacity: 0.42, duration: 0.15 }, 0.14)
        .to(botSolid, { opacity: 0, duration: 0.15 }, 0.37)
        .to(botStroke, { opacity: 0.52, duration: 0.15 }, 0.37)
        .to(screenShade, { opacity: 0, duration: 0.075, ease: 'power2.inOut' }, 0.535)
        .to(controls, { autoAlpha: 1, y: 0, duration: 0.045 }, 0.60)
        .to(controls, { autoAlpha: 0, duration: 0.045 }, 0.79)
        .to([floor, topLine, botLine], { autoAlpha: 0, duration: 0.11 }, 0.80)
        .to(scaleWrap, { scale: 0.07, autoAlpha: 0, duration: 0.16, ease: 'power2.inOut' }, 0.82)
        .to(wash, { opacity: 1, duration: 0.16, ease: 'sine.inOut' }, 0.84)
        .to(dot, { opacity: 1, scale: 1, duration: 0.08 }, 0.92);
      if (rim) master.fromTo(rim, { opacity: 0.35 }, { opacity: 1, backgroundPosition: '100% 80%', duration: 0.37 }, 0.08);

      // The previous sticky section clears the viewport before the showreel entrance starts.
      gsap.timeline({ scrollTrigger: {
        trigger: section, start: 'top top', end: '+=301%', pin: stage,
        scrub: 0.38, invalidateOnRefresh: true,
      } }).add(entry, 0).add(master, '>');
    },
    { scope: sectionRef }
  );

  return (
    <section
      ref={sectionRef}
      id="showreel"
      data-8b-section="showreel"
      aria-labelledby="showreel-title"
    >
      <div ref={stageRef} className="showreel__stage">
        <div ref={washRef} className="showreel__wash" aria-hidden="true" />

        <span className="showreel__shadow" aria-hidden="true" />
        <h2 id="showreel-title" className="showreel__title" aria-label="Less talking. More showing.">
          <span ref={topLineRef} className="showreel__line showreel__line--top" aria-hidden="true">
            <span className="showreel__solid">
              Less talking<span className="m-dot" />
            </span>
            <span className="showreel__stroke">Less talking.</span>
          </span>
          <span ref={botLineRef} className="showreel__line showreel__line--bot" aria-hidden="true">
            <span className="showreel__solid">
              More showing<span className="m-dot" />
            </span>
            <span className="showreel__stroke">More showing.</span>
          </span>
        </h2>

        <div
          className="showreel__scene"
          style={{ '--reel-ar': String(aspectRatio) } as CSSProperties}
        >
          <div ref={trajRef} className="showreel__traj">
            <div ref={rotRef} className="showreel__rot">
              <div ref={scaleRef} className="showreel__scale">
                <div className="showreel__device">
                  <canvas ref={assetCanvasRef} className="showreel__asset" aria-hidden="true" onClick={togglePlay} />
                  {/* Milled Graphite Black Titanium chassis slices (5 optimized layers) */}
                  {[-6, -3, 0, 3, 6].map((z) => (
                    <span
                      key={z}
                      className="showreel__chassis-slice"
                      style={{ transform: `translateZ(${z}px)` }}
                      aria-hidden="true"
                    />
                  ))}

                  <span className="showreel__rail showreel__rail--left" aria-hidden="true" />
                  <span className="showreel__rail showreel__rail--right" aria-hidden="true" />
                  {/* Tactile metallic side buttons */}
                  <span className="showreel__btn showreel__btn--action" aria-hidden="true" />
                  <span className="showreel__btn showreel__btn--vol-up" aria-hidden="true" />
                  <span className="showreel__btn showreel__btn--vol-dn" aria-hidden="true" />
                  <span className="showreel__btn showreel__btn--power" aria-hidden="true" />

                  {/* Bottom metallic edge (Phase 01 visible face) */}
                  <span className="showreel__edge--bottom" aria-hidden="true">
                    <span className="showreel__antenna showreel__antenna--l" />
                    <span className="showreel__speakers">
                      <i /><i /><i /><i />
                    </span>
                    <span className="showreel__screw" />
                    <span className="showreel__usbc" />
                    <span className="showreel__screw" />
                    <span className="showreel__speakers">
                      <i /><i /><i /><i /><i />
                    </span>
                    <span className="showreel__antenna showreel__antenna--r" />
                    <span ref={edgeSpecRef} className="showreel__edge-spec" />
                  </span>
                  <span className="showreel__face showreel__face--back" aria-hidden="true">
                    <span className="showreel__camera-plate">
                      <span className="showreel__camera-lens" />
                      <span className="showreel__camera-lens" />
                      <span className="showreel__camera-lens" />
                      <span className="showreel__camera-flash" />
                    </span>
                    <span className="showreel__back-mark" />
                  </span>

                  {/* Front titanium bezel & screen + silver-grey directional rim */}
                  <div className="showreel__face showreel__face--front">
                    <span ref={rimRef} className="showreel__rim" aria-hidden="true" />
                    <span className="showreel__speaker" aria-hidden="true" />
                    <div className="showreel__screen">
                      <div className="showreel__island" aria-hidden="true">
                        <span className="showreel__island-lens" />
                      </div>
                      <span className="showreel__screen-shade" aria-hidden="true" />
                      <div ref={glareRef} className="showreel__glare" aria-hidden="true" />
                      {shouldLoadVideo && (
                        <video
                          ref={videoRef}
                          className="showreel__video"
                          src={SHOWREEL_MEDIA.src}
                          poster={SHOWREEL_MEDIA.poster}
                          aria-label={SHOWREEL_MEDIA.title}
                          autoPlay={playbackWindow.current && !userPaused.current}
                          onPlay={() => setIsPlaying(true)}
                          onPause={() => setIsPlaying(false)}
                          muted={isMuted}
                          controls={isFullscreen}
                          loop
                          playsInline
                          preload="metadata"
                          onLoadedMetadata={handleLoadedMetadata}
                          onClick={isFullscreen ? undefined : togglePlay}
                        />
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div
            ref={controlsRef}
            className="showreel__controls"
            role="group"
            aria-label="Showreel playback controls"
          >
            <button
              type="button"
              className="showreel__ctrl"
              onClick={togglePlay}
              aria-label={isPlaying ? 'Pause video' : 'Play video'}
            >
              {isPlaying ? (
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M9 6v12M15 6v12" />
                </svg>
              ) : (
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M8 5.5v13l11-6.5z" fill="currentColor" stroke="none" />
                </svg>
              )}
            </button>

            <button
              type="button"
              className="showreel__ctrl"
              data-active={!isMuted}
              onClick={toggleMute}
              aria-label={isMuted ? 'Unmute sound' : 'Mute sound'}
              aria-pressed={!isMuted}
            >
              {isMuted ? (
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M11 5 6 9H3v6h3l5 4V5zM16 9l5 6M21 9l-5 6" />
                </svg>
              ) : (
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M11 5 6 9H3v6h3l5 4V5zM15.5 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" />
                </svg>
              )}
            </button>

            <button
              type="button"
              className="showreel__ctrl"
              onClick={toggleFullscreen}
              aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
            >
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />
              </svg>
            </button>
          </div>
        </div>

        <span ref={dotRef} className="showreel__dot" aria-hidden="true" />
      </div>
    </section>
  );
}

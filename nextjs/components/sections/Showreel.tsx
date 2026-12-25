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

/** Beats of the scroll film: the screen lights, the camera dives into it, it pulls back, the whole phone is in view. */
const SCREEN_ON = 0.36;
const DIVE = 0.42;
const PULL = 0.57;
const WHOLE = 0.68;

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
  const filmRef = useRef<HTMLCanvasElement>(null);
  /** Where the light is: `room` lifts the dark, `sweep` runs a white light across the metal, `bloom` is the crimson behind. */
  const lightRef = useRef({ room: 0.42, sweep: 0, bloom: 0 });
  const controlsRef = useRef<HTMLDivElement>(null);
  const dropRef = useRef<HTMLSpanElement>(null);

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

    // Built in short pieces with a gap between them, so scrolling can carry on in the meantime
    const gap = () => new Promise<void>((resolve) => { window.setTimeout(() => requestAnimationFrame(() => resolve()), 30); });

    const mount = async () => {
      const THREE = await import('three');
      const { createSmartphone, createStudioEnvironment } = await import('@/components/ui/showreel-phone-asset');
      await gap();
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
      await gap();
      if (disposed) { environment.dispose(); renderer.dispose(); return; }
      const phone = createSmartphone(video);
      scene.add(phone.group);
      phoneGroupRef.current = phone.group;
      phoneScreenRef.current = phone.screenMaterial;
      phone.screenMaterial.color.setScalar(Math.max(0, Math.min(1, (revealProgressRef.current - SCREEN_ON) / 0.05)));
      syncPhoneRotation();
      const sky = new THREE.HemisphereLight(0xe6e9f4, 0x222229, 2.1);
      scene.add(sky);
      const key = new THREE.DirectionalLight(0xf7f7ff, 3.3);
      key.position.set(-5, 9, 12);
      scene.add(key);
      const rim = new THREE.DirectionalLight(0xffffff, 2.8);
      rim.position.set(6, 2, -9);
      scene.add(rim);
      const sweep = new THREE.DirectionalLight(0xffffff, 0);
      scene.add(sweep);
      const glows = [-9, 9].map((x) => {
        const glow = new THREE.DirectionalLight(0xff1d16, 0);
        glow.position.set(x, -x / 3, -5);
        scene.add(glow);
        return glow;
      });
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
      // Shaders and textures go to the graphics card now, so the first frame on screen costs nothing extra.
      await gap();
      await renderer.compileAsync(scene, camera).catch(() => {});
      await gap();
      if (disposed) {
        sizeObserver.disconnect();
        phone.dispose();
        environment.dispose();
        renderer.dispose();
        return;
      }
      renderer.render(scene, camera);
      let visible = false;
      const draw = () => {
        frame = 0;
        if (!visible || disposed) return;
        const light = lightRef.current;
        sky.intensity = 2.1 * light.room;
        key.intensity = 3.3 * light.room;
        rim.intensity = 2.8 * light.room;
        scene.environmentIntensity = light.room;
        sweep.position.set(-16 + 32 * light.sweep, 9, 9);
        sweep.intensity = 34 * Math.sin(Math.PI * light.sweep);
        for (const glow of glows) glow.intensity = 11 * light.bloom;
        renderer.render(scene, camera);
        // The film at its own size, for the moment it fills the window.
        const film = filmRef.current;
        const at = revealProgressRef.current;
        if (film && at > DIVE - 0.03 && at < WHOLE + 0.02 && video.readyState > 1) film.getContext('2d')?.drawImage(video, 0, 0, film.width, film.height);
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

  // Building the phone holds the page for a moment, so it is done a few screens early, once the scrolling pauses.
  useEffect(() => {
    const section = sectionRef.current;
    if (!section || !('IntersectionObserver' in window)) return;
    let timer = 0;
    const rest = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => { stop(); setShouldLoadVideo(true); }, 800);
    };
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry?.isIntersecting) return;
      observer.disconnect();
      window.addEventListener('scroll', rest, { passive: true });
      rest();
    }, { rootMargin: '600% 0px' });
    const stop = () => {
      observer.disconnect();
      window.clearTimeout(timer);
      window.removeEventListener('scroll', rest);
    };
    observer.observe(section);
    return stop;
  }, []);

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
      const topLine = topLineRef.current;
      const botLine = botLineRef.current;
      const traj = trajRef.current;
      const rot = rotRef.current;
      const scaleWrap = scaleRef.current;
      const edgeSpec = edgeSpecRef.current;
      const rim = rimRef.current;
      const glare = glareRef.current;
      const controls = controlsRef.current;
      const drop = dropRef.current;
      const method = document.getElementById('method');
      const runner = method?.querySelector<HTMLElement>('.method__runner');

      if (
        !section ||
        !stage ||
        !topLine ||
        !botLine ||
        !traj ||
        !rot ||
        !scaleWrap ||
        !edgeSpec ||
        !glare ||
        !controls ||
        !drop ||
        !method ||
        !runner
      ) {
        return;
      }

      const screenShade = section.querySelector('.showreel__screen-shade');
      const floor = section.querySelector('.showreel__shadow');
      gsap.set([topLine, botLine], { x: 0, y: 0, xPercent: -50, yPercent: -50 });
      const bloom = section.querySelector('.showreel__bloom');
      const film = filmRef.current;
      gsap.set(botLine, { autoAlpha: 0, scale: 0.3 });
      gsap.set([traj, floor, film], { autoAlpha: 0 });
      // How much larger the phone's screen has to be to cover the window.
      const cover = () => film ? 1.04 * Math.max(stage.clientWidth / film.offsetWidth, stage.clientHeight / film.offsetHeight) : 1;
      const camera = section.querySelector('.showreel__scene');
      const rails = section.querySelectorAll('.showreel__rail');
      gsap.set(traj, { xPercent: 0, yPercent: 0, z: -120 });
      syncPhoneRotation();
      gsap.set(scaleWrap, { scale: () => window.innerWidth < 650 ? 0.46 : 0.68 });
      gsap.set(controls, { autoAlpha: 0, y: 8 });
      gsap.set(screenShade, { opacity: 1 });

      // The process section waits underneath, so the film hands over to it without an empty screen in between.
      method.style.marginTop = 'calc(-1 * max(100svh, 580px))';

      // Exit: the phone melts into one drop of the hero's crimson, the dark stage closes in on it, and the drop
      // lands on the process ring as its runner. The landing place is read live, so scroll lag can never miss it.
      const exit = { grow: 0, close: 0, land: 0 };
      const mix = (a: number, b: number, t: number) => a + (b - a) * t;
      const placeExit = () => {
        const { grow, close, land } = exit;
        const landed = land >= 1;
        const leaving = grow > 0 && !landed;
        stage.style.visibility = landed ? 'hidden' : '';
        stage.style.pointerEvents = close > 0 ? 'none' : '';
        drop.style.visibility = leaving ? 'visible' : 'hidden';
        runner.style.opacity = close > 0 && !landed ? '0' : '';
        section.toggleAttribute('data-handoff', close > 0.15); // the corners, where the logo sits, are white by then
        if (!leaving) {
          stage.style.clipPath = '';
          return;
        }
        const w = stage.clientWidth;
        const h = stage.clientHeight;
        const own = stage.getBoundingClientRect();
        const goal = runner.getBoundingClientRect();
        const x = mix(w / 2, goal.left + goal.width / 2 - own.left, land);
        const y = mix(h / 2, goal.top + goal.height / 2 - own.top, land);
        const r = mix(Math.min(w, h) * 0.17 * grow, runner.offsetWidth / 2, land);
        drop.style.transform = `translate(${x.toFixed(2)}px, ${y.toFixed(2)}px) translate(-50%, -50%) rotate(${((1 - land) * -150).toFixed(2)}deg) scale(${((2 * r) / drop.offsetWidth).toFixed(4)})`;
        stage.style.clipPath = close > 0 ? `circle(${mix(Math.hypot(w, h) / 2, Math.max(r - 0.5, 0), close).toFixed(2)}px at ${x.toFixed(2)}px ${y.toFixed(2)}px)` : '';
      };

      // On wide windows "More" and "showing" end up on either side of the phone, as large as fits.
      const words = [...botLine.querySelectorAll<HTMLElement>('.showreel__word')];
      const split = () => {
        const [more, showing] = words;
        const device = section.querySelector<HTMLElement>('.showreel__device');
        if (!more || !showing || !device || window.innerWidth < 900) return { scale: 1, more: 0, showing: 0 };
        const clear = device.offsetHeight * 0.24 + 28; // half the phone, and some air
        const scale = Math.min(1, (stage.clientWidth / 2 - clear - 24) / showing.offsetWidth);
        const half = botLine.offsetWidth / 2;
        return { scale, more: -clear / scale - (more.offsetWidth - half), showing: clear / scale - (half - showing.offsetWidth) };
      };

      const entry = gsap.timeline();
      entry.from(topLine, { scale: 1.3, autoAlpha: 0, duration: 0.14, ease: 'power2.out' }, 0);

      // The rail catches the light before the glass faces the viewer.
      const master = gsap.timeline({ onUpdate() {
        const progress = this.time(); // the film's own beats, whatever the length of the exit after them
        revealProgressRef.current = progress;
        phoneScreenRef.current?.color.setScalar(Math.max(0, Math.min(1, (progress - SCREEN_ON) / 0.05)));
        const open = progress >= SCREEN_ON && progress < 0.84;
        if (playbackWindow.current === open) return;
        playbackWindow.current = open;
        const film = videoRef.current;
        if (!film) return;
        if (!open) film.pause();
        else if (!userPaused.current) film.play().catch(() => {});
      } });
      // One continuous track, in the dark: the rail leads the bank and the glass turns last.
      const arrival = gsap.timeline();
      arrival.to(traj, {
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
        .to(screenShade, { opacity: 0, duration: 0.075, ease: 'power2.inOut' }, 0.5);
      if (rim) arrival.fromTo(rim, { opacity: 0.35 }, { opacity: 1, backgroundPosition: '100% 80%', duration: 0.37 }, 0.08);

      const light = lightRef.current;
      master.add(arrival.timeScale(1.42), 0)
        // "Less talking" goes quiet, and the phone is there in the dark.
        .to(topLine, { scale: 0.06, duration: 0.12, ease: 'power2.inOut' }, 0)
        .to(topLine, { autoAlpha: 0, duration: 0.03 }, 0.09)
        .to([traj, floor], { autoAlpha: 1, duration: 0.05 }, 0.05)
        .to(light, { sweep: 1, duration: 0.2, ease: 'sine.inOut' }, 0.06)
        // Crimson comes up behind it, and "More showing" with it.
        .to(light, { bloom: 1, duration: 0.18, ease: 'sine.inOut' }, 0.12)
        .to(light, { room: 1, duration: 0.18, ease: 'sine.inOut' }, 0.22)
        .fromTo(bloom, { autoAlpha: 0, scale: 0.35 }, { autoAlpha: 1, scale: 1, duration: 0.2, ease: 'sine.inOut' }, 0.17)
        .to(botLine, { autoAlpha: 1, duration: 0.05 }, 0.18)
        .to(botLine, { scale: () => split().scale, duration: 0.2, ease: 'power2.out' }, 0.18)
        .to(words, { x: (i: number) => (i ? split().showing : split().more), duration: 0.2, ease: 'power2.out' }, 0.18)
        // Into the film until it is all there is, then back out to the whole phone.
        .to(film, { autoAlpha: 1, duration: 0.012 }, DIVE - 0.012)
        .to(scaleWrap, { scale: cover, duration: 0.1, ease: 'power2.inOut' }, DIVE)
        .to(botLine, { scale: () => split().scale * 1.5, duration: 0.1, ease: 'power2.in' }, DIVE)
        .set(botLine, { autoAlpha: 0 }, DIVE + 0.1)
        .to(scaleWrap, { scale: 1, duration: WHOLE - PULL, ease: 'power2.inOut' }, PULL)
        .to(film, { autoAlpha: 0, duration: 0.012 }, WHOLE)
        .to(light, { bloom: 0.55, duration: 0.1 }, WHOLE - 0.06)
        .to(controls, { autoAlpha: 1, y: 0, duration: 0.03 }, WHOLE)
        .to(controls, { autoAlpha: 0, duration: 0.045 }, 0.79)
        .to([floor, bloom], { autoAlpha: 0, duration: 0.11 }, 0.80)
        .to(scaleWrap, { scale: 0.07, autoAlpha: 0, duration: 0.16, ease: 'power2.inOut' }, 0.82)
        .to(exit, { grow: 1, duration: 0.12, ease: 'back.out(2.2)', onUpdate: placeExit }, 0.89)
        .to(exit, { close: 1, duration: 0.17, ease: 'power2.inOut', onUpdate: placeExit }, 0.93)
        .to(exit, { land: 1, duration: 0.14, ease: 'power2.inOut', onUpdate: placeExit }, 0.98);
      // The previous sticky section clears the viewport before the showreel entrance starts.
      gsap.timeline({ scrollTrigger: {
        trigger: section, start: 'top top', end: '+=331%', pin: stage,
        scrub: 0.38, invalidateOnRefresh: true,
      } }).add(entry, 0).add(master, '>');

      return () => {
        method.style.marginTop = '';
        runner.style.opacity = '';
        stage.style.visibility = stage.style.clipPath = stage.style.pointerEvents = '';
      };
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
        <span className="showreel__bloom" aria-hidden="true" />
        <span className="showreel__shadow" aria-hidden="true" />
        <h2 id="showreel-title" className="showreel__title" aria-label="Less talking. More showing.">
          <span ref={topLineRef} className="showreel__line showreel__line--top" aria-hidden="true">
            <span className="showreel__solid">
              Less talking<span className="m-dot" />
            </span>
          </span>
          <span ref={botLineRef} className="showreel__line showreel__line--bot" aria-hidden="true">
            <span className="showreel__solid">
              <span className="showreel__word">More</span> <span className="showreel__word">showing<span className="m-dot" /></span>
            </span>
          </span>
        </h2>

        <div
          className="showreel__scene"
          style={{ '--reel-ar': String(aspectRatio) } as CSSProperties}
        >
          <div ref={trajRef} className="showreel__traj">
            <div ref={rotRef} className="showreel__rot">
              <div ref={scaleRef} className="showreel__scale">
                <canvas ref={filmRef} className="showreel__film" width={1080} height={1920} aria-hidden="true" />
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

        <span ref={dropRef} className="showreel__drop" aria-hidden="true" />
      </div>
    </section>
  );
}

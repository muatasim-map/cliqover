'use client';

import { useEffect, useRef, useState, type CSSProperties } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';

gsap.registerPlugin(useGSAP, ScrollTrigger);

export interface ShowreelMediaConfig {
  src: string;
  poster?: string;
  initialAspectRatio?: number;
  title: string;
}

/** Easily replaceable showreel source (currently a featured project film; ready for full agency showreel). */
const SHOWREEL_MEDIA: ShowreelMediaConfig = {
  src: '/videos/showreel.mp4',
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

  const frameRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const controlsRef = useRef<HTMLDivElement>(null);
  const dotRef = useRef<HTMLSpanElement>(null);

  const [aspectRatio, setAspectRatio] = useState<number>(SHOWREEL_MEDIA.initialAspectRatio ?? 9 / 16);
  const [shouldLoadVideo, setShouldLoadVideo] = useState(false);
  const [isPlaying, setIsPlaying] = useState(true);
  const [isMuted, setIsMuted] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    const onFullscreenChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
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
            if (vid && vid.paused) vid.play().catch(() => {});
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
    if (video.paused) {
      video.play().catch(() => {});
      setIsPlaying(true);
    } else {
      video.pause();
      setIsPlaying(false);
    }
  };

  const toggleMute = () => {
    const video = videoRef.current;
    if (!video) return;
    const nextMuted = !video.muted;
    video.muted = nextMuted;
    setIsMuted(nextMuted);
    if (!nextMuted && video.paused) {
      video.play().catch(() => {});
      setIsPlaying(true);
    }
  };

  const toggleFullscreen = () => {
    const frame = frameRef.current;
    const video = videoRef.current as (HTMLVideoElement & { webkitEnterFullscreen?: () => void }) | null;
    if (document.fullscreenElement) {
      document.exitFullscreen().then(() => setIsFullscreen(false)).catch(() => {});
      return;
    }
    if (frame?.requestFullscreen) {
      frame.requestFullscreen().then(() => setIsFullscreen(true)).catch(() => {
        video?.webkitEnterFullscreen?.();
      });
    } else {
      video?.webkitEnterFullscreen?.();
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

      // Initial pre-pin state: opposing lines off-axis, device edge hidden at 90deg rotateX
      gsap.set(topLine, { xPercent: -50, yPercent: -50, x: '-14vw', y: '-17vh', rotation: 0, opacity: 0 });
      gsap.set(botLine, { xPercent: -50, yPercent: -50, x: '14vw', y: '17vh', rotation: 0, opacity: 0 });
      gsap.set(traj, { x: 0, y: 0, z: 0, opacity: 0 });
      gsap.set(rot, { rotationX: 90, rotationY: 0, rotationZ: 0 });
      gsap.set(scaleWrap, { scale: 0.52, opacity: 1 });
      gsap.set(edgeSpec, { left: '-44%', opacity: 0.9 });
      if (rim) gsap.set(rim, { opacity: 0.35 });
      gsap.set(glare, { left: '-65%', opacity: 0 });
      gsap.set(controls, { opacity: 0, y: 12, pointerEvents: 'none' });
      gsap.set(dot, { scale: 0, opacity: 0 });
      gsap.set(wash, { opacity: 0 });

      // Pre-pin entry: opposing typography settles + mysterious metallic edge materializes
      gsap
        .timeline({
          scrollTrigger: {
            trigger: section,
            start: 'top 85%',
            end: 'top top',
            scrub: 0.55,
          },
        })
        .to(topLine, { x: 0, opacity: 1, ease: 'power2.out' }, 0)
        .to(botLine, { x: 0, opacity: 1, ease: 'power2.out' }, 0)
        .to(traj, { opacity: 1, ease: 'power2.out' }, 0.15);

      /**
       * Pinned Master Timeline (+=420% scroll runway)
       * Entrance Phases 01–05 span 0.00 -> 0.62 (mapped 0–100% of entrance):
       *   Phase 01 (0–12%   -> 0.000–0.074): Mysterious edge + travelling specular highlight
       *   Phase 02 (12–25%  -> 0.074–0.155): Anticipation dip + backward Z + asymmetric tilt
       *   Phase 03 (25–55%  -> 0.155–0.341): Whimsical S-curve swoop + 12deg lean + type displacement
       *   Phase 04 (55–80%  -> 0.341–0.496): Counter-rotation + 4% scale overshoot
       *   Phase 05 (80–100% -> 0.496–0.620): Resolve axes to 0deg + settle into 9:16 cinema frame
       * Cinema Hold: 0.620 -> 0.800 (controls visible, subtle background typography drift)
       * Exit:        0.800 -> 1.000 (contraction into Cliqover red dot + white wash to #method)
       */
      const master = gsap.timeline({
        scrollTrigger: {
          trigger: section,
          start: 'top top',
          end: '+=420%',
          pin: stage,
          scrub: 0.85,
          anticipatePin: 1,
          invalidateOnRefresh: true,
        },
      });

      // --- INDEPENDENT LAYER 1: SPATIAL TRAJECTORY (traj) ---
      master
        // Phase 01 (0.000 -> 0.074): Edge poised at center
        .fromTo(
          traj,
          { x: 0, y: 0, z: 0 },
          { x: 0, y: 0, z: 0, duration: 0.074, ease: 'none', immediateRender: false },
          0
        )
        // Phase 02 (0.074 -> 0.155): Anticipation downward dip & backward Z
        .to(traj, { x: '-2.5vw', y: '4.5vh', z: -110, duration: 0.081, ease: 'power2.inOut' }, 0.074)
        // Phase 03 (0.155 -> 0.341): Smooth asymmetric S-shaped spatial swoop
        .to(
          traj,
          {
            keyframes: [
              { x: '7vw', y: '-1.5vh', z: 25, duration: 0.105, ease: 'power1.inOut' },
              { x: '3.5vw', y: '-4.5vh', z: 75, duration: 0.081, ease: 'power1.out' },
            ],
          },
          0.155
        )
        // Phase 04 (0.341 -> 0.496): Pass center gently into counter-position
        .to(traj, { x: '-2.2vw', y: '1.2vh', z: 32, duration: 0.155, ease: 'power2.inOut' }, 0.341)
        // Phase 05 (0.496 -> 0.620): Resolve cleanly to dead-center
        .to(traj, { x: 0, y: 0, z: 0, duration: 0.124, ease: 'power3.out' }, 0.496);

      // --- INDEPENDENT LAYER 2: 3D DEVICE ROTATION (rot) ---
      master
        // Phase 01 (0.000 -> 0.074): Pure horizontal edge (90deg)
        .fromTo(
          rot,
          { rotationX: 90, rotationY: 0, rotationZ: 0 },
          { rotationX: 90, rotationY: 0, rotationZ: 0, duration: 0.074, ease: 'none', immediateRender: false },
          0
        )
        // Phase 02 (0.074 -> 0.155): Subtle asymmetric tilt gathering momentum
        .to(rot, { rotationX: 97, rotationY: -9, rotationZ: -4, duration: 0.081, ease: 'power2.inOut' }, 0.074)
        // Phase 03 (0.155 -> 0.341): Reveal screen + 12deg sideways lean
        .to(
          rot,
          {
            keyframes: [
              { rotationX: 56, rotationY: -18, rotationZ: 12, duration: 0.10, ease: 'power1.inOut' },
              { rotationX: 18, rotationY: -7, rotationZ: 10, duration: 0.086, ease: 'power1.out' },
            ],
          },
          0.155
        )
        // Phase 04 (0.341 -> 0.496): Restrained counter-rotation in opposite direction
        .to(rot, { rotationX: -6, rotationY: 5, rotationZ: -4, duration: 0.155, ease: 'power2.inOut' }, 0.341)
        // Phase 05 (0.496 -> 0.620): Resolve all rotational axes to 0deg
        .to(rot, { rotationX: 0, rotationY: 0, rotationZ: 0, duration: 0.124, ease: 'power3.out' }, 0.496);

      // --- INDEPENDENT LAYER 3: SCALE (scaleWrap — uniform scale, zero scaleY compression) ---
      master
        .fromTo(
          scaleWrap,
          { scale: 0.52 },
          { scale: 0.52, duration: 0.074, ease: 'none', immediateRender: false },
          0
        )
        .to(scaleWrap, { scale: 0.48, duration: 0.081, ease: 'power2.inOut' }, 0.074)
        .to(scaleWrap, { scale: 0.86, duration: 0.186, ease: 'power2.inOut' }, 0.155)
        // Phase 04: Restrained 4% scale overshoot
        .to(scaleWrap, { scale: 1.04, duration: 0.155, ease: 'power2.out' }, 0.341)
        // Phase 05: Settle into 1.00 cinema hero frame
        .to(scaleWrap, { scale: 1, duration: 0.124, ease: 'power3.out' }, 0.496)
        // Exit (0.800 -> 1.000): Contract into Cliqover red dot
        .to(scaleWrap, { scale: 0.1, opacity: 0, duration: 0.2, ease: 'power3.inOut' }, 0.8);

      // --- INDEPENDENT LAYER 4: REFLECTIONS (metallic edge specular + screen glare) ---
      master
        // Phase 01–02: Travelling specular highlight along metallic edge
        .fromTo(
          edgeSpec,
          { left: '-44%', opacity: 0.95 },
          { left: '105%', opacity: 0.75, duration: 0.155, ease: 'power1.inOut', immediateRender: false },
          0
        )
        // Phase 03–05: Screen glass glare & titanium rim sweep synchronized with device turn
        .fromTo(
          glare,
          { left: '-65%', opacity: 0 },
          {
            keyframes: [
              { left: '12%', opacity: 0.85, duration: 0.16, ease: 'power1.inOut' },
              { left: '95%', opacity: 0, duration: 0.18, ease: 'power2.out' },
            ],
            immediateRender: false,
          },
          0.2
        );

      if (rim) {
        master.fromTo(
          rim,
          { opacity: 0.32, backgroundPosition: '0% 0%' },
          {
            keyframes: [
              { opacity: 0.85, backgroundPosition: '50% 40%', duration: 0.22, ease: 'power1.inOut' },
              { opacity: 0.45, backgroundPosition: '100% 80%', duration: 0.2, ease: 'power2.out' },
            ],
            immediateRender: false,
          },
          0.16
        );
      }

      // --- TYPOGRAPHY DISPLACEMENT, CINEMA HOLD & EXIT HANDOFF ---
      // Physical lateral + vertical displacement as emerging phone clears the center axis
      master
        .fromTo(
          topLine,
          { y: '-17vh', x: '0vw', rotation: 0 },
          {
            keyframes: [
              { y: '-22vh', x: '-16vw', rotation: -1.6, duration: 0.18, ease: 'power2.inOut' },
              { y: '-18vh', x: '-25vw', rotation: 0, duration: 0.18, ease: 'power2.out' },
            ],
            immediateRender: false,
          },
          0.16
        )
        .fromTo(
          botLine,
          { y: '17vh', x: '0vw', rotation: 0 },
          {
            keyframes: [
              { y: '22vh', x: '16vw', rotation: 1.6, duration: 0.18, ease: 'power2.inOut' },
              { y: '18vh', x: '25vw', rotation: 0, duration: 0.18, ease: 'power2.out' },
            ],
            immediateRender: false,
          },
          0.16
        )
        .to([topSolid, botSolid], { opacity: 0, duration: 0.2, ease: 'power1.inOut' }, 0.2)
        .to([topStroke, botStroke], { opacity: 0.56, duration: 0.22, ease: 'power1.inOut' }, 0.22)

        // Phase 05 / Cinema (0.58 -> 0.80): Reveal playback controls + subtle lateral drift
        .to(
          controls,
          { opacity: 1, y: 0, pointerEvents: 'auto', duration: 0.08, ease: 'power2.out' },
          0.58
        )
        .to(topLine, { x: '-27vw', duration: 0.22, ease: 'none' }, 0.58)
        .to(botLine, { x: '27vw', duration: 0.22, ease: 'none' }, 0.58)

        // Exit (0.80 -> 1.00): Fade controls & type, wash white, bloom Cliqover red dot into #method
        .to(
          controls,
          { opacity: 0, y: 10, pointerEvents: 'none', duration: 0.06, ease: 'power2.in' },
          0.79
        )
        .to([topLine, botLine], { opacity: 0, duration: 0.1, ease: 'power1.in' }, 0.8)
        .to(wash, { opacity: 1, duration: 0.16, ease: 'power2.inOut' }, 0.84)
        .to(dot, { scale: 1.35, opacity: 1, duration: 0.11, ease: 'power2.out' }, 0.85)
        .to(dot, { scale: 0.75, opacity: 0.9, duration: 0.04, ease: 'power1.inOut' }, 0.96);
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
                <div ref={frameRef} className="showreel__device">
                  {/* Milled Graphite Black Titanium chassis slices (5 optimized layers) */}
                  {[-6, -3, 0, 3, 6].map((z) => (
                    <span
                      key={z}
                      className="showreel__chassis-slice"
                      style={{ transform: `translateZ(${z}px)` }}
                      aria-hidden="true"
                    />
                  ))}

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
                  <span className="showreel__face showreel__face--back" aria-hidden="true" />

                  {/* Front titanium bezel & screen + silver-grey directional rim */}
                  <div className="showreel__face showreel__face--front">
                    <span ref={rimRef} className="showreel__rim" aria-hidden="true" />
                    <span className="showreel__speaker" aria-hidden="true" />
                    <div className="showreel__screen">
                      <div className="showreel__island" aria-hidden="true">
                        <span className="showreel__island-lens" />
                      </div>
                      <div ref={glareRef} className="showreel__glare" aria-hidden="true" />
                      {shouldLoadVideo && (
                        <video
                          ref={videoRef}
                          className="showreel__video"
                          src={SHOWREEL_MEDIA.src}
                          poster={SHOWREEL_MEDIA.poster}
                          aria-label={SHOWREEL_MEDIA.title}
                          autoPlay
                          muted={isMuted}
                          loop
                          playsInline
                          preload="none"
                          onLoadedMetadata={handleLoadedMetadata}
                          onClick={togglePlay}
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

import { useState } from 'react';
import {
    motion as Motion,
    useMotionTemplate,
    useMotionValue,
    useReducedMotion,
    useSpring,
    useTransform
} from 'framer-motion';

import watermarkPlaylist from '../assets/reveal-watermark/watermark-playlist.jpg';
import watermarkMercedes from '../assets/reveal-watermark/watermark-mercedes.jpg';
import watermarkCatGreen from '../assets/reveal-watermark/watermark-cat-green.jpg';

const AMBIENT_MOTES = [
    { id: 'm1', left: '12%', top: '26%', size: 2.5, depth: 0.16, duration: 9, delay: 0.2, tone: 'gold' },
    { id: 'm2', left: '24%', top: '72%', size: 3, depth: 0.28, duration: 11, delay: 0.8, tone: 'silver' },
    { id: 'm3', left: '34%', top: '18%', size: 2, depth: 0.14, duration: 10, delay: 0.4, tone: 'gold' },
    { id: 'm4', left: '68%', top: '20%', size: 2.5, depth: 0.22, duration: 12, delay: 1.1, tone: 'gold' },
    { id: 'm5', left: '84%', top: '34%', size: 3, depth: 0.24, duration: 9.5, delay: 0.5, tone: 'silver' },
    { id: 'm6', left: '78%', top: '74%', size: 2.5, depth: 0.3, duration: 10.5, delay: 1.3, tone: 'gold' },
    { id: 'm7', left: '16%', top: '52%', size: 2, depth: 0.2, duration: 11.5, delay: 0.7, tone: 'gold' },
    { id: 'm8', left: '62%', top: '82%', size: 2, depth: 0.18, duration: 12.5, delay: 0.3, tone: 'silver' }
];

const BURST_SPARKS = Array.from({ length: 12 }, (_, idx) => {
    const angle = ((idx / 12) * Math.PI * 1.1) - Math.PI * 1.05;
    const distance = 90 + (idx % 3) * 42;
    return {
        id: `spark-${idx}`,
        tx: Math.cos(angle) * distance,
        ty: Math.sin(angle) * distance - 24,
        size: idx % 2 === 0 ? 4 : 3
    };
});

const FloatingMote = ({ mote, pointerX, pointerY, prefersReducedMotion }) => {
    const x = useTransform(pointerX, v => v * mote.depth);
    const y = useTransform(pointerY, v => v * mote.depth);

    return (
        <Motion.span
            className={`reveal-mote reveal-mote--${mote.tone}`}
            style={{ left: mote.left, top: mote.top, x, y }}
            aria-hidden="true"
        >
            <Motion.span
                className="reveal-mote-dot"
                style={{ width: mote.size, height: mote.size }}
                initial={{ opacity: 0 }}
                animate={
                    prefersReducedMotion
                        ? { opacity: 0.32 }
                        : {
                            opacity: [0.1, 0.65, 0.18],
                            y: [0, -14, 0],
                            scale: [0.85, 1.15, 0.85]
                        }
                }
                transition={{
                    delay: mote.delay,
                    duration: prefersReducedMotion ? 0.01 : mote.duration,
                    repeat: prefersReducedMotion ? 0 : Infinity,
                    ease: 'easeInOut'
                }}
            />
        </Motion.span>
    );
};

const SurpriseReveal = ({ name, onReveal }) => {
    const [isRevealing, setIsRevealing] = useState(false);
    const [isHovered, setIsHovered] = useState(false);
    const [activeWatermark, setActiveWatermark] = useState(null);
    const prefersReducedMotion = useReducedMotion();

    const pointerX = useMotionValue(0);
    const pointerY = useMotionValue(0);
    const spotlightX = useMotionValue(50);
    const spotlightY = useMotionValue(48);

    const smoothX = useSpring(pointerX, { stiffness: 36, damping: 24 });
    const smoothY = useSpring(pointerY, { stiffness: 36, damping: 24 });
    const smoothSpotX = useSpring(spotlightX, { stiffness: 45, damping: 26 });
    const smoothSpotY = useSpring(spotlightY, { stiffness: 45, damping: 26 });

    const spotlightBg = useMotionTemplate`radial-gradient(620px circle at ${smoothSpotX}% ${smoothSpotY}%, rgba(198, 167, 107, 0.11), rgba(168, 180, 203, 0.04) 38%, transparent 72%)`;

    const cardTiltX = useTransform(smoothY, v => v * -0.35);
    const cardTiltY = useTransform(smoothX, v => v * 0.4);
    const orbShiftX = useTransform(smoothX, v => v * -0.5);
    const orbShiftY = useTransform(smoothY, v => v * -0.4);

    const revealDuration = prefersReducedMotion ? 0.05 : 1.05;

    const handleScenePointerMove = event => {
        if (event.pointerType !== 'mouse' || isRevealing) return;
        const bounds = event.currentTarget.getBoundingClientRect();
        const nx = (event.clientX - bounds.left) / bounds.width;
        const ny = (event.clientY - bounds.top) / bounds.height;

        const nextZone = nx < 0.34 ? 'left' : nx > 0.66 ? 'right' : 'center';
        setActiveWatermark(prev => (prev === nextZone ? prev : nextZone));

        if (prefersReducedMotion) return;
        pointerX.set((nx - 0.5) * 26);
        pointerY.set((ny - 0.5) * 22);
        spotlightX.set(nx * 100);
        spotlightY.set(ny * 100);
    };

    const resetPointer = () => {
        setActiveWatermark(null);
        pointerX.set(0);
        pointerY.set(0);
        spotlightX.set(50);
        spotlightY.set(48);
    };

    const handleOpen = () => {
        if (isRevealing) return;
        setActiveWatermark(null);
        setIsRevealing(true);
    };

    return (
        <Motion.main
            className="surprise-reveal-scene"
            aria-label="Interactive surprise reveal"
            onPointerMove={handleScenePointerMove}
            onPointerLeave={resetPointer}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{
                opacity: 0,
                scale: prefersReducedMotion ? 1 : 1.02
            }}
            transition={{ duration: prefersReducedMotion ? 0.05 : 0.72, ease: [0.22, 1, 0.36, 1] }}
        >
            {/* Full-bleed photographic watermark collage */}
            <Motion.div
                className={`reveal-watermark-bg${activeWatermark ? ` has-active is-active--${activeWatermark}` : ''}`}
                aria-hidden="true"
                initial={prefersReducedMotion ? { scale: 1 } : { scale: 1.05, opacity: 0.7 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ duration: prefersReducedMotion ? 0.05 : 2.2, ease: [0.22, 1, 0.36, 1] }}
            >
                <div className="reveal-watermark-grid">
                    <div className={`reveal-watermark-panel reveal-watermark-panel--left${activeWatermark === 'left' ? ' is-popped' : ''}`}>
                        <img src={watermarkPlaylist} alt="" decoding="async" />
                    </div>
                    <div className={`reveal-watermark-panel reveal-watermark-panel--center${activeWatermark === 'center' ? ' is-popped' : ''}`}>
                        <img src={watermarkMercedes} alt="" decoding="async" />
                    </div>
                    <div className={`reveal-watermark-panel reveal-watermark-panel--right${activeWatermark === 'right' ? ' is-popped' : ''}`}>
                        <img src={watermarkCatGreen} alt="" decoding="async" />
                    </div>
                </div>
                <div className="reveal-watermark-scrim" />
            </Motion.div>

            {/* Multi-layered luxury studio atmosphere */}
            <Motion.div
                className="reveal-spotlight"
                style={{ background: spotlightBg }}
                aria-hidden="true"
            />
            <div className="reveal-aurora" aria-hidden="true" />
            <div className="reveal-vignette" aria-hidden="true" />
            <div className="reveal-grain" aria-hidden="true" />

            {/* Subtle celestial orbital rings */}
            <Motion.div
                className="reveal-celestial-rings"
                style={{ x: orbShiftX, y: orbShiftY }}
                aria-hidden="true"
            >
                <svg viewBox="0 0 640 640" className="reveal-celestial-svg">
                    <defs>
                        <linearGradient id="revealRingGold" x1="0%" y1="0%" x2="100%" y2="100%">
                            <stop offset="0%" stopColor="#e8d5a8" stopOpacity="0.34" />
                            <stop offset="50%" stopColor="#c6a76b" stopOpacity="0.06" />
                            <stop offset="100%" stopColor="#a8b4c8" stopOpacity="0.22" />
                        </linearGradient>
                    </defs>
                    <circle
                        cx="320"
                        cy="320"
                        r="292"
                        fill="none"
                        stroke="url(#revealRingGold)"
                        strokeWidth="0.75"
                        strokeDasharray="4 10"
                        className="reveal-ring-spin--slow"
                    />
                    <circle
                        cx="320"
                        cy="320"
                        r="238"
                        fill="none"
                        stroke="rgba(198,167,107,0.14)"
                        strokeWidth="0.75"
                    />
                    <circle
                        cx="320"
                        cy="320"
                        r="186"
                        fill="none"
                        stroke="rgba(168,180,203,0.11)"
                        strokeWidth="0.6"
                        strokeDasharray="2 14"
                        className="reveal-ring-spin--reverse"
                    />
                </svg>
            </Motion.div>

            {/* Depth-parallax dust motes */}
            <div className="reveal-particle-field" aria-hidden="true">
                {AMBIENT_MOTES.map(mote => (
                    <FloatingMote
                        key={mote.id}
                        mote={mote}
                        pointerX={smoothX}
                        pointerY={smoothY}
                        prefersReducedMotion={prefersReducedMotion}
                    />
                ))}
            </div>

            {/* Brand Chrome */}
            <p className="reveal-edition">A MOMENT FOR YOU</p>

            {/* Centerpiece Editorial Composition */}
            <div className="reveal-content">
                <Motion.p
                    className="reveal-kicker"
                    initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: prefersReducedMotion ? 0 : 0.2, duration: prefersReducedMotion ? 0.05 : 0.7 }}
                >
                    A SMALL MYSTERY
                </Motion.p>

                <Motion.h1
                    className="reveal-title"
                    initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 16 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: prefersReducedMotion ? 0 : 0.35, duration: prefersReducedMotion ? 0.05 : 0.9, ease: [0.22, 1, 0.36, 1] }}
                >
                    A little something
                    <em>just for you.</em>
                </Motion.h1>

                <Motion.p
                    className="reveal-message"
                    initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: prefersReducedMotion ? 0 : 0.6, duration: prefersReducedMotion ? 0.05 : 0.75 }}
                >
                    Take a moment, <span>{name || 'Friend'}</span>. Something special is waiting.
                </Motion.p>

                {/* Precision Luxury Keepsake Gift Box */}
                <div className={`reveal-object-stage${isRevealing ? ' is-revealing' : ''}`}>
                    <div className="reveal-pedestal-glow" aria-hidden="true" />
                    <div className="reveal-pedestal-shadow" aria-hidden="true" />

                    {/* Golden light bloom expanding on open */}
                    <Motion.div
                        className="reveal-burst-light"
                        initial={false}
                        animate={
                            isRevealing
                                ? { opacity: [0, 0.92, 0.35, 0], scale: [0.35, 1.35, 2.5, 3.2] }
                                : isHovered
                                    ? { opacity: 0.24, scale: 0.95 }
                                    : { opacity: 0.08, scale: 0.75 }
                        }
                        transition={{ duration: revealDuration, ease: [0.22, 1, 0.36, 1] }}
                        onAnimationComplete={() => {
                            if (isRevealing) onReveal();
                        }}
                        aria-hidden="true"
                    />

                    {/* Rising sparkle particles on reveal */}
                    {isRevealing && !prefersReducedMotion && (
                        <div className="reveal-spark-burst" aria-hidden="true">
                            {BURST_SPARKS.map(spark => (
                                <Motion.span
                                    key={spark.id}
                                    className="reveal-spark"
                                    style={{ width: spark.size, height: spark.size }}
                                    initial={{ opacity: 0, x: 0, y: 0, scale: 0.4 }}
                                    animate={{
                                        opacity: [0, 1, 0.6, 0],
                                        x: spark.tx,
                                        y: spark.ty,
                                        scale: [0.4, 1.25, 0.5]
                                    }}
                                    transition={{ duration: 0.95, ease: [0.16, 1, 0.3, 1] }}
                                />
                            ))}
                        </div>
                    )}

                    <Motion.button
                        type="button"
                        className="reveal-gift-button"
                        onClick={handleOpen}
                        onPointerEnter={() => setIsHovered(true)}
                        onPointerLeave={() => setIsHovered(false)}
                        onFocus={() => setIsHovered(true)}
                        onBlur={() => setIsHovered(false)}
                        disabled={isRevealing}
                        aria-label={`Open the surprise for ${name || 'you'}`}
                        style={{
                            rotateX: prefersReducedMotion || isRevealing ? 0 : cardTiltX,
                            rotateY: prefersReducedMotion || isRevealing ? 0 : cardTiltY
                        }}
                        whileTap={isRevealing || prefersReducedMotion ? undefined : { scale: 0.965 }}
                    >
                        <Motion.div
                            className="keepsake-box"
                            animate={
                                isRevealing
                                    ? { y: 8, scale: prefersReducedMotion ? 1 : 1.08 }
                                    : prefersReducedMotion
                                        ? { y: 0 }
                                        : { y: [0, -7, 0] }
                            }
                            transition={
                                isRevealing
                                    ? { duration: 0.65, ease: [0.22, 1, 0.36, 1] }
                                    : { duration: 5.4, repeat: Infinity, ease: 'easeInOut' }
                            }
                        >
                            {/* Inner golden glow visible as lid lifts */}
                            <Motion.div
                                className="keepsake-inner-glow"
                                aria-hidden="true"
                                animate={
                                    isRevealing
                                        ? { opacity: 1, scaleY: 1.5 }
                                        : isHovered
                                            ? { opacity: 0.72, scaleY: 1.05 }
                                            : { opacity: 0.16, scaleY: 0.8 }
                                }
                                transition={{ duration: prefersReducedMotion ? 0.05 : 0.45 }}
                            />

                            {/* Symmetrical Satin Ribbon Bow + Beveled Lid */}
                            <Motion.div
                                className="keepsake-lid"
                                aria-hidden="true"
                                animate={
                                    isRevealing
                                        ? { y: -62, rotate: -9, opacity: 0 }
                                        : isHovered && !prefersReducedMotion
                                            ? { y: -11, rotate: -1.5, opacity: 1 }
                                            : { y: 0, rotate: 0, opacity: 1 }
                                }
                                transition={{ duration: prefersReducedMotion ? 0.05 : 0.55, ease: [0.22, 1, 0.36, 1] }}
                            >
                                <svg
                                    className="keepsake-bow-svg"
                                    viewBox="0 0 120 48"
                                    fill="none"
                                    aria-hidden="true"
                                >
                                    <defs>
                                        <linearGradient id="bowGoldL" x1="0%" y1="0%" x2="100%" y2="100%">
                                            <stop offset="0%" stopColor="#f0ddb4" />
                                            <stop offset="55%" stopColor="#c6a76b" />
                                            <stop offset="100%" stopColor="#856534" />
                                        </linearGradient>
                                        <linearGradient id="bowGoldR" x1="100%" y1="0%" x2="0%" y2="100%">
                                            <stop offset="0%" stopColor="#f0ddb4" />
                                            <stop offset="55%" stopColor="#c6a76b" />
                                            <stop offset="100%" stopColor="#856534" />
                                        </linearGradient>
                                    </defs>
                                    <path
                                        d="M60 40 C42 36, 18 28, 16 14 C15 4, 28 2, 42 12 C51 19, 57 30, 60 40 Z"
                                        fill="url(#bowGoldL)"
                                        stroke="#f3e3bf"
                                        strokeWidth="0.9"
                                    />
                                    <path
                                        d="M60 40 C78 36, 102 28, 104 14 C105 4, 92 2, 78 12 C69 19, 63 30, 60 40 Z"
                                        fill="url(#bowGoldR)"
                                        stroke="#f3e3bf"
                                        strokeWidth="0.9"
                                    />
                                    <path
                                        d="M60 39 C46 31, 30 22, 26 14"
                                        stroke="#5e4620"
                                        strokeOpacity="0.45"
                                        strokeWidth="1.2"
                                        strokeLinecap="round"
                                    />
                                    <path
                                        d="M60 39 C74 31, 90 22, 94 14"
                                        stroke="#5e4620"
                                        strokeOpacity="0.45"
                                        strokeWidth="1.2"
                                        strokeLinecap="round"
                                    />
                                    <ellipse
                                        cx="60"
                                        cy="39"
                                        rx="9.5"
                                        ry="7"
                                        fill="url(#bowGoldL)"
                                        stroke="#f6e7c6"
                                        strokeWidth="0.9"
                                    />
                                </svg>

                                <div className="keepsake-lid-bar">
                                    <span className="keepsake-lid-ribbon" />
                                    <span className="keepsake-lid-sheen" />
                                </div>
                            </Motion.div>

                            {/* Matte Obsidian Velvet Gift Base */}
                            <div className="keepsake-base" aria-hidden="true">
                                <span className="keepsake-ribbon-v" />
                                <span className="keepsake-ribbon-h" />
                                <span className="keepsake-shimmer" />
                                <span className="keepsake-seal">
                                    <span className="keepsake-seal-glyph">✦</span>
                                </span>
                            </div>
                        </Motion.div>
                    </Motion.button>
                </div>

                <Motion.p
                    className="reveal-instruction"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: isRevealing ? 0 : 1 }}
                    transition={{ delay: isRevealing ? 0 : 0.85, duration: prefersReducedMotion ? 0.05 : 0.5 }}
                    aria-live="polite"
                >
                    {isRevealing ? 'Unfolding your moment…' : 'Touch or click the gift to open your surprise'}
                </Motion.p>
            </div>

            <div className="reveal-footnote" aria-hidden="true">
                <span />
                <span>MADE FOR THIS MOMENT</span>
                <span />
            </div>
        </Motion.main>
    );
};

export default SurpriseReveal;

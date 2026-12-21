import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion as Motion, useReducedMotion } from 'framer-motion';
import { ArrowLeft, RotateCcw, Volume2 } from 'lucide-react';

const parseVideoSource = rawUrl => {
    const url = typeof rawUrl === 'string' ? rawUrl.trim() : '';
    if (!url) return null;

    if (url.startsWith('data:video/') || url.startsWith('blob:') || /\.(mp4|webm|ogg|mov)(\?.*)?$/i.test(url)) {
        return { kind: 'video', src: url };
    }

    // YouTube (watch, youtu.be, shorts, embed)
    const ytMatch = url.match(
        /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/
    );
    if (ytMatch) {
        return {
            kind: 'iframe',
            src: `https://www.youtube.com/embed/${ytMatch[1]}?autoplay=1&rel=0&modestbranding=1`
        };
    }

    // Google Drive share link
    const driveMatch = url.match(/drive\.google\.com\/(?:file\/d\/|open\?id=)([A-Za-z0-9_-]+)/);
    if (driveMatch) {
        return {
            kind: 'iframe',
            src: `https://drive.google.com/file/d/${driveMatch[1]}/preview`
        };
    }

    // Vimeo
    const vimeoMatch = url.match(/vimeo\.com\/(?:video\/)?(\d+)/);
    if (vimeoMatch) {
        return {
            kind: 'iframe',
            src: `https://player.vimeo.com/video/${vimeoMatch[1]}?autoplay=1`
        };
    }

    if (/^https?:\/\//i.test(url)) {
        return { kind: 'video', src: url };
    }

    return null;
};

const FinalVideoReveal = ({ videoUrl, recipientName = 'Friend', onBack, introElRef }) => {
    const prefersReducedMotion = useReducedMotion();
    const [phase, setPhase] = useState(prefersReducedMotion ? 'video' : 'intro');
    const [needsUnmute, setNeedsUnmute] = useState(false);
    const localIntroRef = useRef(null);
    const introRef = introElRef || localIntroRef;

    const videoSource = useMemo(() => parseVideoSource(videoUrl), [videoUrl]);

    useEffect(() => {
        if (phase !== 'intro') return undefined;
        const videoEl = introRef.current;
        if (!videoEl) return undefined;

        const handleEnded = () => setPhase('video');
        const handleError = () => setPhase('video');
        videoEl.addEventListener('ended', handleEnded);
        videoEl.addEventListener('error', handleError);

        // Reveal the preloaded, gesture-unlocked video element fullscreen so sound stays active
        videoEl.classList.add('intro-video-el', 'intro-video-el--active');
        videoEl.style.display = 'block';

        const attemptPlay = async () => {
            try {
                if (videoEl.paused) {
                    videoEl.currentTime = 0;
                    videoEl.muted = false;
                    videoEl.volume = 1;
                    await videoEl.play();
                }
                setNeedsUnmute(videoEl.muted);
            } catch {
                try {
                    videoEl.muted = true;
                    setNeedsUnmute(true);
                    await videoEl.play();
                } catch {
                    setPhase('video');
                }
            }
        };

        attemptPlay();

        // Safety timeout in case media stalls on very slow connections
        const fallbackTimer = window.setTimeout(() => {
            setPhase('video');
        }, 12000);

        return () => {
            window.clearTimeout(fallbackTimer);
            videoEl.removeEventListener('ended', handleEnded);
            videoEl.removeEventListener('error', handleError);
            videoEl.pause();
            videoEl.style.display = 'none';
            videoEl.classList.remove('intro-video-el--active');
        };
    }, [phase, introRef]);

    const replayIntro = () => {
        if (prefersReducedMotion) {
            setPhase('video');
            return;
        }
        const videoEl = introRef.current;
        setNeedsUnmute(false);
        setPhase('intro');
        if (videoEl) {
            videoEl.currentTime = 0;
            videoEl.muted = false;
            videoEl.volume = 1;
            videoEl.play().catch(() => {
                videoEl.muted = true;
                setNeedsUnmute(true);
                videoEl.play().catch(() => setPhase('video'));
            });
        }
    };

    const handleUnmute = () => {
        const videoEl = introRef.current;
        if (!videoEl) return;
        videoEl.muted = false;
        videoEl.volume = 1;
        setNeedsUnmute(false);
        videoEl.play().catch(() => {});
    };

    return (
        <Motion.main
            className="video-finale-scene"
            aria-label="Final surprise video"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: prefersReducedMotion ? 0.05 : 0.45 }}
        >
            <AnimatePresence mode="wait">
                {phase === 'intro' ? (
                    <Motion.div
                        key="intro-video-stage"
                        className="intro-video-stage"
                        initial={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                    >
                        {needsUnmute && (
                            <button
                                type="button"
                                className="intro-unmute-btn"
                                onClick={handleUnmute}
                            >
                                <Volume2 size={14} aria-hidden="true" />
                                Tap for sound
                            </button>
                        )}
                        <button
                            type="button"
                            className="intro-skip-btn"
                            onClick={() => setPhase('video')}
                        >
                            Skip intro
                        </button>
                    </Motion.div>
                ) : (
                    <Motion.section
                        key="video-theater"
                        className="video-theater"
                        initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, scale: 0.96, y: 12 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        transition={{ duration: prefersReducedMotion ? 0.05 : 0.75, ease: [0.22, 1, 0.36, 1] }}
                    >
                        <div className="video-theater-backlight" aria-hidden="true" />

                        <p className="video-theater-kicker">A MIDNYT ORIGINAL · FOR {recipientName.toUpperCase()}</p>

                        <div className="video-theater-frame">
                            {videoSource?.kind === 'video' ? (
                                <video
                                    className="video-theater-player"
                                    src={videoSource.src}
                                    controls
                                    playsInline
                                    autoPlay
                                    preload="metadata"
                                />
                            ) : videoSource?.kind === 'iframe' ? (
                                <iframe
                                    className="video-theater-iframe"
                                    src={videoSource.src}
                                    title={`Surprise video for ${recipientName}`}
                                    allow="autoplay; fullscreen; picture-in-picture"
                                    allowFullScreen
                                />
                            ) : (
                                <div className="video-theater-empty">
                                    <p>No surprise video has been added yet.</p>
                                    <span>Upload a clip or paste a video link under “Last Surprise Video” in /admin.</span>
                                </div>
                            )}
                        </div>

                        <div className="video-theater-actions">
                            <button
                                type="button"
                                className="video-theater-btn"
                                onClick={onBack}
                            >
                                <ArrowLeft size={16} aria-hidden="true" />
                                Back to the letter
                            </button>
                            <button
                                type="button"
                                className="video-theater-btn video-theater-btn--accent"
                                onClick={replayIntro}
                            >
                                <RotateCcw size={16} aria-hidden="true" />
                                Replay intro
                            </button>
                        </div>
                    </Motion.section>
                )}
            </AnimatePresence>
        </Motion.main>
    );
};

export default FinalVideoReveal;

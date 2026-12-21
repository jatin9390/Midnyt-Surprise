import { useEffect } from 'react';
import { motion as Motion, useReducedMotion } from 'framer-motion';

const TRAIL_ECHOES = [0, 1, 2, 3, 4];

const COMPANION_MOTES = [
    { id: 'm1', x: -72, y: -38, size: 3, delay: 1.15, tone: 'gold' },
    { id: 'm2', x: 84, y: -26, size: 2.5, delay: 1.4, tone: 'cool' },
    { id: 'm3', x: -54, y: 48, size: 2.5, delay: 1.65, tone: 'cool' },
    { id: 'm4', x: 64, y: 44, size: 3, delay: 1.85, tone: 'gold' },
    { id: 'm5', x: 14, y: -76, size: 2, delay: 2.0, tone: 'gold' },
    { id: 'm6', x: -96, y: 8, size: 2, delay: 2.15, tone: 'cool' }
];

const DarknessOpening = ({ onComplete }) => {
    const prefersReducedMotion = useReducedMotion();

    useEffect(() => {
        const durationMs = prefersReducedMotion ? 750 : 3900;
        const timer = window.setTimeout(() => {
            onComplete?.();
        }, durationMs);
        return () => window.clearTimeout(timer);
    }, [onComplete, prefersReducedMotion]);

    return (
        <Motion.section
            className="opening-scene darkness-scene"
            aria-label="Opening darkness"
            initial={{ opacity: 1 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: prefersReducedMotion ? 0.15 : 0.55, ease: [0.22, 1, 0.36, 1] }}
        >
            <Motion.div
                className="darkness-ambient-halo"
                aria-hidden="true"
                initial={{ opacity: 0.15, scale: 0.72 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{
                    delay: prefersReducedMotion ? 0 : 0.45,
                    duration: prefersReducedMotion ? 0.25 : 2.6,
                    ease: 'easeOut'
                }}
            />

            <div className="darkness-center-stage" aria-hidden="true">
                {!prefersReducedMotion &&
                    TRAIL_ECHOES.map(echo => (
                        <Motion.span
                            key={echo}
                            className="darkness-trail-echo"
                            style={{
                                width: Math.max(4, 9 - echo * 1.1),
                                height: Math.max(4, 9 - echo * 1.1)
                            }}
                            initial={{ opacity: 0, x: 0, y: 0, scale: 0.5 }}
                            animate={{
                                opacity: [0, 0.42 - echo * 0.07, 0.16 - echo * 0.02, 0],
                                x: [0, 26, -18, 0],
                                y: [0, -18, 12, 0],
                                scale: [0.6, 1, 0.85, 0.7]
                            }}
                            transition={{
                                delay: 0.3 + echo * 0.095,
                                duration: 3.1,
                                ease: [0.4, 0, 0.2, 1]
                            }}
                        />
                    ))}

                <Motion.span
                    className="darkness-lead-particle"
                    initial={{ opacity: 0, scale: 0.3, x: 0, y: 0 }}
                    animate={
                        prefersReducedMotion
                            ? { opacity: 1, scale: 1 }
                            : {
                                opacity: [0, 1, 0.95, 1],
                                scale: [0.3, 1.15, 0.95, 1.05],
                                x: [0, 26, -18, 0],
                                y: [0, -18, 12, 0]
                            }
                    }
                    transition={{
                        delay: prefersReducedMotion ? 0 : 0.2,
                        duration: prefersReducedMotion ? 0.25 : 3.25,
                        ease: [0.4, 0, 0.2, 1]
                    }}
                />

                {COMPANION_MOTES.map(mote => (
                    <Motion.span
                        key={mote.id}
                        className={`darkness-companion-mote darkness-companion-mote--${mote.tone}`}
                        style={{ width: mote.size, height: mote.size }}
                        initial={{ opacity: 0, x: mote.x * 0.55, y: mote.y * 0.55, scale: 0.4 }}
                        animate={
                            prefersReducedMotion
                                ? { opacity: 0.55, x: mote.x, y: mote.y, scale: 1 }
                                : {
                                    opacity: [0, 0.72, 0.36],
                                    x: [mote.x * 0.55, mote.x, mote.x * 1.08],
                                    y: [mote.y * 0.55, mote.y, mote.y - 10],
                                    scale: [0.4, 1, 0.85]
                                }
                        }
                        transition={{
                            delay: prefersReducedMotion ? 0 : mote.delay,
                            duration: prefersReducedMotion ? 0.2 : 1.75,
                            ease: 'easeOut'
                        }}
                    />
                ))}
            </div>
        </Motion.section>
    );
};

export default DarknessOpening;

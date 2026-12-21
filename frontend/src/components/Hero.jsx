import React, { useEffect, useState } from 'react';
import { motion as Motion, useReducedMotion } from 'framer-motion';
import Balloons from './Balloons';

const Hero = ({ name = 'Jatin' }) => {
    const [showBalloons, setShowBalloons] = useState(false);
    const prefersReducedMotion = useReducedMotion();
    const displayName = `${name || 'Friend'}.`;

    useEffect(() => {
        if (prefersReducedMotion) return undefined;

        const balloonTimer = window.setTimeout(() => {
            setShowBalloons(true);
        }, 2800);

        return () => window.clearTimeout(balloonTimer);
    }, [prefersReducedMotion]);

    return (
        <section className="hero-section" aria-label="Birthday greeting">
            <div className="hero-orbit" aria-hidden="true" />
            {showBalloons && !prefersReducedMotion && <Balloons />}

            <Motion.div
                initial={prefersReducedMotion ? false : { opacity: 0, y: 14 }}
                animate={{ y: 0, scale: 1, opacity: 1 }}
                transition={{
                    delay: prefersReducedMotion ? 0 : 0.15,
                    duration: prefersReducedMotion ? 0.01 : 0.85,
                    ease: [0.22, 1, 0.36, 1]
                }}
                className="hero-content"
            >
                <p className="hero-eyebrow">A night to remember</p>

                <h1 className="hero-title hero-title--cursive">
                    <span className="hero-write-line">
                        <Motion.span
                            className="hero-write-text"
                            initial={
                                prefersReducedMotion
                                    ? { clipPath: 'inset(0 0% 0 0)', opacity: 1 }
                                    : { clipPath: 'inset(0 100% 0 0)', opacity: 0.9, y: 6 }
                            }
                            animate={{ clipPath: 'inset(0 0% 0 0)', opacity: 1, y: 0 }}
                            transition={{
                                delay: prefersReducedMotion ? 0 : 0.35,
                                duration: prefersReducedMotion ? 0.01 : 1.75,
                                ease: [0.37, 0, 0.25, 1]
                            }}
                        >
                            Happy Birthday
                        </Motion.span>
                    </span>

                    <span className="hero-write-line hero-write-line--name">
                        <Motion.span
                            className="hero-write-name"
                            initial={
                                prefersReducedMotion
                                    ? { clipPath: 'inset(0 0% 0 0)', opacity: 1 }
                                    : { clipPath: 'inset(0 100% 0 0)', opacity: 0.95, y: 6 }
                            }
                            animate={{ clipPath: 'inset(0 0% 0 0)', opacity: 1, y: 0 }}
                            transition={{
                                delay: prefersReducedMotion ? 0 : 1.95,
                                duration: prefersReducedMotion ? 0.01 : 1.25,
                                ease: [0.37, 0, 0.25, 1]
                            }}
                        >
                            {displayName}
                        </Motion.span>
                    </span>
                </h1>

                <Motion.p
                    className="hero-recipient"
                    initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{
                        delay: prefersReducedMotion ? 0 : 2.95,
                        duration: prefersReducedMotion ? 0.01 : 0.9
                    }}
                >
                    Tonight, the story is yours
                </Motion.p>
            </Motion.div>

            <Motion.div
                initial={prefersReducedMotion ? false : { opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{
                    delay: prefersReducedMotion ? 0 : 3.4,
                    duration: prefersReducedMotion ? 0.01 : 1
                }}
            >
                <a className="hero-scroll" href="#letter">
                    <span className="scroll-line" aria-hidden="true" />
                    <span>SCROLL TO DISCOVER</span>
                </a>
            </Motion.div>
        </section>
    );
};

export default Hero;

import React, { useEffect, useRef, useState } from 'react';
import { motion as Motion, useReducedMotion } from 'framer-motion';
import TypewriterLetter from './TypewriterLetter';

import stickerRoses from '../assets/envelope-stickers/sticker-roses.jpg';
import stickerPerfumesWarm from '../assets/envelope-stickers/sticker-perfumes-warm.jpg';
import stickerMercedesNight from '../assets/envelope-stickers/sticker-mercedes-night.jpg';
import stickerCatVibes from '../assets/envelope-stickers/sticker-cat-vibes.jpg';
import stickerDeathnote from '../assets/envelope-stickers/sticker-deathnote.jpg';
import stickerLipsticks from '../assets/envelope-stickers/sticker-lipsticks.jpg';
import stickerMercedesFlowers from '../assets/envelope-stickers/sticker-mercedes-flowers.jpg';
import stickerPerfumeCollage from '../assets/envelope-stickers/sticker-perfume-collage.jpg';

const LEFT_EDGE_STICKERS = [
    {
        id: 'roses',
        src: stickerRoses,
        alt: 'Bouquet of red roses',
        caption: 'for you',
        rotate: -6,
        delay: 0.08
    },
    {
        id: 'cat-vibes',
        src: stickerCatVibes,
        alt: 'Cat wearing sunglasses under neon crown',
        caption: 'good vibes',
        rotate: 5,
        delay: 0.16
    },
    {
        id: 'perfumes-warm',
        src: stickerPerfumesWarm,
        alt: 'Curated perfume bottles',
        caption: 'scents',
        rotate: -4,
        delay: 0.24
    },
    {
        id: 'mercedes-night',
        src: stickerMercedesNight,
        alt: 'White Mercedes in a dark garage',
        caption: 'midnight',
        rotate: 6,
        delay: 0.32
    }
];

const RIGHT_EDGE_STICKERS = [
    {
        id: 'perfume-collage',
        src: stickerPerfumeCollage,
        alt: 'Aesthetic perfume collage',
        caption: 'favorites',
        rotate: 6,
        delay: 0.12
    },
    {
        id: 'deathnote',
        src: stickerDeathnote,
        alt: 'Black and white notebook and doodles',
        caption: 'late nights',
        rotate: -5,
        delay: 0.2
    },
    {
        id: 'lipsticks',
        src: stickerLipsticks,
        alt: 'Lipstick shades on satin fabric',
        caption: 'glam',
        rotate: 5,
        delay: 0.28
    },
    {
        id: 'mercedes-flowers',
        src: stickerMercedesFlowers,
        alt: 'White Mercedes beneath pink flowers',
        caption: 'dream drive',
        rotate: -6,
        delay: 0.36
    }
];

const PolaroidSticker = ({ sticker, prefersReducedMotion }) => (
    <Motion.figure
        className="card-polaroid-sticker"
        initial={
            prefersReducedMotion
                ? { opacity: 1, rotate: sticker.rotate, scale: 1 }
                : { opacity: 0, rotate: sticker.rotate * 1.4, scale: 0.88, y: 12 }
        }
        animate={{ opacity: 1, rotate: sticker.rotate, scale: 1, y: 0 }}
        whileHover={
            prefersReducedMotion
                ? undefined
                : { scale: 1.07, rotate: 0, y: -3, zIndex: 10 }
        }
        transition={{
            delay: prefersReducedMotion ? 0 : sticker.delay,
            duration: prefersReducedMotion ? 0.01 : 0.55,
            ease: [0.22, 1, 0.36, 1]
        }}
    >
        <span className="polaroid-tape" aria-hidden="true" />
        <div className="polaroid-sticker-frame">
            <img
                src={sticker.src}
                alt={sticker.alt}
                loading="lazy"
                decoding="async"
            />
        </div>
        <figcaption>{sticker.caption}</figcaption>
    </Motion.figure>
);

const Envelope = ({ message, onContinue }) => {
    const [isOpen, setIsOpen] = useState(false);
    const [isReading, setIsReading] = useState(false);
    const prefersReducedMotion = useReducedMotion();
    const openButtonRef = useRef(null);
    const readButtonRef = useRef(null);
    const returnButtonRef = useRef(null);
    const restoreOpenFocus = useRef(false);
    const transition = prefersReducedMotion
        ? { duration: 0.01 }
        : { duration: 0.8, ease: [0.22, 1, 0.36, 1] };

    useEffect(() => {
        if (isReading) {
            returnButtonRef.current?.focus({ preventScroll: true });
            return;
        }

        if (isOpen) {
            readButtonRef.current?.focus({ preventScroll: true });
            return;
        }

        if (!isOpen && restoreOpenFocus.current) {
            openButtonRef.current?.focus({ preventScroll: true });
            restoreOpenFocus.current = false;
        }
    }, [isOpen, isReading]);

    const returnToEnvelope = () => {
        restoreOpenFocus.current = true;
        setIsReading(false);
        setIsOpen(false);
    };

    const handleKeyDown = event => {
        if (isReading && event.key === 'Escape') {
            event.preventDefault();
            returnToEnvelope();
        }
    };

    return (
        <Motion.section
            layout
            className={`envelope-stage perspective-1000${isReading ? ' envelope-stage--reading' : ''}`}
            aria-label="Personal letter"
            onKeyDown={handleKeyDown}
            transition={transition}
        >
            <Motion.div
                layout
                className={`envelope-wrap${isReading ? ' envelope-wrap--reading' : ''}`}
                transition={transition}
            >
                <div className="envelope-back" aria-hidden="true" />

                <Motion.article
                    layout
                    id="personal-letter"
                    initial={{ opacity: 0, y: 0, scale: 0.98 }}
                    animate={isReading
                        ? { opacity: 1, y: 0, scale: 1, zIndex: 4 }
                        : isOpen
                            ? { opacity: 1, y: -118, scale: 1.02, zIndex: 4 }
                            : { opacity: 0.96, y: 0, scale: 0.98, zIndex: 0 }}
                    transition={transition}
                    className={`letter-sheet letter-sheet--polaroid custom-scrollbar${isReading ? ' letter-sheet--reading' : ''}`}
                    aria-hidden={!isOpen}
                    inert={!isOpen}
                >
                    {isOpen && (
                        <div className={`letter-action${isReading ? ' letter-action--reading' : ''}`}>
                            {isReading ? (
                                <button
                                    ref={returnButtonRef}
                                    type="button"
                                    className="letter-return"
                                    onClick={returnToEnvelope}
                                >
                                    <span aria-hidden="true">←</span>
                                    Return to envelope
                                </button>
                            ) : (
                                <button
                                    ref={readButtonRef}
                                    type="button"
                                    className="letter-read"
                                    onClick={() => setIsReading(true)}
                                >
                                    Read your letter
                                    <span aria-hidden="true">↗</span>
                                </button>
                            )}
                        </div>
                    )}

                    {isReading ? (
                        <div className="letter-card-frame">
                            <aside
                                className="letter-photo-rail letter-photo-rail--left"
                                aria-label="Decorative photo stickers left edge"
                            >
                                {LEFT_EDGE_STICKERS.map(sticker => (
                                    <PolaroidSticker
                                        key={sticker.id}
                                        sticker={sticker}
                                        prefersReducedMotion={prefersReducedMotion}
                                    />
                                ))}
                            </aside>

                            <div className="letter-card-center">
                                <div className="letter-copy">
                                    <TypewriterLetter
                                        startTyping={isOpen}
                                        message={message}
                                        onContinue={onContinue}
                                    />
                                </div>
                            </div>

                            <aside
                                className="letter-photo-rail letter-photo-rail--right"
                                aria-label="Decorative photo stickers right edge"
                            >
                                {RIGHT_EDGE_STICKERS.map(sticker => (
                                    <PolaroidSticker
                                        key={sticker.id}
                                        sticker={sticker}
                                        prefersReducedMotion={prefersReducedMotion}
                                    />
                                ))}
                            </aside>
                        </div>
                    ) : (
                        <div className="letter-copy">
                            <TypewriterLetter
                                startTyping={isOpen}
                                message={message}
                                onContinue={onContinue}
                            />
                        </div>
                    )}
                </Motion.article>

                <div className="envelope-front" aria-hidden="true">
                    <div className="envelope-panel envelope-panel--left" />
                    <div className="envelope-panel envelope-panel--right" />
                    <div className="envelope-panel envelope-panel--bottom" />
                </div>

                <Motion.div
                    initial={{ rotateX: 0, zIndex: 3 }}
                    animate={isOpen ? { rotateX: 180, zIndex: 2 } : { rotateX: 0, zIndex: 3 }}
                    transition={prefersReducedMotion
                        ? { duration: 0.01 }
                        : { duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
                    className="envelope-flap"
                    aria-hidden="true"
                >
                    <span className="envelope-flap-inside" />
                </Motion.div>

                {!isOpen && (
                    <Motion.button
                        ref={openButtonRef}
                        type="button"
                        aria-controls="personal-letter"
                        aria-expanded={isOpen}
                        aria-label="Open your letter"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        whileHover={prefersReducedMotion ? undefined : { scale: 1.012 }}
                        whileTap={prefersReducedMotion ? undefined : { scale: 0.99 }}
                        transition={transition}
                        onClick={() => setIsOpen(true)}
                        className="envelope-trigger"
                    >
                        <span className="envelope-instruction">A letter awaits you...</span>
                        <span className="envelope-seal" aria-hidden="true">M</span>
                        <span className="envelope-trigger-label">Open the letter <span aria-hidden="true">↗</span></span>
                    </Motion.button>
                )}
            </Motion.div>
        </Motion.section>
    );
};

export default Envelope;

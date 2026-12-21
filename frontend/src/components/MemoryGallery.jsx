import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion as Motion, useReducedMotion } from 'framer-motion';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import memoryScrapbookBg from '../assets/memory-scrapbook-bg.jpg';
import PhotoFrame from './PhotoFrame';

const SCRAPBOOK_SLOT_COUNT = 4;

const MemoryGallery = ({ memories }) => {
    const validMemories = memories.filter(memory => (
        memory && typeof memory.src === 'string' && memory.src.trim() !== ''
    ));
    const prefersReducedMotion = useReducedMotion();
    const [activeIndex, setActiveIndex] = useState(null);
    const isOpen = activeIndex !== null;
    const activeMemory = isOpen ? validMemories[activeIndex] : null;
    const modalRef = useRef(null);
    const closeButtonRef = useRef(null);
    const openTriggerRef = useRef(null);

    useEffect(() => {
        if (!isOpen) return undefined;

        const previousOverflow = document.body.style.overflow;
        const handleKeyDown = event => {
            if (event.key === 'Escape') {
                event.preventDefault();
                event.stopPropagation();
                setActiveIndex(null);
                return;
            }

            if (event.key === 'ArrowRight' && validMemories.length > 1) {
                event.preventDefault();
                setActiveIndex(index => (index + 1) % validMemories.length);
                return;
            }

            if (event.key === 'ArrowLeft' && validMemories.length > 1) {
                event.preventDefault();
                setActiveIndex(index => (index - 1 + validMemories.length) % validMemories.length);
                return;
            }

            if (event.key === 'Tab') {
                const buttons = modalRef.current?.querySelectorAll('button:not(:disabled)');
                if (!buttons?.length) return;

                const firstButton = buttons[0];
                const lastButton = buttons[buttons.length - 1];
                if (event.shiftKey && document.activeElement === firstButton) {
                    event.preventDefault();
                    lastButton.focus();
                } else if (!event.shiftKey && document.activeElement === lastButton) {
                    event.preventDefault();
                    firstButton.focus();
                }
            }
        };

        document.body.style.overflow = 'hidden';
        window.addEventListener('keydown', handleKeyDown, true);
        const focusFrame = window.requestAnimationFrame(() => closeButtonRef.current?.focus());

        return () => {
            window.cancelAnimationFrame(focusFrame);
            window.removeEventListener('keydown', handleKeyDown, true);
            document.body.style.overflow = previousOverflow;
            if (openTriggerRef.current?.isConnected) openTriggerRef.current.focus();
        };
    }, [isOpen, validMemories.length]);

    const openMemory = (index, event) => {
        openTriggerRef.current = event.currentTarget;
        setActiveIndex(index);
    };

    const closeViewer = () => setActiveIndex(null);

    const viewer = (
        <AnimatePresence>
            {activeMemory && (
                <Motion.div
                    key="memory-viewer"
                    className="memory-viewer-backdrop"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: prefersReducedMotion ? 0.01 : 0.3 }}
                    onClick={closeViewer}
                >
                    <Motion.div
                        ref={modalRef}
                        className="memory-viewer"
                        role="dialog"
                        aria-modal="true"
                        aria-label={activeMemory.caption || `Memory ${activeIndex + 1} of ${validMemories.length}`}
                        initial={prefersReducedMotion
                            ? { opacity: 0 }
                            : { opacity: 0, y: 18, scale: 0.985 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={prefersReducedMotion
                            ? { opacity: 0 }
                            : { opacity: 0, y: 12, scale: 0.99 }}
                        transition={{ duration: prefersReducedMotion ? 0.01 : 0.42, ease: [0.22, 1, 0.36, 1] }}
                        onClick={event => event.stopPropagation()}
                    >
                        <div className="memory-viewer-header">
                            <span>MEMORY {String(activeIndex + 1).padStart(2, '0')} / {String(validMemories.length).padStart(2, '0')}</span>
                            <button
                                ref={closeButtonRef}
                                type="button"
                                className="memory-viewer-close"
                                onClick={closeViewer}
                                aria-label="Close photo viewer"
                            >
                                <X size={20} aria-hidden="true" />
                            </button>
                        </div>

                        <div className="memory-viewer-stage">
                            {validMemories.length > 1 && (
                                <button
                                    type="button"
                                    className="memory-viewer-nav memory-viewer-nav--previous"
                                    onClick={() => setActiveIndex(index => (index - 1 + validMemories.length) % validMemories.length)}
                                    aria-label="Previous photo"
                                >
                                    <ChevronLeft size={24} aria-hidden="true" />
                                </button>
                            )}

                            <AnimatePresence mode="wait" initial={false}>
                                <Motion.figure
                                    key={activeIndex}
                                    className="memory-viewer-photo"
                                    initial={prefersReducedMotion
                                        ? { opacity: 0 }
                                        : { opacity: 0, scale: 0.985, y: 8 }}
                                    animate={{ opacity: 1, scale: 1, y: 0 }}
                                    exit={prefersReducedMotion
                                        ? { opacity: 0 }
                                        : { opacity: 0, scale: 0.99, y: -6 }}
                                    transition={{ duration: prefersReducedMotion ? 0.01 : 0.3, ease: [0.22, 1, 0.36, 1] }}
                                >
                                    <img
                                        src={activeMemory.src}
                                        alt={activeMemory.caption || 'Selected memory'}
                                        decoding="async"
                                    />
                                    {activeMemory.caption && <figcaption>{activeMemory.caption}</figcaption>}
                                </Motion.figure>
                            </AnimatePresence>

                            {validMemories.length > 1 && (
                                <button
                                    type="button"
                                    className="memory-viewer-nav memory-viewer-nav--next"
                                    onClick={() => setActiveIndex(index => (index + 1) % validMemories.length)}
                                    aria-label="Next photo"
                                >
                                    <ChevronRight size={24} aria-hidden="true" />
                                </button>
                            )}
                        </div>
                    </Motion.div>
                </Motion.div>
            )}
        </AnimatePresence>
    );

    if (validMemories.length === 0) return null;

    const scrapbookSlots = Array.from({ length: SCRAPBOOK_SLOT_COUNT }, (_, slotIndex) => (
        validMemories[slotIndex] || null
    ));
    const extraMemories = validMemories.slice(SCRAPBOOK_SLOT_COUNT);

    return (
        <>
            <section id="memory-gallery" className="memory-gallery memory-gallery--scrapbook" aria-label="Memory gallery">
                <Motion.div
                    className="memory-gallery-heading"
                    initial={prefersReducedMotion ? { opacity: 1, y: 0 } : { opacity: 0, y: 12 }}
                    whileInView={prefersReducedMotion ? undefined : { opacity: 1, y: 0 }}
                    viewport={{ once: true, margin: '-35px' }}
                    transition={{ duration: prefersReducedMotion ? 0.01 : 0.65, ease: [0.22, 1, 0.36, 1] }}
                >
                    <span className="memory-gallery-kicker">A FEW MOMENTS</span>
                    <p>Select a photograph to revisit that moment.</p>
                </Motion.div>

                <Motion.div
                    className="memory-scrapbook"
                    initial={prefersReducedMotion ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 0.985, y: 14 }}
                    whileInView={prefersReducedMotion ? undefined : { opacity: 1, scale: 1, y: 0 }}
                    viewport={{ once: true, margin: '-40px' }}
                    transition={{ duration: prefersReducedMotion ? 0.01 : 0.72, ease: [0.22, 1, 0.36, 1] }}
                >
                    <img
                        className="memory-scrapbook-bg"
                        src={memoryScrapbookBg}
                        alt=""
                        aria-hidden="true"
                        decoding="async"
                    />

                    {scrapbookSlots.map((memory, slotIndex) => {
                        if (!memory) {
                            return (
                                <div
                                    key={`empty-slot-${slotIndex}`}
                                    className={`memory-scrapbook-slot memory-scrapbook-slot--${slotIndex} memory-scrapbook-slot--empty`}
                                    aria-hidden="true"
                                >
                                    <span className="memory-scrapbook-empty-label">
                                        <span className="memory-scrapbook-empty-heart">♡</span>
                                        <span>Memory {slotIndex + 1}</span>
                                    </span>
                                </div>
                            );
                        }

                        const caption = typeof memory.caption === 'string' ? memory.caption.trim() : '';

                        return (
                            <button
                                key={`${memory.src}-${slotIndex}`}
                                type="button"
                                className={`memory-scrapbook-slot memory-scrapbook-slot--${slotIndex}`}
                                onClick={event => openMemory(slotIndex, event)}
                                aria-label={caption ? `View memory: ${caption}` : `View memory ${slotIndex + 1}`}
                            >
                                <img
                                    src={memory.src}
                                    alt={caption || `Memory ${slotIndex + 1}`}
                                    loading="lazy"
                                    decoding="async"
                                />
                                {caption && (
                                    <span className="memory-scrapbook-caption">{caption}</span>
                                )}
                                <span className="memory-scrapbook-cue" aria-hidden="true">View</span>
                            </button>
                        );
                    })}
                </Motion.div>

                {extraMemories.length > 0 && (
                    <div className="memory-grid memory-grid--extras">
                        {extraMemories.map((memory, offset) => {
                            const index = SCRAPBOOK_SLOT_COUNT + offset;
                            return (
                                <PhotoFrame
                                    key={`${memory.src}-${index}`}
                                    src={memory.src}
                                    caption={typeof memory.caption === 'string' ? memory.caption : ''}
                                    rotate={typeof memory.rotate === 'number' ? memory.rotate : (offset % 2 === 0 ? -1 : 1)}
                                    index={index}
                                    delay={offset * 0.1}
                                    onOpen={event => openMemory(index, event)}
                                />
                            );
                        })}
                    </div>
                )}
            </section>

            {typeof document !== 'undefined' && createPortal(viewer, document.body)}
        </>
    );
};

export default MemoryGallery;

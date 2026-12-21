import { useState } from 'react';
import { motion as Motion, useMotionValue, useReducedMotion, useSpring } from 'framer-motion';

const PhotoFrame = ({ src, caption, rotate = 0, index = 0, delay = 0, onOpen }) => {
    const [imageFailed, setImageFailed] = useState(false);
    const prefersReducedMotion = useReducedMotion();
    const tiltX = useMotionValue(0);
    const tiltY = useMotionValue(0);
    const springX = useSpring(tiltX, { stiffness: 85, damping: 20 });
    const springY = useSpring(tiltY, { stiffness: 85, damping: 20 });
    const safeCaption = typeof caption === 'string' ? caption.trim() : '';

    const handlePointerMove = event => {
        if (event.pointerType !== 'mouse' || prefersReducedMotion) return;

        const bounds = event.currentTarget.getBoundingClientRect();
        tiltX.set(((event.clientY - bounds.top) / bounds.height - 0.5) * -3);
        tiltY.set(((event.clientX - bounds.left) / bounds.width - 0.5) * 4);
    };

    const resetTilt = () => {
        tiltX.set(0);
        tiltY.set(0);
    };

    return (
        <Motion.figure
            initial={prefersReducedMotion ? { opacity: 1, y: 0 } : { opacity: 0, y: 18 }}
            whileInView={prefersReducedMotion ? undefined : { opacity: 1, y: 0 }}
            whileHover={prefersReducedMotion ? undefined : { y: -4 }}
            transition={{ delay: prefersReducedMotion ? 0 : delay, duration: prefersReducedMotion ? 0.01 : 0.8, ease: [0.22, 1, 0.36, 1] }}
            viewport={{ once: true, margin: '-40px' }}
            className="memory-card"
            style={{
                rotateX: springX,
                rotateY: springY,
                rotateZ: rotate,
                transformPerspective: 900
            }}
            onPointerMove={handlePointerMove}
            onPointerLeave={resetTilt}
        >
            <button
                type="button"
                className="memory-photo-trigger"
                onClick={onOpen}
                disabled={imageFailed}
                aria-label={safeCaption ? `View photo: ${safeCaption}` : `View memory ${index + 1}`}
            >
                <span className="memory-image-frame">
                    {imageFailed ? (
                        <span className="memory-image-unavailable">Photograph unavailable</span>
                    ) : (
                        <>
                            <img
                                src={src}
                                alt={safeCaption || 'Memory photograph'}
                                loading="lazy"
                                decoding="async"
                                onError={() => setImageFailed(true)}
                            />
                            <span className="memory-view-cue" aria-hidden="true">VIEW MOMENT</span>
                        </>
                    )}
                </span>
            </button>
            {safeCaption && <figcaption>{safeCaption}</figcaption>}
        </Motion.figure>
    );
};

export default PhotoFrame;

import React from 'react';
import { motion as Motion, useReducedMotion } from 'framer-motion';
import { letterContent } from '../data/content';
import MemoryGallery from './MemoryGallery';

const escapeRegExp = text => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const renderHighlightedText = (text, highlights) => {
    if (!highlights.length || !text) return text;

    const pattern = new RegExp(`(${highlights.map(escapeRegExp).join('|')})`, 'g');
    const parts = text.split(pattern);

    return parts.map((part, index) => (
        highlights.includes(part)
            ? <span key={`${index}-${part}`} className="letter-highlight">{part}</span>
            : part
    ));
};

const TypewriterLetter = ({ startTyping, message = {}, onContinue }) => {
    const prefersReducedMotion = useReducedMotion();
    const staticMemories = letterContent.filter(item => item.type === 'image');
    const uploadedImages = Array.isArray(message.images)
        ? message.images.filter(src => typeof src === 'string' && src.trim() !== '')
        : [];
    const memories = uploadedImages.length > 0
        ? uploadedImages.map(src => {
            const configuredMemory = staticMemories.find(memory => memory.src === src);
            return {
                src,
                caption: configuredMemory?.caption || '',
                rotate: configuredMemory?.rotate || 0
            };
        })
        : staticMemories;
    const defaultParagraphs = letterContent
        .filter(item => item.type === 'text')
        .map(item => item.content);
    const paragraphs = message.messageContent
        ? message.messageContent.split(/\r?\n/).filter(paragraph => paragraph.trim() !== '')
        : defaultParagraphs[0] === 'My Dearest Friend,'
            ? defaultParagraphs.slice(1)
            : defaultParagraphs;
    const highlights = typeof message.messageHighlights === 'string'
        ? message.messageHighlights.split(/\r?\n/).map(phrase => phrase.trim()).filter(Boolean)
        : [];
    const transition = prefersReducedMotion
        ? { duration: 0.01 }
        : { duration: 0.75, ease: [0.22, 1, 0.36, 1] };
    const revealProps = prefersReducedMotion
        ? {
            initial: { opacity: 1, y: 0 },
            animate: { opacity: startTyping ? 1 : 0, y: 0 },
            transition
        }
        : {
            initial: { opacity: 0, y: 14 },
            whileInView: startTyping ? { opacity: 1, y: 0 } : { opacity: 0, y: 0 },
            viewport: { once: true, amount: 'some' },
            transition
        };

    return (
        <>
            <article className="letter-story">
                <Motion.header
                    {...revealProps}
                    className="letter-story-heading"
                    transition={{ ...transition, delay: prefersReducedMotion ? 0 : 0.12 }}
                >
                    <span className="letter-story-kicker">A PERSONAL NOTE</span>
                    <h3>Dear {message.recipientName || 'Friend'},</h3>
                    {message.messageIntroduction && (
                        <p className="letter-story-introduction">{message.messageIntroduction}</p>
                    )}
                </Motion.header>

                <div className="letter-paragraphs">
                    {paragraphs.map((text, index) => (
                        <Motion.p
                            key={`${index}-${text}`}
                            {...revealProps}
                            transition={{
                                ...transition,
                                delay: prefersReducedMotion ? 0 : Math.min(index * 0.1, 0.5)
                            }}
                        >
                            {renderHighlightedText(text, highlights)}
                        </Motion.p>
                    ))}
                </div>

                {message.messageQuote && (
                    <Motion.blockquote
                        {...revealProps}
                        className="letter-quote"
                        transition={{ ...transition, delay: prefersReducedMotion ? 0 : 0.12 }}
                    >
                        {message.messageQuote}
                    </Motion.blockquote>
                )}

                {message.messageClosing && (
                    <Motion.p
                        {...revealProps}
                        className="letter-closing"
                        transition={{ ...transition, delay: prefersReducedMotion ? 0 : 0.12 }}
                    >
                        {message.messageClosing}
                    </Motion.p>
                )}

                <Motion.div
                    {...revealProps}
                    className="letter-signature"
                    transition={{ ...transition, delay: prefersReducedMotion ? 0 : 0.2 }}
                >
                    <p>With love,</p>
                    <strong>{message.senderName || 'Friend'}</strong>
                </Motion.div>

                <a className="letter-continue" href="#memory-gallery">
                    Continue to your memories
                    <span aria-hidden="true">↓</span>
                </a>
            </article>

            <MemoryGallery memories={memories} />

            {onContinue && (
                <div className="finale-launch-wrap">
                    <span className="finale-launch-eyebrow" aria-hidden="true">Before you go</span>
                    <Motion.button
                        type="button"
                        className="finale-launch"
                        initial={prefersReducedMotion ? { opacity: 1, y: 0 } : { opacity: 0, y: 14, scale: 0.98 }}
                        whileInView={prefersReducedMotion ? undefined : { opacity: 1, y: 0, scale: 1 }}
                        whileHover={prefersReducedMotion ? undefined : { y: -2, scale: 1.02 }}
                        whileTap={prefersReducedMotion ? undefined : { scale: 0.98 }}
                        viewport={{ once: true, margin: '-35px' }}
                        transition={{ duration: prefersReducedMotion ? 0.01 : 0.65, ease: [0.22, 1, 0.36, 1] }}
                        onClick={onContinue}
                    >
                        <span className="finale-launch-spark" aria-hidden="true">✦</span>
                        <span className="finale-launch-text">One last surprise awaits</span>
                        <span className="finale-launch-arrow" aria-hidden="true">↗</span>
                    </Motion.button>
                </div>
            )}
        </>
    );
};

export default TypewriterLetter;

import React, { useCallback, useEffect, useState } from 'react';
import { motion as Motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import {
    Calendar,
    Check,
    Copy,
    ExternalLink,
    Eye,
    LogOut,
    Plus,
    Sparkles,
    Trash2
} from 'lucide-react';
import { Link } from 'react-router-dom';
import {
    onAuthStateChanged,
    signInWithEmailAndPassword,
    signOut
} from 'firebase/auth';
import { defaultSurprise, loadDraft, saveDraft } from '../data/content';
import { auth, isFirebaseConfigured } from '../lib/firebase';
import {
    deleteSurpriseFromCloud,
    listAdminSurprises,
    saveSurpriseToCloud
} from '../lib/surprises';

const AdminPanel = () => {
    const [settings, setSettings] = useState(defaultSurprise);
    const [activeSurpriseId, setActiveSurpriseId] = useState(null);
    const [savedSurprises, setSavedSurprises] = useState([]);
    const [shareUrl, setShareUrl] = useState('');
    const [copiedId, setCopiedId] = useState('');
    const [status, setStatus] = useState('');
    const [statusMessage, setStatusMessage] = useState('');
    const [isSaving, setIsSaving] = useState(false);

    const [user, setUser] = useState(null);
    const [authReady, setAuthReady] = useState(!isFirebaseConfigured);
    const [loginEmail, setLoginEmail] = useState('');
    const [loginPassword, setLoginPassword] = useState('');
    const [authError, setAuthError] = useState('');
    const [isSigningIn, setIsSigningIn] = useState(false);

    const prefersReducedMotion = useReducedMotion();

    const showToast = useCallback((type, message) => {
        setStatus(type);
        setStatusMessage(message);
    }, []);

    const refreshSurprises = useCallback(async ownerUid => {
        if (!isFirebaseConfigured || !ownerUid) return;
        try {
            const list = await listAdminSurprises(ownerUid);
            setSavedSurprises(list);
        } catch (error) {
            console.error('Could not load saved surprises:', error);
            showToast('error', 'Could not load your saved surprises.');
        }
    }, [showToast]);

    useEffect(() => {
        try {
            const draft = loadDraft();
            if (draft) setSettings(draft);
        } catch (error) {
            console.error('Could not load the saved surprise draft:', error);
        }
    }, []);

    useEffect(() => {
        if (!isFirebaseConfigured || !auth) {
            setAuthReady(true);
            return undefined;
        }

        const unsubscribe = onAuthStateChanged(auth, currentUser => {
            setUser(currentUser);
            setAuthReady(true);
            if (currentUser) {
                refreshSurprises(currentUser.uid);
            } else {
                setSavedSurprises([]);
            }
        });

        return unsubscribe;
    }, [refreshSurprises]);

    const handleSignIn = async event => {
        event.preventDefault();
        if (!auth) return;
        setAuthError('');
        setIsSigningIn(true);
        try {
            await signInWithEmailAndPassword(auth, loginEmail.trim(), loginPassword);
            setLoginPassword('');
        } catch (error) {
            console.error('Admin sign-in failed:', error);
            setAuthError('Invalid email or password.');
        } finally {
            setIsSigningIn(false);
        }
    };

    const handleSignOut = async () => {
        if (!auth) return;
        await signOut(auth);
        setActiveSurpriseId(null);
        setShareUrl('');
    };

    const handleChange = event => {
        setSettings({ ...settings, [event.target.name]: event.target.value });
    };

    const buildShareUrl = id => `${window.location.origin}/s/${id}`;

    const copyLink = async (id, url) => {
        try {
            await navigator.clipboard.writeText(url);
            setCopiedId(id);
            showToast('success', 'Shareable link copied to clipboard.');
            window.setTimeout(() => {
                setCopiedId(current => (current === id ? '' : current));
            }, 2200);
        } catch (error) {
            console.error('Clipboard copy failed:', error);
            showToast('error', 'Could not copy automatically. Please copy the link manually.');
        }
    };

    const startNewSurprise = () => {
        setActiveSurpriseId(null);
        setSettings(defaultSurprise);
        setShareUrl('');
        setStatus('');
        setStatusMessage('');
    };

    const editSurprise = item => {
        setActiveSurpriseId(item.id);
        setSettings({
            ...defaultSurprise,
            ...item,
            images: Array.isArray(item.images) ? item.images : []
        });
        setShareUrl(buildShareUrl(item.id));
        setStatus('');
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    const removeSurprise = async item => {
        const confirmed = window.confirm(`Delete the surprise for "${item.recipientName || 'this person'}"? This link will stop working.`);
        if (!confirmed) return;
        try {
            await deleteSurpriseFromCloud(item.id);
            setSavedSurprises(prev => prev.filter(entry => entry.id !== item.id));
            if (activeSurpriseId === item.id) {
                startNewSurprise();
            }
            showToast('success', 'Surprise deleted.');
        } catch (error) {
            console.error('Could not delete surprise:', error);
            showToast('error', 'Could not delete that surprise.');
        }
    };

    const saveCurrentDraft = () => {
        try {
            // Strip large video data URLs & ephemeral blob URLs so localStorage never overflows
            const safeVideoUrl = (
                typeof settings.finalVideoUrl === 'string' &&
                !settings.finalVideoUrl.startsWith('data:video/') &&
                !settings.finalVideoUrl.startsWith('blob:')
            ) ? settings.finalVideoUrl : '';
            saveDraft({
                ...settings,
                finalVideoUrl: safeVideoUrl
            });
            return true;
        } catch (error) {
            console.error('Could not save the surprise draft:', error);
            showToast('error', 'Could not save the local draft (try fewer photos or click Save & Generate Link).');
            return false;
        }
    };

    const handleSubmit = async event => {
        event.preventDefault();
        if (isSaving) return;

        // Keep local draft synced without blocking cloud save if localStorage is full
        saveCurrentDraft();

        if (!isFirebaseConfigured || !user) {
            showToast('success', 'Draft saved in this browser.');
            return;
        }

        setIsSaving(true);
        try {
            const result = await saveSurpriseToCloud({
                id: activeSurpriseId,
                settings,
                ownerUid: user.uid
            });
            setActiveSurpriseId(result.id);
            setSettings(prev => ({
                ...prev,
                images: result.data.images,
                finalPhoto: result.data.finalPhoto,
                finalVideoUrl: result.data.finalVideoUrl
            }));
            const url = buildShareUrl(result.id);
            setShareUrl(url);
            await refreshSurprises(user.uid);
            showToast('success', 'Saved! Shareable link is ready.');
        } catch (error) {
            console.error('Could not save surprise to Firebase:', error);
            showToast('error', error.message || 'Could not save to cloud. Check Firebase settings.');
        } finally {
            setIsSaving(false);
        }
    };

    if (!authReady) {
        return (
            <main className="min-h-screen font-sans relative flex items-center justify-center p-4 bg-indigo-950 text-white">
                <p className="text-sm tracking-widest uppercase text-white/70">Checking admin session…</p>
            </main>
        );
    }

    if (isFirebaseConfigured && !user) {
        return (
            <main className="min-h-screen font-sans relative flex items-center justify-center p-4 overflow-y-auto">
                <div className="absolute inset-0 bg-gradient-to-br from-indigo-900 via-purple-800 to-pink-900 animate-gradient-xy"></div>
                <div className="absolute inset-0 opacity-30 bg-[url('https://www.transparenttextures.com/patterns/stardust.png')]"></div>

                <Motion.div
                    initial={prefersReducedMotion ? false : { opacity: 0, y: 24 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: prefersReducedMotion ? 0.01 : 0.6 }}
                    className="relative z-10 w-full max-w-md bg-white/10 backdrop-blur-xl border border-white/20 rounded-3xl shadow-2xl p-8 md:p-10 text-center"
                >
                    <div className="inline-block p-3 bg-white/10 rounded-full mb-4 border border-white/10">
                        <Sparkles className="text-pink-300 w-7 h-7" />
                    </div>
                    <h1 className="text-2xl font-bold text-white tracking-wide">Admin Sign In</h1>
                    <p className="text-white/60 text-sm mt-2 mb-6">Sign in to manage surprises and generate private links.</p>

                    <form onSubmit={handleSignIn} className="space-y-4 text-left">
                        <div>
                            <label htmlFor="admin-email" className="block text-xs uppercase tracking-widest text-pink-200/80 mb-2">Email</label>
                            <input
                                id="admin-email"
                                type="email"
                                required
                                value={loginEmail}
                                onChange={event => setLoginEmail(event.target.value)}
                                className="w-full bg-black/25 border border-white/20 focus:border-pink-400 rounded-lg px-4 py-3 text-white placeholder-white/30 focus:outline-none"
                                placeholder="you@example.com"
                            />
                        </div>
                        <div>
                            <label htmlFor="admin-password" className="block text-xs uppercase tracking-widest text-pink-200/80 mb-2">Password</label>
                            <input
                                id="admin-password"
                                type="password"
                                required
                                value={loginPassword}
                                onChange={event => setLoginPassword(event.target.value)}
                                className="w-full bg-black/25 border border-white/20 focus:border-pink-400 rounded-lg px-4 py-3 text-white placeholder-white/30 focus:outline-none"
                                placeholder="••••••••"
                            />
                        </div>
                        {authError && (
                            <p className="text-sm text-red-200 bg-red-500/20 border border-red-400/30 rounded-lg px-3 py-2">{authError}</p>
                        )}
                        <button
                            type="submit"
                            disabled={isSigningIn}
                            className="w-full py-3 px-6 bg-gradient-to-r from-pink-500 to-purple-600 hover:from-pink-400 hover:to-purple-500 disabled:opacity-60 rounded-xl text-white font-bold shadow-lg transition-all"
                        >
                            {isSigningIn ? 'Signing in…' : 'Sign In'}
                        </button>
                    </form>
                </Motion.div>
            </main>
        );
    }

    return (
        <main className="min-h-screen font-sans relative flex items-center justify-center p-4 overflow-y-auto">
            {/* Dreamy Background */}
            <div className="absolute inset-0 bg-gradient-to-br from-indigo-900 via-purple-800 to-pink-900 animate-gradient-xy"></div>
            <div className="absolute inset-0 opacity-30 bg-[url('https://www.transparenttextures.com/patterns/stardust.png')]"></div>

            {/* Floating Orbs */}
            <div className="absolute top-1/4 left-1/4 w-64 h-64 bg-pink-500/30 rounded-full blur-[100px] animate-pulse"></div>
            <div className="absolute bottom-1/4 right-1/4 w-64 h-64 bg-blue-500/30 rounded-full blur-[100px] animate-pulse delay-1000"></div>

            <Motion.div
                initial={prefersReducedMotion ? false : { opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: prefersReducedMotion ? 0.01 : 0.8 }}
                className="relative z-10 w-full max-w-lg my-8"
            >
                <div className="bg-white/10 backdrop-blur-xl border border-white/20 rounded-3xl shadow-2xl p-6 md:p-10 text-center">

                    {/* Header */}
                    <div className="mb-6">
                        <div className="flex items-center justify-between mb-4">
                            <button
                                type="button"
                                onClick={startNewSurprise}
                                className="inline-flex items-center gap-1.5 text-xs uppercase tracking-wider text-pink-200 hover:text-white bg-white/10 border border-white/15 rounded-full px-3 py-1.5 transition"
                            >
                                <Plus className="w-3.5 h-3.5" />
                                New
                            </button>
                            {isFirebaseConfigured && user && (
                                <button
                                    type="button"
                                    onClick={handleSignOut}
                                    className="inline-flex items-center gap-1.5 text-xs uppercase tracking-wider text-white/70 hover:text-white bg-white/10 border border-white/15 rounded-full px-3 py-1.5 transition"
                                >
                                    <LogOut className="w-3.5 h-3.5" />
                                    Sign out
                                </button>
                            )}
                        </div>

                        <Motion.div
                            animate={prefersReducedMotion ? { rotate: 0 } : { rotate: [0, 10, -10, 0] }}
                            transition={prefersReducedMotion ? { duration: 0.01 } : { repeat: Infinity, duration: 5 }}
                            className="inline-block p-3 bg-white/10 rounded-full mb-4 shadow-inner border border-white/10"
                        >
                            <Sparkles className="text-pink-300 w-8 h-8" />
                        </Motion.div>
                        <h1 className="text-3xl font-bold text-white tracking-wide drop-shadow-md">Make it Magic</h1>
                        <p className="text-white/60 text-sm mt-2">
                            {activeSurpriseId ? `Editing: ${settings.recipientName || 'Surprise'}` : 'Create a new personal surprise'}
                        </p>
                    </div>

                    {!isFirebaseConfigured && (
                        <div className="mb-6 p-3 rounded-xl bg-amber-500/15 border border-amber-300/30 text-amber-100 text-xs text-left leading-relaxed">
                            <strong>Local Draft Mode:</strong> Add your Firebase config keys in <code>frontend/.env.local</code> to store multiple surprises in the cloud and generate permanent shareable links (<code>/s/id</code>).
                        </div>
                    )}

                    {/* Generated Share Link Banner */}
                    {shareUrl && (
                        <div className="mb-6 p-4 rounded-2xl bg-emerald-500/15 border border-emerald-300/35 text-left space-y-2">
                            <p className="text-[11px] uppercase tracking-widest text-emerald-200 font-semibold">Shareable Surprise Link</p>
                            <div className="flex items-center gap-2">
                                <input
                                    type="text"
                                    readOnly
                                    value={shareUrl}
                                    className="flex-1 min-w-0 bg-black/30 border border-white/15 rounded-lg px-3 py-2 text-xs text-white focus:outline-none"
                                />
                                <button
                                    type="button"
                                    onClick={() => copyLink(activeSurpriseId || 'active', shareUrl)}
                                    className="inline-flex items-center gap-1 px-3 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-white text-xs font-semibold transition"
                                >
                                    {copiedId === (activeSurpriseId || 'active') ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                                    {copiedId === (activeSurpriseId || 'active') ? 'Copied' : 'Copy'}
                                </button>
                                <a
                                    href={shareUrl}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="inline-flex items-center justify-center p-2 rounded-lg bg-white/15 hover:bg-white/25 text-white transition"
                                    aria-label="Open shareable link"
                                >
                                    <ExternalLink className="w-3.5 h-3.5" />
                                </a>
                            </div>
                        </div>
                    )}

                    {/* Saved Surprises List (Cloud) */}
                    {isFirebaseConfigured && user && savedSurprises.length > 0 && (
                        <div className="mb-6 bg-white/5 p-4 rounded-2xl border border-white/10 text-left space-y-2.5">
                            <h3 className="text-pink-200 text-xs font-semibold uppercase tracking-wider">Saved Surprises ({savedSurprises.length})</h3>
                            <div className="space-y-2 max-h-48 overflow-y-auto pr-1 custom-scrollbar">
                                {savedSurprises.map(item => {
                                    const itemUrl = buildShareUrl(item.id);
                                    const isActive = activeSurpriseId === item.id;
                                    return (
                                        <div
                                            key={item.id}
                                            className={`flex items-center justify-between gap-2 p-2.5 rounded-xl border transition ${
                                                isActive
                                                    ? 'bg-pink-500/20 border-pink-300/50'
                                                    : 'bg-black/20 border-white/10 hover:border-white/25'
                                            }`}
                                        >
                                            <button
                                                type="button"
                                                onClick={() => editSurprise(item)}
                                                className="min-w-0 flex-1 text-left"
                                            >
                                                <p className="text-sm font-medium text-white truncate">{item.recipientName || 'Untitled'}</p>
                                                <p className="text-[11px] text-white/50 truncate">/s/{item.id}</p>
                                            </button>
                                            <div className="flex items-center gap-1.5 shrink-0">
                                                <button
                                                    type="button"
                                                    onClick={() => copyLink(item.id, itemUrl)}
                                                    className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white"
                                                    aria-label={`Copy link for ${item.recipientName || 'surprise'}`}
                                                >
                                                    {copiedId === item.id ? <Check className="w-3.5 h-3.5 text-emerald-300" /> : <Copy className="w-3.5 h-3.5" />}
                                                </button>
                                                <a
                                                    href={itemUrl}
                                                    target="_blank"
                                                    rel="noreferrer"
                                                    className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white"
                                                    aria-label={`Open link for ${item.recipientName || 'surprise'}`}
                                                >
                                                    <ExternalLink className="w-3.5 h-3.5" />
                                                </a>
                                                <button
                                                    type="button"
                                                    onClick={() => removeSurprise(item)}
                                                    className="p-1.5 rounded-lg bg-red-500/20 hover:bg-red-500/40 text-red-200"
                                                    aria-label={`Delete ${item.recipientName || 'surprise'}`}
                                                >
                                                    <Trash2 className="w-3.5 h-3.5" />
                                                </button>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    )}

                    <form onSubmit={handleSubmit} className="space-y-6">

                        {/* Centered Inputs */}
                        <div className="space-y-6">
                            {/* Sender Configuration */}
                            <div className="bg-white/5 p-4 rounded-2xl border border-white/10 space-y-4">
                                <h3 className="text-pink-200 text-sm font-semibold uppercase tracking-wider mb-2">From You</h3>
                                <div className="group text-center">
                                    <label htmlFor="sender-name" className="block text-xs uppercase tracking-widest text-pink-200/70 mb-2 font-medium">Your Name</label>
                                    <input
                                        id="sender-name"
                                        type="text"
                                        name="senderName"
                                        value={settings.senderName || ''}
                                        onChange={handleChange}
                                        className="w-full bg-black/20 border-b-2 border-white/20 hover:border-pink-400 focus:border-pink-500 rounded-lg px-4 py-3 text-center text-lg text-white placeholder-white/30 transition-all focus:outline-none focus:bg-black/30"
                                        placeholder="e.g. Anil"
                                    />
                                    <p className="text-[10px] text-white/40 mt-1">This name appears in the letter signature.</p>
                                </div>

                                <div className="group text-center pt-2">
                                    <label htmlFor="message-introduction" className="block text-xs uppercase tracking-widest text-pink-200/70 mb-2 font-medium">Opening Thought</label>
                                    <textarea
                                        id="message-introduction"
                                        name="messageIntroduction"
                                        value={settings.messageIntroduction || ''}
                                        onChange={handleChange}
                                        rows="2"
                                        className="w-full bg-black/20 border-2 border-white/20 hover:border-pink-400 focus:border-pink-500 rounded-lg px-4 py-3 text-white placeholder-white/30 transition-all focus:outline-none focus:bg-black/30 text-sm resize-y custom-scrollbar"
                                        placeholder="An opening line for your letter..."
                                    />
                                </div>

                                <div className="group text-center pt-2">
                                    <label htmlFor="message-content" className="block text-xs uppercase tracking-widest text-pink-200/70 mb-2 font-medium">Letter Message</label>
                                    <textarea
                                        id="message-content"
                                        name="messageContent"
                                        value={settings.messageContent || ''}
                                        onChange={handleChange}
                                        rows="10"
                                        className="w-full bg-black/20 border-2 border-white/20 hover:border-pink-400 focus:border-pink-500 rounded-lg px-4 py-3 text-white placeholder-white/30 transition-all focus:outline-none focus:bg-black/30 text-sm resize-none custom-scrollbar"
                                        placeholder="Write your beautiful message here..."
                                    />
                                    <p className="text-[10px] text-white/40 mt-1">Each line becomes its own paragraph.</p>
                                </div>

                                <div className="group text-center pt-2">
                                    <label htmlFor="message-highlights" className="block text-xs uppercase tracking-widest text-pink-200/70 mb-2 font-medium">Phrases to Highlight</label>
                                    <textarea
                                        id="message-highlights"
                                        name="messageHighlights"
                                        value={settings.messageHighlights || ''}
                                        onChange={handleChange}
                                        rows="2"
                                        className="w-full bg-black/20 border-2 border-white/20 hover:border-pink-400 focus:border-pink-500 rounded-lg px-4 py-3 text-white placeholder-white/30 transition-all focus:outline-none focus:bg-black/30 text-sm resize-y custom-scrollbar"
                                        placeholder="One exact phrase per line..."
                                    />
                                    <p className="text-[10px] text-white/40 mt-1">Matching phrases in your message receive a subtle accent.</p>
                                </div>

                                <div className="group text-center pt-2">
                                    <label htmlFor="message-quote" className="block text-xs uppercase tracking-widest text-pink-200/70 mb-2 font-medium">Optional Quotation</label>
                                    <textarea
                                        id="message-quote"
                                        name="messageQuote"
                                        value={settings.messageQuote || ''}
                                        onChange={handleChange}
                                        rows="2"
                                        className="w-full bg-black/20 border-2 border-white/20 hover:border-pink-400 focus:border-pink-500 rounded-lg px-4 py-3 text-white placeholder-white/30 transition-all focus:outline-none focus:bg-black/30 text-sm resize-y custom-scrollbar"
                                        placeholder="Add a short quotation if you wish..."
                                    />
                                </div>

                                <div className="group text-center pt-2">
                                    <label htmlFor="message-closing" className="block text-xs uppercase tracking-widest text-pink-200/70 mb-2 font-medium">Closing Thought</label>
                                    <textarea
                                        id="message-closing"
                                        name="messageClosing"
                                        value={settings.messageClosing || ''}
                                        onChange={handleChange}
                                        rows="2"
                                        className="w-full bg-black/20 border-2 border-white/20 hover:border-pink-400 focus:border-pink-500 rounded-lg px-4 py-3 text-white placeholder-white/30 transition-all focus:outline-none focus:bg-black/30 text-sm resize-y custom-scrollbar"
                                        placeholder="Leave them with one final thought..."
                                    />
                                </div>
                            </div>

                            {/* Photo Memories Configuration */}
                            <div className="bg-white/5 p-4 rounded-2xl border border-white/10 space-y-4">
                                <h3 className="text-pink-200 text-sm font-semibold uppercase tracking-wider mb-2">Photo Memories</h3>

                                <div className="group text-center">
                                    <label
                                        role="button"
                                        tabIndex={0}
                                        aria-label="Upload up to five memory photos"
                                        onKeyDown={event => {
                                            if (event.key === 'Enter' || event.key === ' ') {
                                                event.preventDefault();
                                                event.currentTarget.querySelector('input[type="file"]')?.click();
                                            }
                                        }}
                                        className="block w-full cursor-pointer bg-black/20 hover:bg-black/30 border-2 border-dashed border-white/20 hover:border-pink-400 rounded-xl p-6 transition-all focus-visible:outline focus-visible:outline-2 focus-visible:outline-pink-300"
                                    >
                                        <div className="flex flex-col items-center gap-2">
                                            <div className="p-3 bg-white/10 rounded-full">
                                                <Sparkles className="w-6 h-6 text-pink-300" />
                                            </div>
                                            <span className="text-sm text-white/80 font-medium">Click to Upload Photos</span>
                                            <span className="text-xs text-white/40">4 scrapbook collage slots (max 5 photos)</span>
                                        </div>
                                        <input
                                            type="file"
                                            multiple
                                            accept="image/*"
                                            className="hidden"
                                            onChange={async e => {
                                                const remainingSlots = Math.max(0, 5 - (settings.images || []).length);
                                                const files = Array.from(e.target.files || []).slice(0, remainingSlots);
                                                e.target.value = '';

                                                const processImage = file => {
                                                    return new Promise((resolve, reject) => {
                                                        const reader = new FileReader();
                                                        reader.onload = event => {
                                                            const img = new Image();
                                                            img.onload = () => {
                                                                try {
                                                                    const canvas = document.createElement('canvas');
                                                                    let width = img.width;
                                                                    let height = img.height;

                                                                    const scale = Math.min(1, 900 / width, 1200 / height);
                                                                    width = Math.round(width * scale);
                                                                    height = Math.round(height * scale);

                                                                    canvas.width = width;
                                                                    canvas.height = height;
                                                                    const ctx = canvas.getContext('2d');
                                                                    if (!ctx) throw new Error('Could not prepare the image preview.');
                                                                    ctx.drawImage(img, 0, 0, width, height);
                                                                    resolve(canvas.toDataURL('image/jpeg', 0.72));
                                                                } catch (error) {
                                                                    reject(error);
                                                                }
                                                            };
                                                            img.onerror = () => reject(new Error('Could not load the selected image.'));
                                                            img.src = event.target.result;
                                                        };
                                                        reader.onerror = () => reject(new Error('Could not read the selected image.'));
                                                        reader.readAsDataURL(file);
                                                    });
                                                };

                                                try {
                                                    const base64Images = await Promise.all(files.map(processImage));
                                                    setSettings(prev => ({
                                                        ...prev,
                                                        images: [...(prev.images || []), ...base64Images].slice(0, 5)
                                                    }));
                                                } catch (error) {
                                                    console.error('Could not prepare the selected photos:', error);
                                                    showToast('error', 'Could not prepare the selected photos.');
                                                }
                                            }}
                                        />
                                    </label>
                                </div>

                                {/* Preview Grid */}
                                {settings.images && settings.images.length > 0 && (
                                    <div className="grid grid-cols-3 gap-2 mt-4">
                                        {settings.images.map((img, idx) => (
                                            <div key={idx} className="relative aspect-square group">
                                                <img src={img} alt={`Uploaded memory ${idx + 1}`} className="w-full h-full object-cover rounded-lg border border-white/10" />
                                                <button
                                                    type="button"
                                                    aria-label={`Remove uploaded photo ${idx + 1}`}
                                                    onClick={() => {
                                                        setSettings(prev => ({
                                                            ...prev,
                                                            images: prev.images.filter((_, i) => i !== idx)
                                                        }));
                                                    }}
                                                    className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-1 shadow-lg hover:scale-110 transition-transform"
                                                >
                                                    <svg xmlns="http://www.w3.org/2000/svg" className="h-3 w-3" viewBox="0 0 20 20" fill="currentColor">
                                                        <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
                                                    </svg>
                                                </button>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>

                            {/* Last Surprise Video Configuration */}
                            <div className="bg-white/5 p-4 rounded-2xl border border-white/10 space-y-4">
                                <h3 className="text-pink-200 text-sm font-semibold uppercase tracking-wider mb-2">Last Surprise Video</h3>
                                <p className="text-[11px] text-white/55 leading-relaxed">
                                    Plays right after the Netflix-style intro when the visitor clicks <strong>“One last surprise awaits ↗”</strong>.
                                </p>

                                <div className="group text-center">
                                    <label htmlFor="final-video-url" className="block text-xs uppercase tracking-widest text-pink-200/70 mb-2 font-medium">
                                        Paste Video Link
                                    </label>
                                    <input
                                        id="final-video-url"
                                        type="url"
                                        name="finalVideoUrl"
                                        value={(settings.finalVideoUrl?.startsWith('data:video/') || settings.finalVideoUrl?.startsWith('blob:')) ? '' : (settings.finalVideoUrl || '')}
                                        onChange={handleChange}
                                        className="w-full bg-black/20 border-b-2 border-white/20 hover:border-pink-400 focus:border-pink-500 rounded-lg px-4 py-3 text-center text-sm text-white placeholder-white/30 transition-all focus:outline-none focus:bg-black/30"
                                        placeholder="YouTube, Google Drive, Vimeo, or .mp4 link"
                                    />
                                    <p className="text-[10px] text-white/40 mt-1">
                                        Use a link for full-length HD videos, or upload directly below (up to 10 MB).
                                    </p>
                                </div>

                                <div className="group text-center">
                                    <label
                                        role="button"
                                        tabIndex={0}
                                        aria-label="Upload a surprise video up to 10 MB"
                                        onKeyDown={event => {
                                            if (event.key === 'Enter' || event.key === ' ') {
                                                event.preventDefault();
                                                event.currentTarget.querySelector('input[type="file"]')?.click();
                                            }
                                        }}
                                        className="block w-full cursor-pointer bg-black/20 hover:bg-black/30 border-2 border-dashed border-white/20 hover:border-pink-400 rounded-xl p-4 transition-all"
                                    >
                                        <span className="block text-xs text-white/80 font-medium">Or upload a video directly (max 10 MB · MP4/WebM/MOV)</span>
                                        <input
                                            type="file"
                                            accept="video/mp4,video/webm,video/quicktime"
                                            className="hidden"
                                            onChange={event => {
                                                const file = event.target.files?.[0];
                                                event.target.value = '';
                                                if (!file) return;
                                                const sizeMb = (file.size / (1024 * 1024)).toFixed(1);
                                                if (file.size > 10 * 1024 * 1024) {
                                                    showToast('error', `Video is ${sizeMb} MB (max 10 MB). Please compress it or paste a YouTube / Google Drive link.`);
                                                    return;
                                                }
                                                const reader = new FileReader();
                                                reader.onload = loadEvent => {
                                                    const dataUrl = loadEvent.target?.result;
                                                    if (typeof dataUrl === 'string') {
                                                        setSettings(prev => ({ ...prev, finalVideoUrl: dataUrl }));
                                                        showToast('success', `Video ready (${sizeMb} MB) — click Save & Generate Link.`);
                                                    }
                                                };
                                                reader.onerror = () => showToast('error', 'Could not read the selected video file.');
                                                reader.readAsDataURL(file);
                                            }}
                                        />
                                    </label>
                                </div>

                                {settings.finalVideoUrl && (
                                    <div className="space-y-2.5">
                                        <div className="flex items-center justify-between gap-2 rounded-xl bg-emerald-500/15 border border-emerald-300/30 px-3 py-2 text-xs text-emerald-100">
                                            <span className="truncate">
                                                {(settings.finalVideoUrl.startsWith('data:video/') || settings.finalVideoUrl.startsWith('blob:'))
                                                    ? 'Video uploaded and ready'
                                                    : `Video link ready: ${settings.finalVideoUrl}`}
                                            </span>
                                            <button
                                                type="button"
                                                onClick={() => setSettings(prev => ({ ...prev, finalVideoUrl: '' }))}
                                                className="shrink-0 text-red-200 hover:text-white underline"
                                            >
                                                Remove
                                            </button>
                                        </div>

                                        {(settings.finalVideoUrl.startsWith('data:video/') ||
                                          settings.finalVideoUrl.startsWith('blob:') ||
                                          /\.(mp4|webm|ogg|mov)(\?.*)?$/i.test(settings.finalVideoUrl)) && (
                                            <video
                                                src={settings.finalVideoUrl}
                                                controls
                                                playsInline
                                                preload="metadata"
                                                className="w-full max-h-56 rounded-xl border border-white/15 bg-black"
                                            />
                                        )}

                                        {settings.finalVideoUrl.startsWith('data:video/') && !activeSurpriseId && (
                                            <p className="text-[10px] text-amber-200/85">
                                                Click <strong>Save &amp; Generate Link</strong> first so the full video plays in Preview Surprise.
                                            </p>
                                        )}
                                    </div>
                                )}
                            </div>

                            {/* Recipient Configuration */}
                            <div className="space-y-6">
                                <div className="group text-center">
                                    <label htmlFor="recipient-name" className="block text-xs uppercase tracking-widest text-pink-200/70 mb-2 font-medium">Who is it for?</label>
                                    <input
                                        type="text"
                                        id="recipient-name"
                                        name="recipientName"
                                        value={settings.recipientName}
                                        onChange={handleChange}
                                        className="w-full bg-black/20 border-b-2 border-white/20 hover:border-pink-400 focus:border-pink-500 rounded-lg px-4 py-3 text-center text-xl text-white placeholder-white/30 transition-all focus:outline-none focus:bg-black/30"
                                        placeholder="Name"
                                    />
                                </div>
                            </div>
                        </div>

                        {/* Actions */}
                        <div className="pt-6 space-y-3">
                            <Link
                                to={activeSurpriseId ? `/s/${activeSurpriseId}` : '/'}
                                target="_blank"
                                onClick={event => {
                                    if (!activeSurpriseId && !saveCurrentDraft()) event.preventDefault();
                                }}
                                className="w-full py-3 px-4 bg-white/10 hover:bg-white/20 border border-white/30 rounded-xl text-white font-medium transition-all flex items-center justify-center gap-2 group"
                            >
                                <Eye className="w-5 h-5 group-hover:scale-110 transition-transform text-cyan-300" />
                                <span>Preview Surprise</span>
                            </Link>

                            <button
                                type="submit"
                                disabled={isSaving}
                                className="w-full py-4 px-8 bg-gradient-to-r from-pink-500 to-purple-600 hover:from-pink-400 hover:to-purple-500 disabled:opacity-60 rounded-xl text-white font-bold shadow-lg shadow-pink-500/30 transform hover:-translate-y-1 active:scale-[0.98] transition-all flex items-center justify-center gap-2"
                            >
                                <Calendar className="w-5 h-5" />
                                <span>
                                    {isSaving
                                        ? 'Saving…'
                                        : isFirebaseConfigured && user
                                            ? (activeSurpriseId ? 'Update Shareable Surprise' : 'Save & Generate Link')
                                            : 'Save Draft'}
                                </span>
                            </button>
                        </div>
                    </form>

                    {/* Status Toast */}
                    <AnimatePresence>
                        {status === 'success' && (
                            <Motion.div
                                initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 20 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0 }}
                                transition={{ duration: prefersReducedMotion ? 0.01 : 0.25 }}
                                className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 w-max max-w-[92vw] bg-green-600 text-white px-6 py-2.5 rounded-full shadow-xl font-medium text-sm"
                            >
                                ✨ {statusMessage}
                            </Motion.div>
                        )}
                        {status === 'error' && (
                            <Motion.div
                                initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 20 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0 }}
                                transition={{ duration: prefersReducedMotion ? 0.01 : 0.25 }}
                                className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 w-max max-w-[92vw] bg-red-600 text-white px-6 py-2.5 rounded-full shadow-xl font-medium text-sm"
                            >
                                ❌ {statusMessage}
                            </Motion.div>
                        )}
                    </AnimatePresence>

                </div>
            </Motion.div>
        </main>
    );
};

export default AdminPanel;

import {
    collection,
    deleteDoc,
    doc,
    getDoc,
    getDocs,
    query,
    serverTimestamp,
    setDoc,
    where
} from 'firebase/firestore';
import { defaultSurprise } from '../data/content';
import { db, isFirebaseConfigured } from './firebase';

const COLLECTION_NAME = 'surprises';
const PHOTOS_SUBCOLLECTION = 'photos';
const FINAL_VIDEO_DOC_ID = 'final-video';
const VIDEO_CHUNK_PREFIX = 'video-chunk-';
const MAX_DATA_URL_LENGTH = 900000; // safely below Firestore's 1 MiB document limit
const VIDEO_CHUNK_SIZE = 650000; // base64 chars per chunk (divisible by 4)
const MAX_VIDEO_BYTES = 10 * 1024 * 1024; // 10 MB max direct upload

const ensureConfigured = () => {
    if (!isFirebaseConfigured || !db) {
        throw new Error('Firebase is not configured yet. Add your VITE_FIREBASE_* values to .env.local.');
    }
};

export const generateSurpriseId = (recipientName = '') => {
    const slug = recipientName
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '')
        .slice(0, 18) || 'surprise';

    const randomBytes = new Uint8Array(6);
    if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
        crypto.getRandomValues(randomBytes);
    } else {
        for (let i = 0; i < randomBytes.length; i += 1) {
            randomBytes[i] = Math.floor(Math.random() * 256);
        }
    }
    const suffix = Array.from(randomBytes, byte => byte.toString(16).padStart(2, '0')).join('');
    return `${slug}-${suffix}`;
};

const isDataUrl = value => typeof value === 'string' && value.startsWith('data:image/');
const isVideoDataUrl = value => typeof value === 'string' && value.startsWith('data:video/');
const isSafeExternalUrl = value => typeof value === 'string' && /^https?:\/\//i.test(value);

const parseVideoDataUrl = dataUrl => {
    const match = /^data:(video\/(?:mp4|webm|quicktime));base64,(.*)$/s.exec(dataUrl);
    if (!match) return null;
    return { mime: match[1], base64: match[2] };
};

const base64ToBlob = (base64, mimeType) => {
    const binary = window.atob(base64);
    const len = binary.length;
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i += 1) {
        bytes[i] = binary.charCodeAt(i);
    }
    return new Blob([bytes], { type: mimeType });
};

const loadSurpriseMedia = async surpriseId => {
    const photosRef = collection(db, COLLECTION_NAME, surpriseId, PHOTOS_SUBCOLLECTION);
    const snapshot = await getDocs(photosRef);
    const docs = snapshot.docs.map(item => ({ id: item.id, ...item.data() }));

    const photos = docs
        .filter(item => item.id !== FINAL_VIDEO_DOC_ID && !item.id.startsWith(VIDEO_CHUNK_PREFIX))
        .sort((a, b) => (Number(a.order) || 0) - (Number(b.order) || 0))
        .map(item => item.dataUrl)
        .filter(src => typeof src === 'string' && src.trim() !== '');

    const chunkDocs = docs
        .filter(item => item.id.startsWith(VIDEO_CHUNK_PREFIX))
        .sort((a, b) => (Number(a.order) || 0) - (Number(b.order) || 0));

    let uploadedVideoUrl = '';
    if (chunkDocs.length > 0) {
        try {
            let detectedMime = 'video/mp4';
            const combinedBase64 = chunkDocs
                .map(chunkDoc => {
                    const parsed = parseVideoDataUrl(chunkDoc.dataUrl || '');
                    if (parsed) {
                        detectedMime = parsed.mime;
                        return parsed.base64;
                    }
                    return '';
                })
                .join('');
            if (combinedBase64) {
                const blob = base64ToBlob(combinedBase64, detectedMime);
                uploadedVideoUrl = URL.createObjectURL(blob);
            }
        } catch (error) {
            console.error('Could not reassemble chunked video:', error);
        }
    } else {
        const videoDoc = docs.find(item => item.id === FINAL_VIDEO_DOC_ID);
        uploadedVideoUrl = typeof videoDoc?.dataUrl === 'string' ? videoDoc.dataUrl : '';
    }

    return { photos, uploadedVideoUrl };
};

const syncSurprisePhotos = async (surpriseId, rawImages, rawFinalVideoUrl, ownerUid) => {
    const photosRef = collection(db, COLLECTION_NAME, surpriseId, PHOTOS_SUBCOLLECTION);
    const existingSnap = await getDocs(photosRef);

    // Preserve existing video chunks if the user didn't change the video (url is a blob: URL)
    const keepExistingVideo = typeof rawFinalVideoUrl === 'string' && rawFinalVideoUrl.startsWith('blob:');
    const docsToDelete = existingSnap.docs.filter(item => {
        if (!keepExistingVideo) return true;
        return item.id !== FINAL_VIDEO_DOC_ID && !item.id.startsWith(VIDEO_CHUNK_PREFIX);
    });

    await Promise.all(docsToDelete.map(item => deleteDoc(item.ref)));

    const cleanImages = rawImages.slice(0, 5);
    await Promise.all(cleanImages.map(async (src, index) => {
        if (src.length > MAX_DATA_URL_LENGTH) {
            throw new Error(`Photo ${index + 1} is too large. Please try a smaller image.`);
        }
        const photoRef = doc(db, COLLECTION_NAME, surpriseId, PHOTOS_SUBCOLLECTION, `photo-${index + 1}`);
        await setDoc(photoRef, {
            ownerUid,
            dataUrl: src,
            order: index,
            updatedAt: serverTimestamp()
        });
    }));

    let savedVideoUrl = keepExistingVideo
        ? rawFinalVideoUrl
        : (isSafeExternalUrl(rawFinalVideoUrl) ? rawFinalVideoUrl : '');

    if (isVideoDataUrl(rawFinalVideoUrl)) {
        const parsed = parseVideoDataUrl(rawFinalVideoUrl);
        if (!parsed) {
            throw new Error('Unsupported video format. Please upload an MP4, WebM, or MOV video.');
        }

        const approxBytes = Math.floor((parsed.base64.length * 3) / 4);
        if (approxBytes > MAX_VIDEO_BYTES) {
            throw new Error('Video exceeds 10 MB. Please compress it or paste a YouTube / Google Drive link.');
        }

        const totalChunks = Math.ceil(parsed.base64.length / VIDEO_CHUNK_SIZE);
        for (let i = 0; i < totalChunks; i += 1) {
            const slice = parsed.base64.slice(i * VIDEO_CHUNK_SIZE, (i + 1) * VIDEO_CHUNK_SIZE);
            const chunkRef = doc(
                db,
                COLLECTION_NAME,
                surpriseId,
                PHOTOS_SUBCOLLECTION,
                `${VIDEO_CHUNK_PREFIX}${String(i).padStart(2, '0')}`
            );
            await setDoc(chunkRef, {
                ownerUid,
                dataUrl: `data:${parsed.mime};base64,${slice}`,
                order: 10 + i,
                updatedAt: serverTimestamp()
            });
        }
        const blob = base64ToBlob(parsed.base64, parsed.mime);
        savedVideoUrl = URL.createObjectURL(blob);
    }

    return { cleanImages, savedVideoUrl };
};

export const saveSurpriseToCloud = async ({ id, settings, ownerUid }) => {
    ensureConfigured();
    if (!ownerUid) {
        throw new Error('You must be signed in as admin to save a surprise.');
    }

    const surpriseId = id?.trim() || generateSurpriseId(settings.recipientName);
    const rawImages = Array.isArray(settings.images)
        ? settings.images.filter(src => typeof src === 'string' && src.trim() !== '').slice(0, 5)
        : [];

    // Keep parent document small and rules-compliant (photos & small clips live in subcollection)
    const rawFinalPhoto = typeof settings.finalPhoto === 'string' ? settings.finalPhoto.trim() : '';
    const safeFinalPhoto = isSafeExternalUrl(rawFinalPhoto) ? rawFinalPhoto : '';
    const rawFinalVideoUrl = typeof settings.finalVideoUrl === 'string' ? settings.finalVideoUrl.trim() : '';
    const safeFinalVideoUrl = isSafeExternalUrl(rawFinalVideoUrl) ? rawFinalVideoUrl : '';

    const payload = {
        recipientName: String(settings.recipientName || defaultSurprise.recipientName).slice(0, 120),
        recipientEmail: String(settings.recipientEmail || '').slice(0, 200),
        birthdayDate: String(settings.birthdayDate || '').slice(0, 40),
        birthdayTime: String(settings.birthdayTime || '00:00').slice(0, 20),
        senderName: String(settings.senderName || defaultSurprise.senderName).slice(0, 120),
        messageIntroduction: String(settings.messageIntroduction || '').slice(0, 2000),
        messageContent: String(settings.messageContent || '').slice(0, 20000),
        messageHighlights: String(settings.messageHighlights || '').slice(0, 2000),
        messageQuote: String(settings.messageQuote || '').slice(0, 2000),
        messageClosing: String(settings.messageClosing || '').slice(0, 2000),
        finalHeading: String(settings.finalHeading || '').slice(0, 300),
        finalMessage: String(settings.finalMessage || '').slice(0, 10000),
        finalSignature: String(settings.finalSignature || '').slice(0, 120),
        finalPhoto: safeFinalPhoto,
        finalPhotoAlt: String(settings.finalPhotoAlt || '').slice(0, 300),
        finalVideoUrl: safeFinalVideoUrl.slice(0, 2000),
        images: [],
        ownerUid,
        updatedAt: serverTimestamp()
    };

    if (!id) {
        payload.createdAt = serverTimestamp();
    }

    const docRef = doc(db, COLLECTION_NAME, surpriseId);
    await setDoc(docRef, payload, { merge: true });

    const { cleanImages: savedImages, savedVideoUrl } = await syncSurprisePhotos(
        surpriseId,
        rawImages,
        rawFinalVideoUrl,
        ownerUid
    );

    return {
        id: surpriseId,
        data: {
            ...defaultSurprise,
            ...payload,
            images: savedImages,
            finalVideoUrl: savedVideoUrl,
            finalPhoto: isDataUrl(rawFinalPhoto) ? rawFinalPhoto : safeFinalPhoto,
            id: surpriseId
        }
    };
};

export const getSurpriseFromCloud = async surpriseId => {
    ensureConfigured();
    const trimmedId = typeof surpriseId === 'string' ? surpriseId.trim() : '';
    if (!trimmedId) return null;

    const docRef = doc(db, COLLECTION_NAME, trimmedId);
    const snapshot = await getDoc(docRef);
    if (!snapshot.exists()) return null;

    const raw = snapshot.data();
    const { photos: subcollectionPhotos, uploadedVideoUrl } = await loadSurpriseMedia(trimmedId);
    const fallbackImages = Array.isArray(raw.images)
        ? raw.images.filter(img => typeof img === 'string' && img.trim() !== '')
        : [];

    return {
        ...defaultSurprise,
        ...raw,
        id: snapshot.id,
        images: subcollectionPhotos.length > 0 ? subcollectionPhotos : fallbackImages,
        finalVideoUrl: uploadedVideoUrl || (typeof raw.finalVideoUrl === 'string' ? raw.finalVideoUrl : '')
    };
};

export const listAdminSurprises = async ownerUid => {
    ensureConfigured();
    if (!ownerUid) return [];

    const q = query(
        collection(db, COLLECTION_NAME),
        where('ownerUid', '==', ownerUid)
    );
    const snapshot = await getDocs(q);

    const results = await Promise.all(
        snapshot.docs.map(async item => {
            const raw = item.data();
            const { photos: subcollectionPhotos, uploadedVideoUrl } = await loadSurpriseMedia(item.id);
            const fallbackImages = Array.isArray(raw.images)
                ? raw.images.filter(img => typeof img === 'string' && img.trim() !== '')
                : [];
            return {
                ...defaultSurprise,
                ...raw,
                id: item.id,
                images: subcollectionPhotos.length > 0 ? subcollectionPhotos : fallbackImages,
                finalVideoUrl: uploadedVideoUrl || (typeof raw.finalVideoUrl === 'string' ? raw.finalVideoUrl : '')
            };
        })
    );

    return results.sort((a, b) => {
        const aTime = a.updatedAt?.toMillis?.() || 0;
        const bTime = b.updatedAt?.toMillis?.() || 0;
        return bTime - aTime;
    });
};

export const deleteSurpriseFromCloud = async surpriseId => {
    ensureConfigured();
    const trimmedId = typeof surpriseId === 'string' ? surpriseId.trim() : '';
    if (!trimmedId) return;

    const photosRef = collection(db, COLLECTION_NAME, trimmedId, PHOTOS_SUBCOLLECTION);
    const existingSnap = await getDocs(photosRef);
    await Promise.all(existingSnap.docs.map(item => deleteDoc(item.ref)));

    await deleteDoc(doc(db, COLLECTION_NAME, trimmedId));
};

export const defaultSurprise = {
    recipientName: 'Friend',
    recipientEmail: '',
    birthdayDate: '',
    birthdayTime: '00:00',
    senderName: 'Friend',
    messageIntroduction: '',
    messageContent: '',
    messageHighlights: '',
    messageQuote: '',
    messageClosing: '',
    finalHeading: '',
    finalMessage: '',
    finalSignature: '',
    finalPhoto: '',
    finalPhotoAlt: '',
    finalVideoUrl: '',
    images: []
};

export const draftStorageKey = 'midnyt-surprise-draft';

export const loadDraft = () => {
    const savedDraft = window.localStorage.getItem(draftStorageKey);
    if (savedDraft === null) return null;

    const draft = JSON.parse(savedDraft);
    if (!draft || typeof draft !== 'object' || Array.isArray(draft)) {
        throw new Error('Saved surprise draft must be an object.');
    }

    return {
        ...defaultSurprise,
        ...draft,
        recipientName: typeof draft.recipientName === 'string' ? draft.recipientName : defaultSurprise.recipientName,
        senderName: typeof draft.senderName === 'string' ? draft.senderName : defaultSurprise.senderName,
        messageIntroduction: typeof draft.messageIntroduction === 'string' ? draft.messageIntroduction : '',
        messageContent: typeof draft.messageContent === 'string' ? draft.messageContent : '',
        messageHighlights: typeof draft.messageHighlights === 'string' ? draft.messageHighlights : '',
        messageQuote: typeof draft.messageQuote === 'string' ? draft.messageQuote : '',
        messageClosing: typeof draft.messageClosing === 'string' ? draft.messageClosing : '',
        finalHeading: typeof draft.finalHeading === 'string' ? draft.finalHeading : '',
        finalMessage: typeof draft.finalMessage === 'string' ? draft.finalMessage : '',
        finalSignature: typeof draft.finalSignature === 'string' ? draft.finalSignature : '',
        finalPhoto: typeof draft.finalPhoto === 'string' ? draft.finalPhoto : '',
        finalPhotoAlt: typeof draft.finalPhotoAlt === 'string' ? draft.finalPhotoAlt : '',
        finalVideoUrl: typeof draft.finalVideoUrl === 'string' ? draft.finalVideoUrl : '',
        images: Array.isArray(draft.images) ? draft.images.filter(image => typeof image === 'string') : []
    };
};

export const saveDraft = draft => {
    window.localStorage.setItem(draftStorageKey, JSON.stringify(draft));
};

export const letterContent = [
    {
        type: 'text',
        content: "My Dearest Friend,"
    },
    {
        type: 'text',
        content: "As the clock strikes twelve, I wanted to be the first to wish you a world of happiness. Watching you grow and evolve has been one of my greatest joys."
    },
    {
        type: 'image',
        src: "https://images.unsplash.com/photo-1513151233558-d860c5398176?q=80&w=1000&auto=format&fit=crop", // Party vibes
        caption: "Remember this night? 🎉",
        rotate: -3
    },
    {
        type: 'text',
        content: "We've shared so many laughs, a few tears, and countless unforgettable moments. Like that time we got lost on our road trip..."
    },
    {
        type: 'image',
        src: "https://images.unsplash.com/photo-1470252649378-9c29740c9fa8?q=80&w=1000&auto=format&fit=crop", // Nature/Roadtrip
        caption: "Best detour ever 🗺️",
        rotate: 2
    },
    {
        type: 'text',
        content: "I hope this year brings you everything you've been dreaming of. You deserve all the magic in the world."
    },
    {
        type: 'text',
        content: "Happy Birthday! 🎂"
    }
];

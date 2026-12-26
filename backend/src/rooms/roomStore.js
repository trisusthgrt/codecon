const LANGUAGES = new Set([
    'javascript', 'typescript', 'python', 'java', 'csharp', 'php',
    'c', 'cpp', 'go', 'rust', 'sql',
]);

function currentDocument(room) {
    return { language: room.language, code: room.drafts.get(room.language) };
}

function createRoomStore() {
    const rooms = new Map();

    return {
        join(channel, { language, code }) {
            if (!rooms.has(channel)) {
                const initialLanguage = LANGUAGES.has(language) ? language : 'javascript';
                const drafts = new Map();
                if (typeof code === 'string') drafts.set(initialLanguage, code);
                rooms.set(channel, { language: initialLanguage, drafts });
            }
            return currentDocument(rooms.get(channel));
        },

        update(channel, { code, language, selectLanguage }) {
            const room = rooms.get(channel);
            if (!room || typeof code !== 'string') return;
            const draftLanguage = language ?? room.language;
            if (!LANGUAGES.has(draftLanguage)) return;

            if (selectLanguage === true) {
                room.language = draftLanguage;
                if (!room.drafts.has(draftLanguage)) room.drafts.set(draftLanguage, code);
                return { document: currentDocument(room), includeSender: true };
            }

            room.drafts.set(draftLanguage, code);
            if (draftLanguage === room.language) {
                return { document: currentDocument(room), includeSender: false };
            }
        },

        remove(channel) {
            rooms.delete(channel);
        },
    };
}

module.exports = { createRoomStore };

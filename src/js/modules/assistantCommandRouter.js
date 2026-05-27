export function createAssistantCommandRouter({
    saveAssistantTtsGender,
    saveAssistantNotificationAudioGender,
    setAssistantStatus = () => { }
}) {
    function normalize(text = '') {
        return String(text || '').trim().toLowerCase();
    }

    function tryHandleCommand(rawText = '') {
        const text = normalize(rawText);
        if (!text.startsWith('/')) return { handled: false };

        if (text === '/ttsmale') {
            saveAssistantTtsGender?.('masculine');
            saveAssistantNotificationAudioGender?.('masculine');
            setAssistantStatus('Voz masculina activada.');
            return { handled: true, reply: '✅ Voz masculina activada (/ttsmale).' };
        }

        if (text === '/ttsfemale') {
            saveAssistantTtsGender?.('feminine');
            saveAssistantNotificationAudioGender?.('feminine');
            setAssistantStatus('Voz femenina activada.');
            return { handled: true, reply: '✅ Voz femenina activada (/ttsfemale).' };
        }

        return { handled: false };
    }

    return { tryHandleCommand };
}
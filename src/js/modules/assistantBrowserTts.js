export function createAssistantBrowserTts({
    windowRef = window,
    localeRef = () => 'es',
    getVoiceLang,
    normalizeLooseText,
    timeoutMs = 8000
}) {
    function supportsBrowserTts() {
        return !!windowRef?.speechSynthesis && typeof windowRef?.SpeechSynthesisUtterance === 'function';
    }

    function pickBrowserTtsVoice(preferredLang = '') {
        if (!windowRef?.speechSynthesis?.getVoices) return null;
        const voices = windowRef.speechSynthesis.getVoices() || [];
        if (!voices.length) return null;

        const preferred = String(preferredLang || '').toLowerCase();
        const primary = preferred.split('-')[0];

        const femaleHints = [
            'female', 'woman', 'girl', 'femenina', 'mujer', 'garota',
            'lucia', 'sofia', 'paulina', 'camila', 'elena', 'maria',
            'ana', 'clara', 'paula', 'isabela', 'isabella', 'monica'
        ];

        const voiceLooksFemale = (voice) => {
            const name = normalizeLooseText(voice?.name || '');
            if (!name) return false;
            return femaleHints.some((h) => name.includes(h));
        };

        const rankVoice = (voice) => {
            const lang = String(voice?.lang || '').toLowerCase();
            const femaleBoost = voiceLooksFemale(voice) ? 100 : 0;
            if (lang === preferred) return 300 + femaleBoost;
            if (lang.startsWith(`${primary}-`)) return 200 + femaleBoost;
            if (lang === primary) return 150 + femaleBoost;
            return femaleBoost;
        };

        return [...voices].sort((a, b) => rankVoice(b) - rankVoice(a))[0] || null;
    }

    async function ensureBrowserTtsVoices() {
        if (!supportsBrowserTts()) return [];
        const voicesNow = windowRef.speechSynthesis.getVoices() || [];
        if (voicesNow.length) return voicesNow;

        return new Promise((resolve) => {
            let settled = false;
            const done = () => {
                if (settled) return;
                settled = true;
                windowRef.speechSynthesis.onvoiceschanged = null;
                resolve(windowRef.speechSynthesis.getVoices() || []);
            };
            windowRef.speechSynthesis.onvoiceschanged = done;
            setTimeout(done, 1200);
        });
    }

    function stopBrowserTts() {
        if (!windowRef?.speechSynthesis) return;
        try {
            windowRef.speechSynthesis.cancel();
        } catch (_e) {
            // no-op
        }
    }

    async function speak(text = '') {
        if (!supportsBrowserTts()) return false;
        await ensureBrowserTtsVoices();

        return new Promise((resolve) => {
            try {
                stopBrowserTts();

                const utterance = new windowRef.SpeechSynthesisUtterance(String(text || '').trim());
                const preferredLang = getVoiceLang(localeRef());
                const voice = pickBrowserTtsVoice(preferredLang);

                if (voice) {
                    utterance.voice = voice;
                    utterance.lang = voice.lang || preferredLang;
                } else {
                    utterance.lang = preferredLang;
                }

                utterance.rate = 1;
                utterance.pitch = 1;
                utterance.volume = 1;

                let settled = false;
                const done = (ok) => {
                    if (settled) return;
                    settled = true;
                    resolve(ok);
                };

                utterance.onend = () => done(true);
                utterance.onerror = () => done(false);

                windowRef.speechSynthesis.speak(utterance);
                setTimeout(() => done(false), timeoutMs);
            } catch (_e) {
                resolve(false);
            }
        });
    }

    return {
        supportsBrowserTts,
        ensureBrowserTtsVoices,
        stopBrowserTts,
        pickBrowserTtsVoice,
        speak
    };
}
function normalizeGender(value = '') {
    const v = String(value || '').toLowerCase().trim();
    return (v === 'male' || v === 'masculine') ? 'masculine' : 'feminine';
}

export function createAssistantTtsService({
    getAssistantConfig,
    isAndroidRuntime,
    setAssistantStatus = () => { },
    // Implementaciones existentes (inyectadas desde scripts.js)
    speakWithAndroidElevenLabs,
    speakWithCapacitorTts,
    speakWithBrowserTts,
    logger = console
}) {
    async function tryProvider(provider, text, gender) {
        if (provider === 'android-elevenlabs') {
            return await speakWithAndroidElevenLabs(text, gender);
        }
        if (provider === 'capacitor') {
            return await speakWithCapacitorTts(text, gender);
        }
        if (provider === 'browser') {
            return await speakWithBrowserTts(text, gender);
        }
        return false;
    }

    async function speakAssistantText(text, opts = {}) {
        const content = String(text || '').trim();
        if (!content) return { ok: false, provider: null };

        const cfg = getAssistantConfig?.() || {};
        const preferred = String(opts.provider || cfg.ttsProvider || 'auto').trim().toLowerCase();
        const gender = normalizeGender(opts.gender || cfg.ttsGender || cfg.notificationAudioGender || 'feminine');

        // Mantener orden de fallback conservador
        const autoOrder = isAndroidRuntime?.()
            ? ['android-elevenlabs', 'capacitor', 'browser']
            : ['browser', 'capacitor'];

        const order = preferred === 'auto' ? autoOrder : [preferred];

        for (const provider of order) {
            try {
                const ok = await tryProvider(provider, content, gender);
                if (ok) return { ok: true, provider };
            } catch (err) {
                logger?.warn?.(`[assistantTtsService] fallo proveedor ${provider}`, err);
                if (preferred !== 'auto') throw err;
            }
        }

        setAssistantStatus('No se pudo reproducir TTS.');
        return { ok: false, provider: null };
    }

    return {
        normalizeGender,
        speakAssistantText
    };
}
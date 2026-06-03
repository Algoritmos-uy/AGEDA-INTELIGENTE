import { createAssistantTtsService } from './assistantTtsService.js';

export function createAssistantVoiceTtsController({
    windowRef = window,
    getAssistantConfig,
    setAssistantStatus,
    getVoiceLang,
    localeRef = () => 'es',
    normalizeTtsProviderValue,
    assistantAudioUtils,
    assistantBrowserTts,
    constants
}) {
    const {
        ASSISTANT_ANDROID_DEFAULT_TTS_API_URL,
        ASSISTANT_ANDROID_DEFAULT_TTS_MODEL,
        ASSISTANT_ANDROID_DEFAULT_TTS_VOICE,
        ASSISTANT_ANDROID_FEMALE_TTS_VOICE,
        ASSISTANT_ANDROID_MALE_TTS_VOICE,
        ASSISTANT_FISH_FEMALE_TTS_VOICE,
        ASSISTANT_FISH_MALE_TTS_VOICE,
        ASSISTANT_ANDROID_LOCAL_MALE_TTS_VOICE,
        ASSISTANT_ANDROID_LOCAL_FEMALE_TTS_VOICE
    } = constants;

    function resolveAndroidElevenLabsTtsUrl(baseUrl = '', voiceId = '') {
        let url = String(baseUrl || ASSISTANT_ANDROID_DEFAULT_TTS_API_URL).trim().replace(/\/+$/, '');
        const safeVoice = encodeURIComponent(String(voiceId || ASSISTANT_ANDROID_DEFAULT_TTS_VOICE).trim());
        if (!/\/text-to-speech(?:\/|$)/i.test(url)) url = `${url}/text-to-speech`;
        if (!/\/text-to-speech\/[^/]+$/i.test(url)) url = `${url}/${safeVoice}`;
        return url;
    }

    async function speakWithAndroidElevenLabs(text = '', gender = 'feminine') {
        try {
            const content = String(text || '').trim();
            if (!content) return false;
            if (typeof windowRef.appBridge?.synthesizeSpeech !== 'function') return false;

            const cfg = getAssistantConfig();
            const normalizedGender = String(gender || cfg.ttsGender || 'feminine').toLowerCase() === 'masculine'
                ? 'masculine'
                : 'feminine';

            const selectedProvider = normalizeTtsProviderValue(cfg.ttsProvider || 'auto') || 'auto';
            const voiceId = selectedProvider === 'fish'
                ? (normalizedGender === 'masculine' ? ASSISTANT_FISH_MALE_TTS_VOICE : ASSISTANT_FISH_FEMALE_TTS_VOICE)
                : (normalizedGender === 'masculine' ? ASSISTANT_ANDROID_MALE_TTS_VOICE : ASSISTANT_ANDROID_FEMALE_TTS_VOICE);

            const apiUrl = resolveAndroidElevenLabsTtsUrl(
                cfg.androidTtsApiUrl || ASSISTANT_ANDROID_DEFAULT_TTS_API_URL,
                voiceId
            );

            const result = await windowRef.appBridge.synthesizeSpeech({
                provider: selectedProvider,
                text: content,
                apiKey: String(cfg.androidTtsApiKey || '').trim(),
                apiUrl,
                model: String(cfg.androidTtsModel || ASSISTANT_ANDROID_DEFAULT_TTS_MODEL).trim(),
                voice: voiceId,
                locale: getVoiceLang(localeRef()),
                gender: normalizedGender
            });

            const audioBase64 = String(result?.audioBase64 || result?.audio || '').trim();
            if (!audioBase64) return false;

            const bytes = assistantAudioUtils.base64ToUint8Array(audioBase64);
            await assistantAudioUtils.playAssistantAudioBytes(bytes, result?.mimeType || 'audio/mpeg');
            return true;
        } catch {
            return false;
        }
    }

    function supportsCapacitorTts() {
        return typeof windowRef?.Capacitor?.Plugins?.TextToSpeech?.speak === 'function';
    }

    function resolveCapacitorLocalVoiceId() {
        const cfg = getAssistantConfig();
        const gender = String(cfg?.ttsGender || '').toLowerCase().trim();
        return gender === 'masculine'
            ? ASSISTANT_ANDROID_LOCAL_MALE_TTS_VOICE
            : (ASSISTANT_ANDROID_LOCAL_FEMALE_TTS_VOICE || '');
    }

    async function speakWithCapacitorTts(text = '') {
        if (!supportsCapacitorTts()) return false;
        try {
            const voiceId = resolveCapacitorLocalVoiceId();
            const payload = {
                text: String(text || '').trim(),
                lang: getVoiceLang(localeRef()),
                rate: 1,
                pitch: 1,
                volume: 1,
                category: 'playback'
            };
            if (voiceId) payload.voice = voiceId;
            await windowRef.Capacitor.Plugins.TextToSpeech.speak(payload);
            return true;
        } catch {
            return false;
        }
    }

    async function speakWithBrowserTts(text = '') {
        return assistantBrowserTts.speak(text);
    }

    const ttsService = createAssistantTtsService({
        getAssistantConfig,
        isAndroidRuntime: () => !!windowRef?.Capacitor?.isNativePlatform?.() && windowRef.Capacitor.getPlatform?.() === 'android',
        setAssistantStatus,
        speakWithAndroidElevenLabs,
        speakWithCapacitorTts,
        speakWithBrowserTts,
        logger: console
    });

    return {
        speakAssistantText: (text = '', opts = {}) => ttsService.speakAssistantText(text, opts)
    };
}
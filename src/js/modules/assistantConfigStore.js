function safeGet(storage, key, fallback = '') {
    try {
        const v = storage?.getItem?.(key);
        return v == null ? fallback : String(v);
    } catch (_e) {
        return fallback;
    }
}

function safeSet(storage, key, value) {
    try {
        storage?.setItem?.(key, String(value ?? ''));
    } catch (_e) {
        // no-op
    }
}

export function createAssistantConfigStore({
    storage = globalThis?.localStorage,
    keys,
    defaults,
    providers,
    normalizeSttProviderValue,
    normalizeTtsProviderValue
}) {
    function loadAssistantConfig() {
        try {
            const raw = safeGet(storage, keys.ASSISTANT_CONFIG_KEY, '');
            const parsed = raw ? JSON.parse(raw) : {};

            const provider = providers.ASSISTANT_PROVIDERS[parsed.provider]?.id || 'deepseek';
            const ttsEnabled = parsed.ttsEnabled !== false;
            const ttsProvider = providers.ASSISTANT_TTS_PROVIDERS[parsed.ttsProvider]?.id || 'auto';
            const sttProvider = providers.ASSISTANT_STT_PROVIDERS[parsed.sttProvider]?.id
                || providers.ASSISTANT_STT_PROVIDERS[safeGet(storage, keys.ASSISTANT_STT_PROVIDER_KEY, '').trim()]?.id
                || 'browser';

            return {
                provider,
                ttsEnabled,
                ttsProvider,
                sttProvider,
                sttModel: String(parsed.sttModel || safeGet(storage, keys.ASSISTANT_STT_MODEL_KEY, '')).trim(),
                sttApiUrl: String(parsed.sttApiUrl || safeGet(storage, keys.ASSISTANT_STT_APIURL_KEY, '')).trim(),
                openaiApiKey: String(parsed.openaiApiKey || safeGet(storage, keys.ASSISTANT_OPENAI_APIKEY_KEY, '')).trim(),
                googleApiKey: String(parsed.googleApiKey || safeGet(storage, keys.ASSISTANT_GOOGLE_APIKEY_KEY, '')).trim(),
                fishApiKey: String(parsed.fishApiKey || safeGet(storage, keys.ASSISTANT_FISH_APIKEY_KEY, '')).trim(),
                androidApiKey: String(parsed.androidApiKey || safeGet(storage, keys.ASSISTANT_ANDROID_APIKEY_KEY, '')).trim(),
                androidApiUrl: String(parsed.androidApiUrl || safeGet(storage, keys.ASSISTANT_ANDROID_APIURL_KEY, defaults.ASSISTANT_ANDROID_DEFAULT_API_URL)).trim(),
                androidModel: String(parsed.androidModel || safeGet(storage, keys.ASSISTANT_ANDROID_MODEL_KEY, defaults.ASSISTANT_ANDROID_DEFAULT_MODEL)).trim(),
                androidTtsApiKey: String(parsed.androidTtsApiKey || safeGet(storage, keys.ASSISTANT_ANDROID_TTS_APIKEY_KEY, '')).trim(),
                androidTtsApiUrl: String(parsed.androidTtsApiUrl || safeGet(storage, keys.ASSISTANT_ANDROID_TTS_APIURL_KEY, defaults.ASSISTANT_ANDROID_DEFAULT_TTS_API_URL)).trim(),
                androidTtsModel: String(parsed.androidTtsModel || safeGet(storage, keys.ASSISTANT_ANDROID_TTS_MODEL_KEY, defaults.ASSISTANT_ANDROID_DEFAULT_TTS_MODEL)).trim(),
                androidTtsVoice: String(parsed.androidTtsVoice || safeGet(storage, keys.ASSISTANT_ANDROID_TTS_VOICE_KEY, defaults.ASSISTANT_ANDROID_DEFAULT_TTS_VOICE)).trim(),
                ttsGender: String(parsed.ttsGender || safeGet(storage, keys.ASSISTANT_TTS_GENDER_KEY, '')).trim(),
                notificationAudioGender: String(parsed.notificationAudioGender || safeGet(storage, keys.ASSISTANT_NOTIFICATION_AUDIO_GENDER_KEY, 'feminine')).trim()
            };
        } catch (_e) {
            return {
                provider: 'deepseek',
                ttsEnabled: true,
                ttsProvider: 'auto',
                sttProvider: safeGet(storage, keys.ASSISTANT_STT_PROVIDER_KEY, 'browser').trim() || 'browser',
                sttModel: safeGet(storage, keys.ASSISTANT_STT_MODEL_KEY, '').trim(),
                sttApiUrl: safeGet(storage, keys.ASSISTANT_STT_APIURL_KEY, '').trim(),
                openaiApiKey: safeGet(storage, keys.ASSISTANT_OPENAI_APIKEY_KEY, '').trim(),
                googleApiKey: safeGet(storage, keys.ASSISTANT_GOOGLE_APIKEY_KEY, '').trim(),
                fishApiKey: safeGet(storage, keys.ASSISTANT_FISH_APIKEY_KEY, '').trim(),
                androidApiKey: safeGet(storage, keys.ASSISTANT_ANDROID_APIKEY_KEY, '').trim(),
                androidApiUrl: safeGet(storage, keys.ASSISTANT_ANDROID_APIURL_KEY, defaults.ASSISTANT_ANDROID_DEFAULT_API_URL).trim(),
                androidModel: safeGet(storage, keys.ASSISTANT_ANDROID_MODEL_KEY, defaults.ASSISTANT_ANDROID_DEFAULT_MODEL).trim(),
                androidTtsApiKey: safeGet(storage, keys.ASSISTANT_ANDROID_TTS_APIKEY_KEY, '').trim(),
                androidTtsApiUrl: safeGet(storage, keys.ASSISTANT_ANDROID_TTS_APIURL_KEY, defaults.ASSISTANT_ANDROID_DEFAULT_TTS_API_URL).trim(),
                androidTtsModel: safeGet(storage, keys.ASSISTANT_ANDROID_TTS_MODEL_KEY, defaults.ASSISTANT_ANDROID_DEFAULT_TTS_MODEL).trim(),
                androidTtsVoice: safeGet(storage, keys.ASSISTANT_ANDROID_TTS_VOICE_KEY, defaults.ASSISTANT_ANDROID_DEFAULT_TTS_VOICE).trim(),
                ttsGender: safeGet(storage, keys.ASSISTANT_TTS_GENDER_KEY, '').trim(),
                notificationAudioGender: safeGet(storage, keys.ASSISTANT_NOTIFICATION_AUDIO_GENDER_KEY, 'feminine').trim()
            };
        }
    }

    function saveAssistantConfig(config = {}) {
        try {
            safeSet(storage, keys.ASSISTANT_CONFIG_KEY, JSON.stringify(config));
            if (typeof config.androidApiKey === 'string') safeSet(storage, keys.ASSISTANT_ANDROID_APIKEY_KEY, config.androidApiKey);
            if (typeof config.sttProvider === 'string') safeSet(storage, keys.ASSISTANT_STT_PROVIDER_KEY, config.sttProvider);
            if (typeof config.sttModel === 'string') safeSet(storage, keys.ASSISTANT_STT_MODEL_KEY, config.sttModel);
            if (typeof config.sttApiUrl === 'string') safeSet(storage, keys.ASSISTANT_STT_APIURL_KEY, config.sttApiUrl);
            if (typeof config.openaiApiKey === 'string') safeSet(storage, keys.ASSISTANT_OPENAI_APIKEY_KEY, config.openaiApiKey);
            if (typeof config.googleApiKey === 'string') safeSet(storage, keys.ASSISTANT_GOOGLE_APIKEY_KEY, config.googleApiKey);
            if (typeof config.fishApiKey === 'string') safeSet(storage, keys.ASSISTANT_FISH_APIKEY_KEY, config.fishApiKey);
            if (typeof config.androidApiUrl === 'string') safeSet(storage, keys.ASSISTANT_ANDROID_APIURL_KEY, config.androidApiUrl);
            if (typeof config.androidModel === 'string') safeSet(storage, keys.ASSISTANT_ANDROID_MODEL_KEY, config.androidModel);
            if (typeof config.androidTtsApiKey === 'string') safeSet(storage, keys.ASSISTANT_ANDROID_TTS_APIKEY_KEY, config.androidTtsApiKey);
            if (typeof config.androidTtsApiUrl === 'string') safeSet(storage, keys.ASSISTANT_ANDROID_TTS_APIURL_KEY, config.androidTtsApiUrl);
            if (typeof config.androidTtsModel === 'string') safeSet(storage, keys.ASSISTANT_ANDROID_TTS_MODEL_KEY, config.androidTtsModel);
            if (typeof config.androidTtsVoice === 'string') safeSet(storage, keys.ASSISTANT_ANDROID_TTS_VOICE_KEY, config.androidTtsVoice);
            if (typeof config.ttsGender === 'string') safeSet(storage, keys.ASSISTANT_TTS_GENDER_KEY, config.ttsGender);
            if (typeof config.notificationAudioGender === 'string') safeSet(storage, keys.ASSISTANT_NOTIFICATION_AUDIO_GENDER_KEY, config.notificationAudioGender);
        } catch (_e) {
            // no-op
        }
    }

    function getAssistantConfig() {
        return loadAssistantConfig();
    }

    function saveAndroidAssistantApiKey(apiKey = '') {
        const cfg = getAssistantConfig();
        cfg.androidApiKey = String(apiKey || '').trim();
        saveAssistantConfig(cfg);
        return cfg.androidApiKey;
    }

    function saveApiKeyByProvider(provider = '', apiKey = '') {
        const p = String(provider || '').trim();
        const key = String(apiKey || '').trim();
        const cfg = getAssistantConfig();

        if (p === 'openai') cfg.openaiApiKey = key;
        else if (p === 'google') cfg.googleApiKey = key;
        else if (p === 'fish') cfg.fishApiKey = key;
        else cfg.androidTtsApiKey = key;

        saveAssistantConfig(cfg);
        return key;
    }

    function saveAssistantSttProvider(provider = '') {
        const normalized = normalizeSttProviderValue(provider);
        if (!normalized) return '';
        const cfg = getAssistantConfig();
        cfg.sttProvider = normalized;
        if (normalized === 'openai' && !cfg.sttModel) cfg.sttModel = 'gpt-4o-mini-transcribe';
        saveAssistantConfig(cfg);
        return normalized;
    }

    function saveAssistantTtsProvider(provider = '') {
        const normalized = normalizeTtsProviderValue(provider);
        if (!normalized) return '';
        const cfg = getAssistantConfig();
        cfg.ttsProvider = normalized;
        saveAssistantConfig(cfg);
        return normalized;
    }

    function saveAndroidAssistantTtsApiKey(apiKey = '') {
        const cfg = getAssistantConfig();
        cfg.androidTtsApiKey = String(apiKey || '').trim();
        saveAssistantConfig(cfg);
        return cfg.androidTtsApiKey;
    }

    function saveAndroidAssistantTtsVoice(voiceId = '') {
        const cfg = getAssistantConfig();
        cfg.androidTtsVoice = String(voiceId || '').trim();
        saveAssistantConfig(cfg);
        return cfg.androidTtsVoice;
    }

    function saveAssistantTtsGender(gender = '') {
        const normalized = String(gender || '').toLowerCase().trim();
        const value = normalized === 'male' || normalized === 'masculine' ? 'masculine' : 'feminine';
        const cfg = getAssistantConfig();
        cfg.ttsGender = value;
        saveAssistantConfig(cfg);
        return value;
    }

    function saveAssistantNotificationAudioGender(gender = 'feminine') {
        const value = String(gender || '').toLowerCase() === 'masculine' ? 'masculine' : 'feminine';
        const cfg = getAssistantConfig();
        cfg.notificationAudioGender = value;
        saveAssistantConfig(cfg);
        return value;
    }

    return {
        loadAssistantConfig,
        saveAssistantConfig,
        getAssistantConfig,
        saveAndroidAssistantApiKey,
        saveApiKeyByProvider,
        saveAssistantSttProvider,
        saveAssistantTtsProvider,
        saveAndroidAssistantTtsApiKey,
        saveAndroidAssistantTtsVoice,
        saveAssistantTtsGender,
        saveAssistantNotificationAudioGender
    };
}
export function createAssistantSubmitCommandController(deps) {
    const {
        tr,
        getAssistantConfig,
        normalizeTtsProviderValue,
        normalizeSttProviderValue,
        saveAndroidAssistantApiKey,
        saveApiKeyByProvider,
        saveAssistantTtsProvider,
        saveAssistantSttProvider,
        saveAndroidAssistantTtsVoice,
        saveAssistantTtsGender,
        saveAssistantNotificationAudioGender,
        saveAssistantConfig,
        appendAssistantMessage,
        setAssistantStatus,
        clearAssistantInput,
        getAssistantTtsProvider,
        setPendingTtsSetup,
        getPendingTtsSetup,
        notifier,
        getEvents,
        constants
    } = deps;

    const {
        ASSISTANT_ANDROID_FEMALE_TTS_VOICE,
        ASSISTANT_ANDROID_MALE_TTS_VOICE,
        ASSISTANT_FISH_DEFAULT_TTS_MODEL,
        ASSISTANT_FISH_FEMALE_TTS_VOICE,
        ASSISTANT_FISH_MALE_TTS_VOICE
    } = constants;

    async function tryHandle(text = '') {
        const apiKeyCmd = text.match(/^\/(?:apikey|api_key)\s+(.+)$/i);
        if (apiKeyCmd) {
            const key = saveAndroidAssistantApiKey(apiKeyCmd[1]);
            clearAssistantInput();
            const msg = key ? tr('assistant.apiKeySaved') : tr('assistant.apiKeyMissing');
            appendAssistantMessage({ role: 'assistant', content: msg });
            setAssistantStatus(msg);
            return true;
        }

        const ttsApiKeyProviderCmd = text.match(/^\/(?:ttskey|elevenlabs_key)\s+(elevenlabs|fish|openai|google|11labs)\s+(.+)$/i);
        if (ttsApiKeyProviderCmd) {
            const provider = normalizeTtsProviderValue(ttsApiKeyProviderCmd[1]);
            const key = saveApiKeyByProvider(provider, ttsApiKeyProviderCmd[2]);
            if (key && getPendingTtsSetup()?.step === 'apiKey') setPendingTtsSetup(null);
            clearAssistantInput();
            const msg = key ? tr('assistant.ttsApiKeySavedProvider', { provider }) : tr('assistant.ttsApiKeyMissing');
            appendAssistantMessage({ role: 'assistant', content: msg });
            setAssistantStatus(msg);
            return true;
        }

        const ttsApiKeyCmd = text.match(/^\/(?:ttskey|elevenlabs_key)\s+(.+)$/i);
        if (ttsApiKeyCmd) {
            const cfg = getAssistantConfig();
            const selectedProvider = normalizeTtsProviderValue(cfg.ttsProvider || 'elevenlabs') || 'elevenlabs';
            const key = saveApiKeyByProvider(selectedProvider, ttsApiKeyCmd[1]);
            if (key && getPendingTtsSetup()?.step === 'apiKey') setPendingTtsSetup(null);
            clearAssistantInput();
            const msg = key ? tr('assistant.ttsApiKeySaved') : tr('assistant.ttsApiKeyMissing');
            appendAssistantMessage({ role: 'assistant', content: msg });
            setAssistantStatus(msg);
            return true;
        }

        const ttsProviderCmd = text.match(/^\/(?:ttsprovider)\s+(.+)$/i);
        if (ttsProviderCmd) {
            const provider = saveAssistantTtsProvider(ttsProviderCmd[1]);
            if (provider) setPendingTtsSetup({ step: 'apiKey', provider });
            clearAssistantInput();
            const msg = provider ? tr('assistant.ttsProviderSaved', { provider }) : tr('assistant.ttsProviderInvalid');
            appendAssistantMessage({ role: 'assistant', content: msg });
            setAssistantStatus(msg);
            return true;
        }

        const sttProviderCmd = text.match(/^\/(?:sttprovider|stt)\s+(.+)$/i);
        if (sttProviderCmd) {
            const provider = saveAssistantSttProvider(sttProviderCmd[1]);
            clearAssistantInput();
            const msg = provider ? tr('assistant.sttProviderSaved', { provider }) : tr('assistant.sttProviderInvalid');
            appendAssistantMessage({ role: 'assistant', content: msg });
            setAssistantStatus(msg);
            return true;
        }

        const sttKeyCmd = text.match(/^\/(?:sttkey)\s+(?:(elevenlabs|openai|google|11labs)\s+)?(.+)$/i);
        if (sttKeyCmd) {
            const cfg = getAssistantConfig();
            const provider = normalizeSttProviderValue(sttKeyCmd[1] || cfg.sttProvider || 'elevenlabs') || 'elevenlabs';
            const key = saveApiKeyByProvider(provider, sttKeyCmd[2]);
            clearAssistantInput();
            const msg = key ? tr('assistant.sttApiKeySaved', { provider }) : tr('assistant.sttApiKeyMissing');
            appendAssistantMessage({ role: 'assistant', content: msg });
            setAssistantStatus(msg);
            return true;
        }

        const ttsVoiceCmd = text.match(/^\/(?:ttsvoice|voiceid)\s+(.+)$/i);
        if (ttsVoiceCmd) {
            const voice = saveAndroidAssistantTtsVoice(ttsVoiceCmd[1]);
            clearAssistantInput();
            const msg = voice ? tr('assistant.ttsVoiceSaved', { voice }) : tr('assistant.ttsVoiceMissing');
            appendAssistantMessage({ role: 'assistant', content: msg });
            setAssistantStatus(msg);
            return true;
        }

        const ttsFemaleCmd = text.match(/^\/(?:ttsfemale|vozfemenina)$/i);
        if (ttsFemaleCmd) {
            const cfg = getAssistantConfig();
            const selectedProvider = normalizeTtsProviderValue(getAssistantTtsProvider() || cfg.ttsProvider || 'auto') || 'auto';
            saveAssistantTtsGender('feminine');
            saveAssistantNotificationAudioGender('feminine');
            let voice = saveAndroidAssistantTtsVoice(ASSISTANT_ANDROID_FEMALE_TTS_VOICE);
            if (selectedProvider === 'fish') {
                cfg.androidTtsModel = ASSISTANT_FISH_DEFAULT_TTS_MODEL;
                cfg.androidTtsVoice = ASSISTANT_FISH_FEMALE_TTS_VOICE;
                saveAssistantConfig(cfg);
                voice = cfg.androidTtsVoice;
            }
            try { notifier.rescheduleAll(getEvents()); } catch (_e) { /* no-op */ }
            clearAssistantInput();
            const msg = tr('assistant.ttsFemaleVoiceSet', { voice });
            appendAssistantMessage({ role: 'assistant', content: msg });
            setAssistantStatus(msg);
            return true;
        }

        const ttsMaleCmd = text.match(/^\/(?:ttsmale|vozmasculina)$/i);
        if (ttsMaleCmd) {
            const cfg = getAssistantConfig();
            const selectedProvider = normalizeTtsProviderValue(getAssistantTtsProvider() || cfg.ttsProvider || 'auto') || 'auto';
            saveAssistantTtsGender('masculine');
            saveAssistantNotificationAudioGender('masculine');
            if (selectedProvider === 'fish') {
                cfg.androidTtsModel = ASSISTANT_FISH_DEFAULT_TTS_MODEL;
                cfg.androidTtsVoice = ASSISTANT_FISH_MALE_TTS_VOICE;
            } else {
                cfg.androidTtsVoice = ASSISTANT_ANDROID_MALE_TTS_VOICE;
            }
            saveAssistantConfig(cfg);
            try { await notifier.rescheduleAll(getEvents()); } catch (_e) { /* no-op */ }
            clearAssistantInput();
            const msg = tr('assistant.ttsMaleVoiceSet', { voice: String(cfg.androidTtsVoice || '').trim() });
            appendAssistantMessage({ role: 'assistant', content: msg });
            setAssistantStatus(msg);
            return true;
        }

        return false;
    }

    return { tryHandle };
}
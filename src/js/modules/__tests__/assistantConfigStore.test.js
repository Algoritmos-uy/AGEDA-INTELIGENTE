import { describe, it, expect } from 'vitest';
import { createAssistantConfigStore } from '../assistantConfigStore.js';

function createStorageMock() {
    const map = new Map();
    return {
        getItem: (k) => (map.has(k) ? map.get(k) : null),
        setItem: (k, v) => map.set(k, String(v)),
    };
}

describe('assistantConfigStore', () => {
    const keys = {
        ASSISTANT_CONFIG_KEY: 'cfg',
        ASSISTANT_ANDROID_APIKEY_KEY: 'a_api',
        ASSISTANT_ANDROID_APIURL_KEY: 'a_url',
        ASSISTANT_ANDROID_MODEL_KEY: 'a_model',
        ASSISTANT_STT_PROVIDER_KEY: 'stt_p',
        ASSISTANT_STT_MODEL_KEY: 'stt_m',
        ASSISTANT_STT_APIURL_KEY: 'stt_u',
        ASSISTANT_OPENAI_APIKEY_KEY: 'o_key',
        ASSISTANT_GOOGLE_APIKEY_KEY: 'g_key',
        ASSISTANT_FISH_APIKEY_KEY: 'f_key',
        ASSISTANT_ANDROID_TTS_APIKEY_KEY: 't_key',
        ASSISTANT_ANDROID_TTS_APIURL_KEY: 't_url',
        ASSISTANT_ANDROID_TTS_MODEL_KEY: 't_model',
        ASSISTANT_ANDROID_TTS_VOICE_KEY: 't_voice',
        ASSISTANT_TTS_GENDER_KEY: 't_gender',
        ASSISTANT_NOTIFICATION_AUDIO_GENDER_KEY: 'n_gender'
    };

    const defaults = {
        ASSISTANT_ANDROID_DEFAULT_API_URL: 'https://x',
        ASSISTANT_ANDROID_DEFAULT_MODEL: 'm1',
        ASSISTANT_ANDROID_DEFAULT_TTS_API_URL: 'https://tts',
        ASSISTANT_ANDROID_DEFAULT_TTS_MODEL: 'v3',
        ASSISTANT_ANDROID_DEFAULT_TTS_VOICE: 'voice1'
    };

    const providers = {
        ASSISTANT_PROVIDERS: { deepseek: { id: 'deepseek' } },
        ASSISTANT_STT_PROVIDERS: { browser: { id: 'browser' }, openai: { id: 'openai' } },
        ASSISTANT_TTS_PROVIDERS: { auto: { id: 'auto' }, fish: { id: 'fish' } }
    };

    it('carga defaults cuando storage está vacío', () => {
        const store = createAssistantConfigStore({
            storage: createStorageMock(),
            keys,
            defaults,
            providers,
            normalizeSttProviderValue: (v) => String(v || '').trim() || '',
            normalizeTtsProviderValue: (v) => String(v || '').trim() || ''
        });

        const cfg = store.getAssistantConfig();
        expect(cfg.provider).toBe('deepseek');
        expect(cfg.ttsProvider).toBe('auto');
        expect(cfg.androidApiUrl).toBe(defaults.ASSISTANT_ANDROID_DEFAULT_API_URL);
    });

    it('guarda y normaliza provider TTS', () => {
        const storage = createStorageMock();
        const store = createAssistantConfigStore({
            storage,
            keys,
            defaults,
            providers,
            normalizeSttProviderValue: (v) => String(v || '').toLowerCase().trim(),
            normalizeTtsProviderValue: (v) => String(v || '').toLowerCase().trim()
        });

        const v = store.saveAssistantTtsProvider('FISH');
        expect(v).toBe('fish');
        const cfg = store.getAssistantConfig();
        expect(cfg.ttsProvider).toBe('fish');
    });
});
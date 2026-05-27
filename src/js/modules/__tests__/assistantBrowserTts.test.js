import { describe, it, expect, vi } from 'vitest';
import { createAssistantBrowserTts } from '../assistantBrowserTts.js';

describe('assistantBrowserTts', () => {
    it('retorna false si no hay soporte', async () => {
        const tts = createAssistantBrowserTts({
            windowRef: {},
            localeRef: () => 'es',
            getVoiceLang: () => 'es-ES',
            normalizeLooseText: (v) => String(v || '').toLowerCase()
        });

        const ok = await tts.speak('hola');
        expect(ok).toBe(false);
    });

    it('habla cuando browser TTS está disponible', async () => {
        const speakMock = vi.fn((utt) => {
            setTimeout(() => utt.onend?.(), 0);
        });

        const windowRef = {
            SpeechSynthesisUtterance: function Utterance(text) { this.text = text; },
            speechSynthesis: {
                getVoices: () => [{ name: 'Lucia Female', lang: 'es-ES' }],
                cancel: vi.fn(),
                speak: speakMock,
                onvoiceschanged: null
            }
        };

        const tts = createAssistantBrowserTts({
            windowRef,
            localeRef: () => 'es',
            getVoiceLang: () => 'es-ES',
            normalizeLooseText: (v) => String(v || '').toLowerCase(),
            timeoutMs: 200
        });

        const ok = await tts.speak('hola');
        expect(ok).toBe(true);
        expect(speakMock).toHaveBeenCalledTimes(1);
    });
});
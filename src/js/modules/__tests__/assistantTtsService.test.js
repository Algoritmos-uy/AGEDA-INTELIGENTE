import { describe, it, expect, vi } from 'vitest';
import { createAssistantTtsService } from '../assistantTtsService.js';

describe('assistantTtsService', () => {
    it('en auto usa fallback en orden Android', async () => {
        const service = createAssistantTtsService({
            getAssistantConfig: () => ({ ttsProvider: 'auto', ttsGender: 'masculine' }),
            isAndroidRuntime: () => true,
            setAssistantStatus: vi.fn(),
            speakWithAndroidElevenLabs: vi.fn().mockResolvedValue(false),
            speakWithCapacitorTts: vi.fn().mockResolvedValue(true),
            speakWithBrowserTts: vi.fn().mockResolvedValue(false),
            logger: { warn: vi.fn() }
        });

        const res = await service.speakAssistantText('hola');
        expect(res.ok).toBe(true);
        expect(res.provider).toBe('capacitor');
    });

    it('provider fijo no hace fallback', async () => {
        const android = vi.fn().mockResolvedValue(true);
        const cap = vi.fn().mockResolvedValue(true);

        const service = createAssistantTtsService({
            getAssistantConfig: () => ({ ttsProvider: 'android-elevenlabs' }),
            isAndroidRuntime: () => true,
            setAssistantStatus: vi.fn(),
            speakWithAndroidElevenLabs: android,
            speakWithCapacitorTts: cap,
            speakWithBrowserTts: vi.fn(),
            logger: { warn: vi.fn() }
        });

        const res = await service.speakAssistantText('hola');
        expect(res.ok).toBe(true);
        expect(android).toHaveBeenCalledTimes(1);
        expect(cap).toHaveBeenCalledTimes(0);
    });
});
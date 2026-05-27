import { describe, it, expect, vi } from 'vitest';
import { createAssistantAudioUtils } from '../assistantAudioUtils.js';

describe('assistantAudioUtils', () => {
    it('convierte base64 <-> bytes', () => {
        const windowRef = {
            atob: (s) => Buffer.from(s, 'base64').toString('binary'),
            btoa: (s) => Buffer.from(s, 'binary').toString('base64'),
            URL: { createObjectURL: vi.fn(), revokeObjectURL: vi.fn() },
            Audio: function () { this.play = vi.fn().mockResolvedValue(); this.pause = vi.fn(); }
        };

        const utils = createAssistantAudioUtils({ windowRef });
        const original = new Uint8Array([72, 111, 108, 97]); // "Hola"
        const b64 = utils.bytesToBase64(original);
        const back = utils.base64ToUint8Array(b64);

        expect(Array.from(back)).toEqual(Array.from(original));
    });

    it('playAssistantAudioBytes falla con payload vacío', async () => {
        const windowRef = {
            atob: (s) => Buffer.from(s, 'base64').toString('binary'),
            btoa: (s) => Buffer.from(s, 'binary').toString('base64'),
            URL: { createObjectURL: vi.fn(), revokeObjectURL: vi.fn() },
            Audio: function () { this.play = vi.fn().mockResolvedValue(); this.pause = vi.fn(); }
        };

        const utils = createAssistantAudioUtils({ windowRef });
        await expect(utils.playAssistantAudioBytes(new Uint8Array())).rejects.toThrow('EMPTY_TTS_AUDIO');
    });

    it('playAssistantAudioBytes reproduce audio y guarda referencia actual', async () => {
        const play = vi.fn().mockResolvedValue();
        const pause = vi.fn();

        const windowRef = {
            atob: (s) => Buffer.from(s, 'base64').toString('binary'),
            btoa: (s) => Buffer.from(s, 'binary').toString('base64'),
            URL: {
                createObjectURL: vi.fn().mockReturnValue('blob://x'),
                revokeObjectURL: vi.fn()
            },
            Audio: function AudioMock() {
                this.play = play;
                this.pause = pause;
                this.onended = null;
                this.onerror = null;
            }
        };

        const audioRef = { current: null };
        const utils = createAssistantAudioUtils({ windowRef, audioRef });

        await utils.playAssistantAudioBytes(new Uint8Array([1, 2, 3]), 'audio/mpeg');

        expect(play).toHaveBeenCalledTimes(1);
        expect(audioRef.current).toBeTruthy();
    });
});
import { describe, it, expect } from 'vitest';
import { createAssistantStatusUi } from '../assistantStatusUi.js';

describe('assistantStatusUi', () => {
    it('setea estado y busy', () => {
        const status = { textContent: '' };
        const send = { disabled: false };
        const input = { disabled: false };
        const voice = { disabled: false };
        const thread = { scrollTop: 0, scrollHeight: 1000 };

        const ui = createAssistantStatusUi({
            assistantStatusEl: status,
            assistantSendBtn: send,
            assistantInput: input,
            assistantVoiceBtn: voice,
            assistantThread: thread,
            requestAnimationFrameFn: (cb) => cb(),
            toPlainAssistantText: (v) => String(v || '')
        });

        ui.setAssistantStatus('ok');
        ui.setAssistantBusy(true);
        ui.scrollAssistantBottom();

        expect(status.textContent).toBe('ok');
        expect(send.disabled).toBe(true);
        expect(input.disabled).toBe(true);
        expect(voice.disabled).toBe(true);
        expect(thread.scrollTop).toBe(1000);
    });
});
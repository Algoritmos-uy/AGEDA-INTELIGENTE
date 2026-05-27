import { describe, it, expect, vi } from 'vitest';
import { createAssistantRemoteClient } from '../assistantRemoteClient.js';

describe('assistantRemoteClient', () => {
    it('lanza NO_API_KEY si falta key', async () => {
        const client = createAssistantRemoteClient({
            getAssistantConfig: () => ({ androidApiKey: '' }),
            defaultApiUrl: 'https://api.deepseek.com/v1/chat/completions',
            defaultModel: 'deepseek-chat',
            fetchImpl: vi.fn()
        });

        await expect(client.callAssistantAndroid([{ role: 'user', content: 'hola' }]))
            .rejects.toMatchObject({ code: 'NO_API_KEY' });
    });

    it('retorna contenido cuando API responde ok', async () => {
        const fetchMock = vi.fn().mockResolvedValue({
            ok: true,
            json: async () => ({
                choices: [{ message: { content: 'respuesta ok' } }]
            })
        });

        const client = createAssistantRemoteClient({
            getAssistantConfig: () => ({
                androidApiKey: 'abc',
                androidApiUrl: 'https://api.deepseek.com/v1/chat/completions',
                androidModel: 'deepseek-chat'
            }),
            defaultApiUrl: 'x',
            defaultModel: 'y',
            fetchImpl: fetchMock
        });

        const out = await client.callAssistantAndroid([{ role: 'user', content: 'hola' }]);
        expect(out).toBe('respuesta ok');
        expect(fetchMock).toHaveBeenCalledTimes(1);
    });
});
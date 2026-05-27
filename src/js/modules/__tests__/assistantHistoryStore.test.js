import { describe, it, expect } from 'vitest';
import { createAssistantHistoryStore } from '../assistantHistoryStore.js';

function createStorageMock() {
    const map = new Map();
    return {
        getItem: (k) => (map.has(k) ? map.get(k) : null),
        setItem: (k, v) => map.set(k, String(v)),
    };
}

describe('assistantHistoryStore', () => {
    it('carga historial válido y filtra entradas inválidas', () => {
        const storage = createStorageMock();
        storage.setItem('thread', JSON.stringify([
            { role: 'user', content: 'hola' },
            { role: 'assistant', content: 'ok' },
            { role: 'system', content: 'x' }
        ]));

        const store = createAssistantHistoryStore({
            storage,
            storeKey: 'thread',
            welcomeVersionKey: 'w',
            welcomeVersion: '1',
            maxItems: 30
        });

        const list = store.loadAssistantHistory();
        expect(list.length).toBe(2);
        expect(list[0].role).toBe('user');
    });

    it('marca welcome version', () => {
        const storage = createStorageMock();
        const store = createAssistantHistoryStore({
            storage,
            storeKey: 'thread',
            welcomeVersionKey: 'w',
            welcomeVersion: '1.3.6',
            maxItems: 30
        });

        expect(store.shouldShowAssistantWelcome([{ role: 'assistant', content: 'x' }])).toBe(true);
        store.markAssistantWelcomeSeen();
        expect(store.shouldShowAssistantWelcome([{ role: 'assistant', content: 'x' }])).toBe(false);
    });
});
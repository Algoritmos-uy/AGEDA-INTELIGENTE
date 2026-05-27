export function createAssistantHistoryStore({
    storage = globalThis?.localStorage,
    storeKey,
    welcomeVersionKey,
    welcomeVersion,
    maxItems = 30
}) {
    const legacyDesktopOnlyRx = /(available only in the desktop app|solo en la app de escritorio|apenas no app desktop).*(electron)/i;

    function loadAssistantHistory() {
        try {
            const raw = storage?.getItem?.(storeKey);
            if (!raw) return [];
            const parsed = JSON.parse(raw);
            if (!Array.isArray(parsed)) return [];

            return parsed
                .slice(-maxItems)
                .filter((m) => m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string')
                .filter((m) => !(m.role === 'assistant' && legacyDesktopOnlyRx.test(m.content)))
                .map((m) => ({ role: m.role, content: m.content }));
        } catch (_e) {
            return [];
        }
    }

    function saveAssistantHistory(messages = []) {
        try {
            const clean = (Array.isArray(messages) ? messages : [])
                .filter((m) => m && (m.role === 'user' || m.role === 'assistant'))
                .slice(-maxItems)
                .map((m) => ({ role: m.role, content: String(m.content || '') }));
            storage?.setItem?.(storeKey, JSON.stringify(clean));
        } catch (_e) {
            // no-op
        }
    }

    function shouldShowAssistantWelcome(messages = []) {
        if (!Array.isArray(messages) || !messages.length) return true;
        try {
            const current = String(storage?.getItem?.(welcomeVersionKey) || '').trim();
            return current !== String(welcomeVersion || '').trim();
        } catch (_e) {
            return false;
        }
    }

    function markAssistantWelcomeSeen() {
        try {
            storage?.setItem?.(welcomeVersionKey, String(welcomeVersion || ''));
        } catch (_e) {
            // no-op
        }
    }

    return {
        loadAssistantHistory,
        saveAssistantHistory,
        shouldShowAssistantWelcome,
        markAssistantWelcomeSeen
    };
}
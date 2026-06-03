export function createAssistantModalPreferencesController({
    getTtsToggleEl,
    tr,
    getAssistantConfig,
    saveAssistantConfig,
    getTtsEnabled,
    setTtsEnabled,
    setAssistantStatus
}) {
    function renderAssistantTtsToggle() {
        const el = getTtsToggleEl();
        if (!el) return;
        const enabled = !!getTtsEnabled();
        el.checked = enabled;
        el.title = enabled
            ? tr('assistant.ttsToggleTitleOn')
            : tr('assistant.ttsToggleTitleOff');
    }

    function handleAssistantTtsToggle() {
        const el = getTtsToggleEl();
        if (!el) return;

        const enabled = !!el.checked;
        setTtsEnabled(enabled);

        const cfg = getAssistantConfig();
        cfg.ttsEnabled = enabled;
        saveAssistantConfig(cfg);

        renderAssistantTtsToggle();
        setAssistantStatus(enabled ? tr('assistant.ttsOn') : tr('assistant.ttsOff'));
    }

    return {
        renderAssistantTtsToggle,
        handleAssistantTtsToggle
    };
}
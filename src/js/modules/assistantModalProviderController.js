export function createAssistantModalProviderController({
    tr,
    getAssistantConfig,
    saveAssistantConfig,
    getProvider,
    setProvider,
    providersMap,
    getProviderBtnEl
}) {
    function getAssistantProviderLabel() {
        const prov = getProvider() || 'deepseek';
        return providersMap?.[prov]?.label || 'DeepSeek';
    }

    function renderAssistantProviderBtn() {
        const btn = getProviderBtnEl?.();
        if (!btn) return;
        btn.textContent = tr('assistant.providerLabel', { provider: getAssistantProviderLabel() });
        btn.title = tr('assistant.providerTitle');
    }

    async function promptAssistantProvider(force = false) {
        const current = getProvider() || 'deepseek';
        const cfg = getAssistantConfig();

        if (!force) return { provider: current };

        // Mantener comportamiento actual (único provider activo)
        const prov = 'deepseek';
        cfg.provider = prov;
        saveAssistantConfig(cfg);
        setProvider(prov);
        renderAssistantProviderBtn();

        return { provider: prov };
    }

    return {
        getAssistantProviderLabel,
        renderAssistantProviderBtn,
        promptAssistantProvider
    };
}
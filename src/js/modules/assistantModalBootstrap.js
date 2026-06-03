import { createAssistantModalController } from './assistantModalController.js';

export function createAssistantModalBootstrap({
    getRefs,
    tr,
    renderAssistantProviderBtn,
    promptAssistantProvider,
    handleAssistantSubmit,
    setupAssistantVoice,
    handleAssistantTtsToggle,
    clearAssistantThread,
    shouldShowAssistantWelcome,
    appendAssistantMessage,
    markAssistantWelcomeSeen,
    scrollAssistantBottom,
    setAssistantStatus,
    onBeforeClose
}) {
    let controller = null;

    function ensure() {
        if (controller) return controller;

        controller = createAssistantModalController({
            getRefs,
            tr,
            renderAssistantProviderBtn,
            promptAssistantProvider,
            handleAssistantSubmit,
            setupAssistantVoice,
            handleAssistantTtsToggle,
            clearAssistantThread,
            shouldShowAssistantWelcome,
            appendAssistantMessage,
            markAssistantWelcomeSeen,
            scrollAssistantBottom,
            setAssistantStatus,
            onBeforeClose
        });

        return controller;
    }

    function setup() {
        ensure().setup();
    }

    return { setup, ensure };
}
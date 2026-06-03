export function createAssistantModalController(deps) {
    const {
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
    } = deps;

    let bound = false;
    let providerBtn = null;

    function open() {
        const { assistantModal, assistantOpenBtn, assistantStrings } = getRefs();
        const modal = assistantModal || document.getElementById('assistant-modal');
        if (!modal) return;

        modal.classList.remove('is-hidden');
        modal.querySelector('.modal__dialog')?.focus?.();
        setAssistantStatus(tr('assistant.scopeHint'));

        if (shouldShowAssistantWelcome()) {
            appendAssistantMessage({ role: 'assistant', content: assistantStrings.welcome });
            markAssistantWelcomeSeen();
        }

        scrollAssistantBottom();
    }

    function close() {
        const { assistantModal, assistantOpenBtn } = getRefs();
        const modal = assistantModal || document.getElementById('assistant-modal');
        const openBtn = assistantOpenBtn || document.getElementById('assistant-open');

        onBeforeClose?.();
        modal?.classList?.add('is-hidden');
        openBtn?.focus();
    }

    function setup() {
        const refs = getRefs();
        const modal = refs.assistantModal || document.getElementById('assistant-modal');
        const openBtn = refs.assistantOpenBtn || document.getElementById('assistant-open');
        if (!modal || !openBtn) return;

        if (bound) {
            renderAssistantProviderBtn();
            return;
        }

        bound = true;

        const closeButtons = [
            refs.assistantCloseBtn || document.getElementById('assistant-close'),
            refs.assistantCloseFooterBtn || document.getElementById('assistant-close-footer')
        ];
        const backdrop = modal.querySelector('[data-dismiss="assistant"]');

        const titleGroup = modal.querySelector('.modal__title-group');
        if (titleGroup) {
            providerBtn = titleGroup.querySelector('#assistant-provider');
            if (!providerBtn) {
                providerBtn = document.createElement('button');
                providerBtn.type = 'button';
                providerBtn.id = 'assistant-provider';
                providerBtn.className = 'btn btn--ghost';
                providerBtn.style.marginLeft = '0.5rem';
                titleGroup.appendChild(providerBtn);
            }
            providerBtn.addEventListener('click', () => promptAssistantProvider(true));
            renderAssistantProviderBtn();
        }

        openBtn.addEventListener('click', open);
        closeButtons.forEach((btn) => btn?.addEventListener('click', close));
        backdrop?.addEventListener('click', close);

        document.addEventListener('keydown', (evt) => {
            const currentModal = refs.assistantModal || document.getElementById('assistant-modal');
            if (evt.key === 'Escape' && currentModal && !currentModal.classList.contains('is-hidden')) {
                close();
            }
        });

        refs.assistantForm?.addEventListener('submit', handleAssistantSubmit);
        setupAssistantVoice();
        refs.assistantTtsToggle?.addEventListener('change', handleAssistantTtsToggle);
        refs.assistantClearBtn?.addEventListener('click', (evt) => {
            evt.preventDefault();
            clearAssistantThread();
        });
    }

    return { setup, open, close };
}
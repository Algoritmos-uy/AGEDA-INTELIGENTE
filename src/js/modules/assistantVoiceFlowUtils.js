export function createAssistantVoiceFlowUtils({
    navigatorRef = navigator,
    assistantForm,
    assistantInput,
    tr,
    setAssistantStatus,
    mapVoiceErrorCode,
    localeRef = () => 'es'
}) {
    async function ensureAssistantMicrophonePermission() {
        if (!navigatorRef?.mediaDevices?.getUserMedia) return true;
        try {
            const stream = await navigatorRef.mediaDevices.getUserMedia({ audio: true });
            stream.getTracks().forEach((track) => track.stop());
            return true;
        } catch (e) {
            const code = e?.name === 'NotAllowedError'
                ? 'not-allowed'
                : e?.name === 'NotFoundError'
                    ? 'audio-capture'
                    : 'unknown';
            setAssistantStatus(mapVoiceErrorCode(code, localeRef()));
            return false;
        }
    }

    function submitAssistantFromVoice() {
        setAssistantStatus(tr('assistant.textCapturedPreparing'));
        setTimeout(() => {
            if (!assistantInput?.value?.trim()) {
                setAssistantStatus(tr('assistant.textMissing'));
                return;
            }
            setAssistantStatus(tr('assistant.textCapturedSending'));
            assistantForm?.requestSubmit?.();
        }, 650);
    }

    return {
        ensureAssistantMicrophonePermission,
        submitAssistantFromVoice
    };
}
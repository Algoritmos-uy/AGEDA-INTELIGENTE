export function createAssistantVoiceController({
    windowRef = window,
    assistantVoiceBtn,
    tr,
    localeRef = () => 'es',
    getVoiceLang,
    hasVoiceRecognitionSupport,
    createVoiceRecognizer,
    cleanVoiceTranscript,
    mapVoiceErrorCode,
    setAssistantStatus = () => { },
    ensureAssistantMicrophonePermission = async () => true,
    startVoiceRecorderFlow = async () => { },
    stopVoiceRecorderFlow = () => { },
    appendTranscript = () => { },
    hasBufferedTranscript = () => false,
    finalizeTranscript = () => { },
    isSubmitting = () => false,
    onListeningChange = () => { },
    onClearRetryTimer = () => { },
    silenceSubmitMs = 2400
}) {
    let recognizer = null;
    let listening = false;
    let stopRequested = false;
    let finalizeTimer = null;
    let bound = false;
    let voiceMode = 'recognition';

    function setListening(next) {
        listening = !!next;
        onListeningChange(listening);
    }

    function clearFinalizeTimer() {
        if (finalizeTimer) {
            clearTimeout(finalizeTimer);
            finalizeTimer = null;
        }
    }

    function scheduleFinalize() {
        clearFinalizeTimer();
        finalizeTimer = setTimeout(() => {
            finalizeTranscript();
        }, silenceSubmitMs);
    }

    function computeMode() {
        const isElectronRuntime = /Electron/i.test(String(navigator?.userAgent || ''));
        const canUseRecognition = hasVoiceRecognitionSupport(windowRef);
        const canUseRecorder = !!navigator?.mediaDevices?.getUserMedia;
        if (isElectronRuntime && canUseRecorder) return 'recorder';
        if (!canUseRecognition && canUseRecorder) return 'recorder';
        return 'recognition';
    }

    function canUseAnyVoice() {
        const canUseRecognition = hasVoiceRecognitionSupport(windowRef);
        const canUseRecorder = !!navigator?.mediaDevices?.getUserMedia;
        return canUseRecognition || canUseRecorder;
    }

    function ensureRecognizer() {
        if (recognizer) return recognizer;

        recognizer = createVoiceRecognizer({
            windowRef,
            locale: localeRef(),
            getVoiceLang,
            handlers: {
                onstart: () => {
                    setListening(true);
                    setAssistantStatus(tr('assistant.listening'));
                },
                onresult: (event) => {
                    let transcript = '';
                    for (let i = event.resultIndex; i < event.results.length; i += 1) {
                        const result = event.results[i];
                        if (!result?.[0]?.transcript) continue;
                        transcript += ` ${result[0].transcript}`;
                    }
                    transcript = cleanVoiceTranscript(transcript);
                    if (!transcript) return;
                    appendTranscript(transcript);
                    scheduleFinalize();
                },
                onerror: (event) => {
                    setListening(false);
                    setAssistantStatus(mapVoiceErrorCode(String(event?.error || 'unknown'), localeRef()));
                },
                onend: () => {
                    if (stopRequested) {
                        stopRequested = false;
                        setListening(false);
                        clearFinalizeTimer();
                        setAssistantStatus(tr('assistant.scopeHint'));
                        return;
                    }

                    if (hasBufferedTranscript() && !isSubmitting()) {
                        finalizeTranscript();
                        return;
                    }

                    setListening(false);
                    setAssistantStatus(tr('assistant.scopeHint'));
                }
            }
        });

        return recognizer;
    }

    async function startRecognition() {
        const r = ensureRecognizer();
        if (!r) {
            setAssistantStatus(tr('assistant.recognitionUnavailable'));
            return;
        }

        r.lang = getVoiceLang(localeRef());
        try {
            r.start();
        } catch (_e) {
            setAssistantStatus(tr('assistant.recognitionStartFailed'));
        }
    }

    function stop() {
        stopRequested = true;
        onClearRetryTimer();
        clearFinalizeTimer();

        if (voiceMode === 'recorder') {
            stopVoiceRecorderFlow();
            setListening(false);
            return;
        }

        try { recognizer?.stop?.(); } catch (_e) { /* no-op */ }
        setListening(false);
    }

    async function toggle() {
        if (!assistantVoiceBtn) return;

        if (listening) {
            stop();
            return;
        }

        if (navigator && 'onLine' in navigator && !navigator.onLine) {
            setAssistantStatus(tr('assistant.offline'));
            return;
        }

        const micReady = await ensureAssistantMicrophonePermission();
        if (!micReady) return;

        stopRequested = false;
        onClearRetryTimer();

        if (voiceMode === 'recorder') {
            await startVoiceRecorderFlow();
            setListening(true);
            setAssistantStatus(tr('assistant.listening'));
            return;
        }

        await startRecognition();
    }

    function setup() {
        if (!assistantVoiceBtn) return;

        voiceMode = computeMode();
        if (!canUseAnyVoice()) {
            assistantVoiceBtn.disabled = true;
            assistantVoiceBtn.title = tr('assistant.voiceUnsupported');
            return;
        }

        assistantVoiceBtn.disabled = false;
        if (!bound) {
            assistantVoiceBtn.addEventListener('click', toggle);
            bound = true;
        }
    }

    return {
        setup,
        toggle,
        stop,
        isListening: () => listening,
        getMode: () => voiceMode
    };
}
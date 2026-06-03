export function createAssistantVoiceRecorderController({
    windowRef = window,
    tr,
    setAssistantStatus = () => { },
    getAssistantConfig,
    normalizeSttProviderValue,
    getVoiceLang,
    cleanVoiceTranscript,
    bytesToBase64,
    chunksToAudioBlob,
    resolveRecorderMimeType,
    startRecorderCapture,
    stopRecorderCapture,
    isRetryableSttError,
    getSttRetryDelayMs,
    localeRef = () => 'es',
    isStopRequested = () => false,
    onListeningChange = () => { },
    onTranscriptReady = () => { },
    maxRetries = 2
}) {
    let recorder = null;
    let stream = null;
    let mimeType = 'audio/webm';
    let chunks = [];
    let retryCount = 0;
    let retryTimer = null;
    let discardNextStop = false; // <-- nuevo

    function clearRetryTimer() {
        if (retryTimer) {
            clearTimeout(retryTimer);
            retryTimer = null;
        }
    }

    function stop({ discard = false } = {}) {
        clearRetryTimer();
        discardNextStop = !!discard;
        stopRecorderCapture({ recorder, stream });
        recorder = null;
        stream = null;
        onListeningChange(false);
    }

    async function transcribeRecordedAudio(blob) {
        try {
            if (!blob || !blob.size) throw new Error('EMPTY_AUDIO');
            if (typeof windowRef.appBridge?.transcribeSpeech !== 'function') throw new Error('STT_UNAVAILABLE');

            setAssistantStatus(tr('assistant.transcribing'));

            const cfg = getAssistantConfig();
            const provider = normalizeSttProviderValue(cfg.sttProvider || 'browser') || 'browser';
            if (provider === 'browser') {
                setAssistantStatus('Configura STT remoto: /sttprovider openai (o google/elevenlabs).');
                return;
            }

            const arr = new Uint8Array(await blob.arrayBuffer());
            const audioBase64 = bytesToBase64(arr);

            const result = await windowRef.appBridge.transcribeSpeech({
                provider,
                model: String(cfg.sttModel || '').trim(),
                apiUrl: String(cfg.sttApiUrl || '').trim(),
                language: getVoiceLang(localeRef()),
                mimeType: blob.type || mimeType || 'audio/webm',
                audioBase64,
                apiKey: provider === 'openai'
                    ? String(cfg.openaiApiKey || '').trim()
                    : provider === 'google'
                        ? String(cfg.googleApiKey || '').trim()
                        : String(cfg.androidTtsApiKey || '').trim(),
            });

            const transcript = cleanVoiceTranscript(result?.text || result?.transcript || result?.content || '');
            if (!transcript) throw new Error('EMPTY_TRANSCRIPT');

            retryCount = 0;
            onTranscriptReady(transcript);
        } catch (err) {
            const raw = err?.message || err?.code || '';
            if (!isStopRequested() && isRetryableSttError(raw) && retryCount < maxRetries) {
                retryCount += 1;
                const waitMs = getSttRetryDelayMs(retryCount);
                setAssistantStatus(tr('assistant.networkRetry', { current: retryCount, max: maxRetries }));
                clearRetryTimer();
                retryTimer = setTimeout(() => {
                    if (!isStopRequested()) start();
                }, waitMs);
                return;
            }
            setAssistantStatus(tr('assistant.transcriptFailed'));
        } finally {
            onListeningChange(false);
        }
    }

    async function start() {
        try {
            chunks = [];
            const pickedMime = resolveRecorderMimeType(windowRef);

            const started = await startRecorderCapture({
                windowRef,
                mimeType: pickedMime,
                onData: (chunk) => chunks.push(chunk),
                onStop: async () => {
                    if (discardNextStop) {
                        discardNextStop = false;
                        chunks = [];
                        return;
                    }

                    const blob = chunksToAudioBlob(chunks, mimeType || pickedMime || 'audio/webm');
                    chunks = [];
                    if (!blob || blob.size < 1200) {
                        setAssistantStatus(tr('assistant.transcriptFailed'));
                        return;
                    }
                    await transcribeRecordedAudio(blob);
                },
                onError: () => setAssistantStatus(tr('assistant.transcriptFailed'))
            });

            recorder = started.recorder;
            stream = started.stream;
            mimeType = started.mimeType || pickedMime || 'audio/webm';

            onListeningChange(true);
            setAssistantStatus(tr('assistant.listening'));
        } catch (_e) {
            onListeningChange(false);
            setAssistantStatus(tr('assistant.voiceServiceFallback'));
        }
    }

    return {
        start,
        stop,
        clearRetryTimer
    };
}
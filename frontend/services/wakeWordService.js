const LANGUAGE = "en-US";

import {
    ASSISTANT_CONFIG
} from "../../shared/assistantConfig.mjs";

function getSpeechRecognition() {

    return window.SpeechRecognition ||
           window.webkitSpeechRecognition;

}


// Check and optionally download the local language model
export async function prepareWakeModel(allowInstall = false) {

    const SpeechRecognition = getSpeechRecognition();

    if (
        !SpeechRecognition ||
        !SpeechRecognition.available ||
        !SpeechRecognition.install ||
        !("processLocally" in SpeechRecognition.prototype)
    ) {
        throw new Error(
            "Local speech recognition is not supported"
        );
    }

    const options = {
        langs: [LANGUAGE],
        processLocally: true
    };

    const availability =
        await SpeechRecognition.available(options);

    if (availability === "available") {
        return;
    }

    if (
        allowInstall &&
        ["downloadable", "downloading"].includes(availability)
    ) {

        const installed =
            await SpeechRecognition.install(options);

        if (installed) {
            return;
        }
    }

    throw new Error(
        "Local English speech model is unavailable or not installed"
    );
}


// Normalize recognized speech
function normalizeSpeech(text) {

    return text

        .normalize("NFKC")

        .toLowerCase()

        .replace(/[^\p{L}\p{N}\p{M}]+/gu, " ")

        .trim();

}


// Check whether recognized speech contains the wake word
function containsWakeWord(transcript) {

    const normalized = normalizeSpeech(transcript);

    const speech = ` ${normalized} `;


    return ASSISTANT_CONFIG.wakeWordAliases.some(alias => {

        const normalizedAlias = normalizeSpeech(alias);

        return normalizedAlias.length > 0 &&

            speech.includes(` ${normalizedAlias} `);

    });

}

// Wake-word detection controller
export function createWakeWordDetector({
    onWake,
    onReady,
    onError
}) {

    let recognition = null;
    let enabled = false;
    let audioTrack = null;
    let restartTimer = null;


    function listen() {

        if (!enabled || recognition) {
            return;
        }

        const SpeechRecognition = getSpeechRecognition();

        const instance = new SpeechRecognition();

        recognition = instance;

        instance.lang = LANGUAGE;
        instance.processLocally = true;
        instance.continuous = true;
        instance.interimResults = true;


        // Use contextual biasing if available
        if (
            window.SpeechRecognitionPhrase &&
            "phrases" in instance
        ) {

           instance.phrases =
                ASSISTANT_CONFIG.wakeWordAliases.flatMap(alias => [

                    new SpeechRecognitionPhrase(alias, 5),

                    new SpeechRecognitionPhrase(`Hey ${alias}`, 5)

                ]);
        }


        instance.onstart = () => {

            if (enabled) {
                onReady();
            }

        };


        instance.onresult = (event) => {

            if (!enabled) {
                return;
            }

            for (
                let i = event.resultIndex;
                i < event.results.length;
                i++
            ) {

                const transcript =
                    event.results[i][0].transcript.toLowerCase();

                // Detect the wake word
               const detected = containsWakeWord(transcript);

                if (detected) {

                    console.log(
                            `${ASSISTANT_CONFIG.name} wake word detected`
                        );

                    pause();

                    onWake();

                    return;

                }
            }
        };


        instance.onerror = (event) => {

            if (
                !enabled ||
                event.error === "aborted" ||
                event.error === "no-speech"
            ) {
                return;
            }

            pause();

            onError(event.error);

        };


        instance.onend = () => {

            recognition = null;

            // Resume listening if wake mode remains enabled
            if (enabled) {

                restartTimer = setTimeout(listen, 300);

            }

        };


        try {

            // Listen using our existing microphone stream
            instance.start(audioTrack);

        } catch (error) {

            recognition = null;
            enabled = false;

            onError(error.message);

        }
    }


    function start(track) {

        audioTrack = track;

        enabled = true;

        clearTimeout(restartTimer);

        listen();

    }


    function pause() {

        enabled = false;

        clearTimeout(restartTimer);

        try {
            recognition?.abort();
        } catch {
            // Recognition may already have ended
        }

    }


    return {
        start,
        pause
    };

}
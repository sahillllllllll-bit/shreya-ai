import {
    audioToBase64
} from "../../utils/audioUtils.js";

import {
    prepareWakeModel,
    createWakeWordDetector
} from "../../services/wakeWordService.js";

import {
    startSilenceDetection
} from "../../services/silenceDetection.js";
import {
    ASSISTANT_CONFIG
} from "../../../shared/assistantConfig.mjs";
import {

    getPreferredMicrophone,

    savePreferredMicrophone,

    openPreferredMicrophone

} from "../../services/audioDeviceService.js";


let stream = null;
let activeRecording = null;
let isProcessing = false;
let wakeEnabled = false;

let wakeExpiresAt = 0;

let expiryTimer = null;
let microphoneChanging = false;


let status = {
    phase: "idle",
    enabled: false,
    message: "Ready"
};


// Publish status to background and popup
function publish(phase, message = "") {

    status = {
        phase,
        enabled: wakeEnabled,
        message,
        expiresAt: wakeExpiresAt
   };

    chrome.runtime.sendMessage({

        action: "SHREYA_STATUS",

        ...status

    }).catch(console.error);

}


// Get or reuse microphone stream
async function getMicrophone() {

    // Reuse the existing microphone stream
    if (stream?.active) {
        return stream;
    }

    // Open the user's preferred microphone
    stream = await openPreferredMicrophone();

    console.log(
        "Shreya microphone:",
        stream.getAudioTracks()[0]?.label
    );

    return stream;

}


async function changeMicrophone(deviceId) {

    if (
        activeRecording ||
        isProcessing ||
        microphoneChanging
    ) {

        throw new Error(
            "Finish the current command first"
        );

    }


    microphoneChanging = true;

    let previousId;

    let previousExpiry = 0;

    let changed = false;


    try {

        previousId = await getPreferredMicrophone();

        if (previousId === deviceId) {

            return status;

        }


        expireWakeModeIfNeeded();


        // Preserve the existing 45-day session expiry
        previousExpiry = wakeEnabled
            ? wakeExpiresAt
            : 0;


        changed = true;


        // Release the old microphone
        if (wakeEnabled) {

            disableWakeMode();

        } else {

            releaseMicrophone();

        }


        // Save new microphone
        await savePreferredMicrophone(deviceId);


        // Restart wake-word mode with the new microphone
        if (previousExpiry > Date.now()) {

            await enableWakeMode(previousExpiry);

        } else {

            publish("idle", "Microphone preference saved");

        }


        return status;

    } catch (error) {

        // Restore the previous microphone if switching fails
        if (changed) {

            try {

                await savePreferredMicrophone(previousId);

                if (previousExpiry > Date.now()) {

                    await enableWakeMode(previousExpiry);

                }

            } catch (restoreError) {

                publish("error", restoreError.message);

            }

        }

        throw error;

    } finally {

        microphoneChanging = false;

        resumeWakeMode();

    }

}

// Release microphone when wake mode is disabled
function releaseMicrophone() {

    if (wakeEnabled || activeRecording) {
        return;
    }

    stream?.getTracks().forEach(track => track.stop());

    stream = null;

}


// Return to wake-word standby
function resumeWakeMode() {

    if (expireWakeModeIfNeeded()) {
    return;
}

    if (
        !wakeEnabled ||
        activeRecording ||
        isProcessing
    ) {
        return;
    }

    const track = stream?.getAudioTracks()[0];

    if (!track || track.readyState !== "live") {

        wakeEnabled = false;

        releaseMicrophone();

        publish("error", "Microphone disconnected");

        return;

    }

    wakeDetector.start(track);

}


// Create wake-word detector
const wakeDetector = createWakeWordDetector({

    onReady() {

        if (
            wakeEnabled &&
            !activeRecording &&
            !isProcessing
        ) {

            publish(
    "standby",
    `Say "${ASSISTANT_CONFIG.name}"`
);

        }

    },

   onWake() {

    if (
        microphoneChanging ||
        !wakeEnabled ||
        expireWakeModeIfNeeded()
    ) {

        return;

    }

    startRecording(
        crypto.randomUUID(),
        "wake"
    ).catch(console.error);

},

   onError(error) {

    disableWakeMode();

    publish("error", error);

}

});


// Enable hands-free mode
async function enableWakeMode(expiresAt) {

    // Reject expired or invalid sessions
    if (
        !Number.isFinite(expiresAt) ||
        expiresAt <= Date.now()
    ) {

        throw new Error("Invalid or expired session");

    }


    if (wakeEnabled) {

        wakeExpiresAt = expiresAt;

        publish(status.phase, status.message);

        return;

    }


    if (activeRecording || isProcessing) {

        throw new Error(
            "Finish the current command first"
        );

    }


    try {

        await prepareWakeModel(false);


        // Respect existing Chrome microphone permission
        const permission =
            await navigator.permissions.query({

                name: "microphone"

            });


        if (permission.state !== "granted") {

            throw new Error(
                "Please enable microphone permission first"
            );

        }


        const microphone = await getMicrophone();


        // Check again after asynchronous initialization
        if (Date.now() >= expiresAt) {

            throw new Error("Session has expired");

        }


        wakeExpiresAt = expiresAt;

        wakeEnabled = true;


        // Check expiry every second
        clearInterval(expiryTimer);

        expiryTimer = setInterval(

            expireWakeModeIfNeeded,

            1000

        );


        // Stop wake mode if microphone access is revoked
        microphone.getAudioTracks().forEach(track => {

            track.addEventListener("ended", () => {

                if (wakeEnabled && stream === microphone) {

                    disableWakeMode();

                    publish("error", "Microphone disconnected");

                }

            }, { once: true });

        });


        publish(
            "starting",
            "Starting wake-word detection"
        );

        resumeWakeMode();

    } catch (error) {

        wakeEnabled = false;

        wakeExpiresAt = 0;

        clearInterval(expiryTimer);

        releaseMicrophone();

        publish("error", error.message);

        throw error;

    }

}


// Disable hands-free mode
function disableWakeMode() {

    wakeEnabled = false;
    wakeExpiresAt = 0;

        clearInterval(expiryTimer);

        expiryTimer = null;
    wakeDetector.pause();

    // Cancel an unfinished wake-activated recording
    if (activeRecording?.source === "wake") {

        stopRecording(
            activeRecording.id,
            false
        );

    }

    releaseMicrophone();

    if (activeRecording || isProcessing) {

        publish(status.phase, status.message);

    } else {

        publish("idle", "Wake-word mode disabled");

    }

}

function expireWakeModeIfNeeded() {

    if (
        wakeEnabled &&
        Date.now() >= wakeExpiresAt
    ) {

        disableWakeMode();

       console.log(
            `${ASSISTANT_CONFIG.name}: Wake session expired`
        );

        return true;

    }

    return false;

}


// Handle completion and return to standby
function finish(phase, message) {

    isProcessing = false;

    releaseMicrophone();

    publish(phase, message);

    if (wakeEnabled) {

        setTimeout(resumeWakeMode, 700);

    }

}


// Start recording from popup, keyboard or wake word
async function startRecording(id, source = "keyboard") {

    if (activeRecording || isProcessing) {

       throw new Error(
    `${ASSISTANT_CONFIG.name} is already busy`
);

    }

    // Pause wake detection during actual recording
    wakeDetector.pause();


    const job = {

        id,
        source,

        recorder: null,

        chunks: [],

        shouldSend: false,

        stopRequested: false,

        timer: null,

        stopSilence: null,

        error: null,

        startedAt: 0

    };


    activeRecording = job;

            // Capture the original browser tab in parallel
        job.voiceTargetPromise = chrome.runtime.sendMessage({

            action: "CAPTURE_VOICE_TARGET"

        })

        .then(response => {

            return response?.success

                ? response.result

                : null;

        })

        .catch(() => null);

    publish("starting", "Starting microphone");


    try {

        const microphone = await getMicrophone();


        // The command may have been cancelled during startup
        if (job.stopRequested) {

            activeRecording = null;

            finish("idle", "Recording cancelled");

            return;

        }


        const recorder = new MediaRecorder(microphone, {

            mimeType: "audio/webm;codecs=opus",

            audioBitsPerSecond: 32000

        });

        job.recorder = recorder;


        recorder.ondataavailable = (event) => {

            if (event.data.size > 0) {

                job.chunks.push(event.data);

            }

        };


        recorder.onerror = () => {

            job.error = "Audio recording failed";

            stopRecording(id, false);

        };


        // Called after recording has stopped
        recorder.onstop = async () => {

            clearTimeout(job.timer);

            job.stopSilence?.();

            activeRecording = null;
           if (job.source === "wake") {

                expireWakeModeIfNeeded();

                if (!wakeEnabled) {

                    finish("idle", "Hands-free session ended");

                    return;

                }

            }

            // Ignore cancelled or extremely short recordings
            if (
                !job.shouldSend ||
                performance.now() - job.startedAt < 300
            ) {

                finish(

                    job.error ? "error" : "idle",

                    job.error || "Recording cancelled"

                );

                return;

            }


            const blob = new Blob(job.chunks, {

                type: "audio/webm"

            });


            if (!blob.size) {

                finish("error", "No audio recorded");

                return;

            }


            isProcessing = true;

            releaseMicrophone();

            publish(
                "processing",
                "Understanding your command..."
            );


            try {

                const audio = await audioToBase64(blob);

                if (
                    job.source === "wake" &&
                    (!wakeEnabled || expireWakeModeIfNeeded())
                ) {

                    finish("idle", "Hands-free session ended");

                    return;

                }
                // Reuse your existing Gemini integration
                const voiceTarget =
                    await job.voiceTargetPromise;


                const response =
                    await chrome.runtime.sendMessage({

                        action: "VOICE_COMMAND",

                        audio,

                        mimeType: "audio/webm",

                        source: job.source,

                        voiceTarget

                    });


                if (!response?.success) {

                    throw new Error(
                        response?.error || "Command failed"
                    );

                }


                finish(
                    "done",
                    response.result?.result?.message ||
                    response.result?.message ||
                    "Command completed"
                );
            } catch (error) {

                finish("error", error.message);

            }

        };


        recorder.start();

        job.startedAt = performance.now();

       publish(
    "recording",
    `${ASSISTANT_CONFIG.name} is listening...`
);

        // Safety limit on recording duration
        job.timer = setTimeout(() => {

            // Popup keeps its previous auto-submit behaviour
            // Other recording modes cancel at the safety limit
            stopRecording(id, source === "popup");

        }, source === "popup" ? 10000 : 15000);


        // Automatic silence detection only in wake mode
        if (source === "wake") {

            const cleanup =
                await startSilenceDetection(

                    microphone,

                    // Three seconds of silence
                    () => stopRecording(id, true),

                    // No speech detected
                    () => stopRecording(id, false)

                );


            if (
                activeRecording === job &&
                recorder.state === "recording"
            ) {

                job.stopSilence = cleanup;

            } else {

                cleanup();

            }

        }

    } catch (error) {

        job.error = error.message;

        if (job.recorder?.state === "recording") {

            stopRecording(id, false);

        } else if (activeRecording === job) {

            activeRecording = null;

            finish("error", error.message);

        }

        throw error;

    }

}


// Stop an active recording
function stopRecording(id, shouldSend = true) {

    const job = activeRecording;

    if (!job || job.id !== id) {
        return;
    }

    job.shouldSend = shouldSend;

    job.stopRequested = true;

    clearTimeout(job.timer);

    job.stopSilence?.();


    if (job.recorder?.state === "recording") {

        job.recorder.stop();

    }

}


// Receive messages from background.js
chrome.runtime.onMessage.addListener(

    (message, sender, sendResponse) => {

        if (
            message.target !== "offscreen" ||
            sender.id !== chrome.runtime.id
        ) {
            return false;
        }


        async function handleMessage() {

            switch (message.action) {

                case "WAKE_ENABLE":

                    await enableWakeMode(message.expiresAt);

                    break;


                case "WAKE_DISABLE":

                    disableWakeMode();

                    break;


                case "WAKE_STATUS":

                    break;

                case "MICROPHONE_CHANGE":

                    await changeMicrophone(message.deviceId);

                    break;


                case "PTT_START":

                    await startRecording(
                        message.sessionId,
                        message.source || "keyboard"
                    );

                    break;


                case "PTT_STOP":

                    stopRecording(
                        message.sessionId,
                        true
                    );

                    break;


                case "PTT_CANCEL":

                    stopRecording(
                        message.sessionId,
                        false
                    );

                    break;


                default:

                    throw new Error("Unknown audio action");

            }


            return {
                success: true,
                ...status
            };

        }


        handleMessage()

            .then(sendResponse)

            .catch(error => {

                sendResponse({

                    success: false,

                    error: error.message

                });

            });


        return true;

    }

);
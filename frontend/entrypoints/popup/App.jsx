import { useState, useEffect, useRef } from "react";

import {

    VOICE_TYPING_KEY,

    VOICE_TYPING_ORIGINS,

    isVoiceTypingEnabled

} from "../../services/voiceTypingService.js";

import {
    Mic,
    Square,
    LoaderCircle
} from "lucide-react";

import {
    prepareWakeModel
} from "../../services/wakeWordService.js";

import {

    getMicrophones,

    getPreferredMicrophone

} from "../../services/audioDeviceService.js";

import {
    ASSISTANT_CONFIG
} from "../../../shared/assistantConfig.mjs";


async function sendCommand(action, options = {}) {

    const response =
        await chrome.runtime.sendMessage({

            action,

            ...options

        });

    if (!response?.success) {

        throw new Error(
            response?.error || "Command failed"
        );

    }

    return response.result;

}


function App() {

    const [voiceTypingEnabled, setVoiceTypingEnabled] =
     useState(false);

    const [voiceTypingLoading, setVoiceTypingLoading] =
     useState(false);

    const [status, setStatus] = useState({

        phase: "idle",

        enabled: false,

        message: "Ready"

    });
    
    const [microphones, setMicrophones] =
    useState([]);

    const [preferredMic, setPreferredMic] =
        useState("default");

    const [micLoading, setMicLoading] =
        useState(false);

    const [pending, setPending] = useState(false);

    const [error, setError] = useState("");

    const sessionRef = useRef(null);

    const portRef = useRef(null);


    const isRecording = status.phase === "recording";

    const isProcessing = status.phase === "processing";

    useEffect(() => {

    isVoiceTypingEnabled()

        .then(setVoiceTypingEnabled)

        .catch(error => {

            setError(error.message);

        });

     }, []);

     async function toggleVoiceTyping() {

    setVoiceTypingLoading(true);

    setError("");


    try {

        // Disable Universal Voice Typing
        if (voiceTypingEnabled) {

            await chrome.storage.local.set({

                [VOICE_TYPING_KEY]: false

            });


            setVoiceTypingEnabled(false);


            // Revoke optional website permissions
            await chrome.permissions.remove({

                origins: VOICE_TYPING_ORIGINS

            });


            return;

        }


        // Request optional website permission
        const granted =
            await chrome.permissions.request({

                origins: VOICE_TYPING_ORIGINS

            });


        if (!granted) {

            throw new Error(
                "Website access permission was not granted"
            );

        }


        // Save the user's preference
        await chrome.storage.local.set({

            [VOICE_TYPING_KEY]: true

        });


        setVoiceTypingEnabled(true);

    } catch (error) {

        setError(error.message);

    } finally {

        setVoiceTypingLoading(false);

    }

}

     useEffect(() => {

            loadMicrophones();

        }, []);

    // Load current assistant state
    useEffect(() => {

        const port = chrome.runtime.connect({

            name: "shreya-popup-recording"

        });

        portRef.current = port;


        function handleStatus(message, sender) {

            if (
                message.action === "SHREYA_STATUS" &&
                sender.id === chrome.runtime.id &&
                sender.url ===
                    chrome.runtime.getURL("offscreen.html")
            ) {

                setStatus(message);


                if ([
                    "processing",
                    "done",
                    "idle",
                    "error",
                    "standby"
                ].includes(message.phase)) {

                    sessionRef.current = null;

                }

            }

        }


        chrome.runtime.onMessage.addListener(
            handleStatus
        );


         
        


        sendCommand("WAKE_STATUS")

            .then(setStatus)

            .catch(error => setError(error.message));


        return () => {

            chrome.runtime.onMessage.removeListener(
                handleStatus
            );

            port.disconnect();

            portRef.current = null;

        };

    }, []);

    async function loadMicrophones() {

    try {

        const devices = await getMicrophones();

        const savedMic = await getPreferredMicrophone();

        setMicrophones(devices);

        setPreferredMic(savedMic);

    } catch (error) {

        setError(error.message);

    }

}

     async function handleMicrophoneChange(event) {

    const deviceId = event.target.value;

    setMicLoading(true);
    setPending(true);
    setError("");

    try {

        const result = await sendCommand(
            "MICROPHONE_CHANGE",
            { deviceId }
        );

        setPreferredMic(deviceId);
        setStatus(result);

    } catch (error) {

        setError(error.message);

        await loadMicrophones();

    } finally {

        setMicLoading(false);
        setPending(false);

    }
}


    // Turn hands-free mode ON or OFF
    async function toggleWakeMode() {

        setPending(true);

        setError("");


        try {

            if (status.enabled) {

                const result =
                    await sendCommand("WAKE_DISABLE");

                setStatus(result);

            } else {

                // Download local language model if necessary
                await prepareWakeModel(true);


                const result =
                    await sendCommand("WAKE_ENABLE");

                setStatus(result);

            }

        } catch (error) {

            setError(error.message);

        } finally {

            setPending(false);

        }

    }


    // Existing manual microphone functionality
    async function handleMicrophone() {

        setPending(true);

        setError("");


        try {

            if (sessionRef.current) {

                await sendCommand("PTT_STOP", {

                    sessionId: sessionRef.current

                });

                sessionRef.current = null;

                portRef.current?.postMessage({

                    sessionId: null

                });

            } else {

                const id = crypto.randomUUID();

                sessionRef.current = id;


                portRef.current?.postMessage({

                    sessionId: id

                });


                const result =
                    await sendCommand("PTT_START", {

                        sessionId: id,

                        source: "popup"

                    });

                setStatus(result);

            }

        } catch (error) {

            sessionRef.current = null;

            setError(error.message);

        } finally {

            setPending(false);

        }

    }


    // Existing permission page
    function enableMicrophone() {

        chrome.tabs.create({

            url: chrome.runtime.getURL(
                "permission.html"
            )

        });

    }


    return (

        <div className="w-[320px] bg-white text-black p-5">


            {/* Header */}

            <div className="text-center">

                <h1 className="text-2xl font-bold">
                    {ASSISTANT_CONFIG.displayName}
                </h1>

                <p className="text-xs text-gray-500">
                    {ASSISTANT_CONFIG.tagline}
                </p>

            </div>


            {/* Wake Word Toggle */}

            <div className="flex items-center justify-between
                            border rounded-xl p-3 mt-5">

                <div>

                    <p className="text-sm font-semibold">
                        Hands-free mode
                    </p>

                    <p className="text-xs text-gray-500">
                        Say "{ASSISTANT_CONFIG.name}" to activate
                    </p>

                </div>


                <button

                    role="switch"

                    aria-checked={status.enabled}

                    aria-label="Hands-free mode"

                    onClick={toggleWakeMode}

                    disabled={pending}

                    className={`w-11 h-6 rounded-full
                    flex items-center p-1 transition

                    ${status.enabled
                        ? "bg-green-500"
                        : "bg-gray-300"
                    }`}

                >

                    <span className={`w-4 h-4 bg-white
                        rounded-full transition-transform

                        ${status.enabled
                            ? "translate-x-5"
                            : "translate-x-0"
                        }`}

                    />

                </button>

            </div>


            {/* Manual microphone */}

            <div className="flex flex-col items-center mt-7">

                <button

                    onClick={handleMicrophone}

                    disabled={
                        pending ||
                        isProcessing ||
                        status.phase === "starting" ||
                        (isRecording && !sessionRef.current)
                    }

                    className={`w-20 h-20 rounded-full
                    flex items-center justify-center
                    text-white transition cursor-pointer

                    ${isRecording

                        ? "bg-green-500 animate-pulse"

                        : isProcessing

                            ? "bg-amber-500"

                            : "bg-black"

                    }`}

                >

                    {isProcessing ? (

                        <LoaderCircle
                            size={30}
                            className="animate-spin"
                        />

                    ) : isRecording ? (

                        <Square size={28} />

                    ) : (

                        <Mic size={32} />

                    )}

                </button>


                <p className="mt-3 text-sm font-medium">

                    {isRecording

                        ? "Listening..."

                        : isProcessing

                            ? "Processing..."

                            : "Tap to speak"

                    }

                </p>

            </div>


            {/* Current Status */}

            <div className="bg-gray-100 rounded-xl p-3 mt-5">

                <p className="text-xs text-gray-500">
                    Current status
                </p>

                <p className="text-sm mt-1">

                    {pending

                        ? "Please wait..."

                        : error || status.message

                    }

                </p>

            </div>


            {/* Activation Methods */}

            <div className="mt-5 text-xs space-y-2">

                <p className="font-semibold">
                    Activation methods
                </p>

                <p>Alt + Shift + S — Open popup</p>

                <p>Alt + Q / Fn + F8 — Hold to speak</p>

               <p>
                    Say "{ASSISTANT_CONFIG.name}" — Hands-free activation
                </p>

            </div>


            <button

                onClick={enableMicrophone}

                className="w-full border rounded-lg
                           p-2 text-xs mt-4"

            >

                Enable Microphone Permission

            </button>


           <p className="text-[10px] text-gray-500
              text-center mt-4">

    {ASSISTANT_CONFIG.name}'s wake-word detection
    runs locally.

    Recorded commands are processed by Gemini.

    Hands-free mode keeps your microphone active.

</p>

           <p className="text-xs text-gray-400
              text-center border-t mt-4 pt-3">

    {ASSISTANT_CONFIG.displayName}
    {" | "}
    {ASSISTANT_CONFIG.version}

</p>

            {/* Audio Settings */}

<div className="border rounded-xl p-3 mt-4">

    <div className="flex items-center justify-between">

        <p className="text-sm font-semibold">
            Audio Settings
        </p>

        <button
            onClick={loadMicrophones}
            disabled={micLoading || pending}
            className="text-xs text-blue-600 cursor-pointer"
        >
            Refresh
        </button>

    </div>


    <label
        htmlFor="preferred-mic"
        className="text-xs text-gray-500 block mt-3"
    >
        Preferred microphone
    </label>

{/* Universal Voice Typing */}

<div className="border rounded-xl p-3 mt-4">

    <div className="flex items-center justify-between">

        <div>

            <p className="text-sm font-semibold">
                Universal Voice Typing
            </p>

            <p className="text-[10px] text-gray-500">
                Fill website inputs using your voice
            </p>

        </div>


        <button

            role="switch"

            aria-label="Universal Voice Typing"

            aria-checked={voiceTypingEnabled}

            onClick={toggleVoiceTyping}

            disabled={
                voiceTypingLoading || pending
            }

            className={`w-11 h-6 rounded-full
                flex items-center p-1 transition
                shrink-0

                ${voiceTypingEnabled

                    ? "bg-green-500"

                    : "bg-gray-300"

                }`}

        >

            <span

                className={`w-4 h-4 bg-white
                    rounded-full transition-transform

                    ${voiceTypingEnabled

                        ? "translate-x-5"

                        : "translate-x-0"

                    }`}

            />

        </button>

    </div>


    <p className="text-[10px] text-gray-500 mt-3">

        Requires access to ordinary websites.
        Passwords and sensitive fields are restricted.
        Forms are never submitted automatically.

    </p>


    {voiceTypingEnabled && (

        <p className="text-[10px] text-green-600 mt-2">

            Select an input or speak its field name.

        </p>

    )}

</div>

    <select

        id="preferred-mic"

        value={preferredMic}

        onChange={handleMicrophoneChange}

        disabled={
            pending ||
            micLoading ||
            isRecording ||
            isProcessing ||
            status.phase === "starting"
        }

        className="w-full border rounded-lg
                   p-2 text-xs mt-2 bg-white
                   cursor-pointer"

    >

        <option value="default">

            System Default

        </option>


        {/* Preserve unavailable saved selection */}
        {preferredMic !== "default" &&
            !microphones.some(
                mic => mic.deviceId === preferredMic
            ) && (

                <option value={preferredMic} disabled>

                    Previously selected microphone unavailable

                </option>

            )
        }


        {microphones.map((mic, index) => (

            <option
                key={mic.deviceId}
                value={mic.deviceId}
            >

                {mic.label || `Microphone ${index + 1}`}

            </option>

        ))}

    </select>


    {micLoading && (

        <p className="text-xs text-blue-600 mt-2">

            Switching microphone...

        </p>

    )}


    <p className="text-[10px] text-gray-500 mt-2">

        Using your laptop microphone may improve
        Bluetooth playback quality.

    </p>


    {microphones.length === 0 && (

        <p className="text-[10px] text-amber-600 mt-2">

            Enable microphone permission and refresh
            the device list.

        </p>

    )}

</div>

        </div>

    );


}

export default App;
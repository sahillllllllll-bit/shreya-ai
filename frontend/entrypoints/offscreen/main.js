import {
    audioToBase64
} from "../../utils/audioUtils.js";


let activeRecording = null;

let isProcessing = false;



// Start microphone recording
async function startRecording(sessionId) {

    if (activeRecording || isProcessing) {
        return;
    }


    // Request microphone access
    const stream =
        await navigator.mediaDevices.getUserMedia({

            audio: {
                echoCancellation: true,
                noiseSuppression: true,
                autoGainControl: true
            }

        });


    try {

        const recorder = new MediaRecorder(stream, {

            mimeType: "audio/webm;codecs=opus",

            audioBitsPerSecond: 32000

        });


        const recording = {

            sessionId,

            recorder,

            stream,

            chunks: [],

            shouldSend: false,

            timer: null,

            startedAt: 0

        };


        activeRecording = recording;



        // Collect recorded audio
        recorder.ondataavailable = (event) => {

            if (event.data.size > 0) {

                recording.chunks.push(event.data);

            }

        };



        // Handle recording errors
        recorder.onerror = () => {

            recording.shouldSend = false;

            clearTimeout(recording.timer);

            stream.getTracks().forEach(track => track.stop());

            if (activeRecording === recording) {
                activeRecording = null;
            }

            console.error("Shreya: Recording failed");

        };



        // Recording completed
        recorder.onstop = async () => {

            clearTimeout(recording.timer);


            // Release microphone immediately
            stream.getTracks().forEach(track => {

                track.stop();

            });


            if (activeRecording === recording) {

                activeRecording = null;

            }


            // Do not send cancelled or extremely short recordings
            if (
                !recording.shouldSend ||
                performance.now() - recording.startedAt < 300
            ) {

                return;

            }


            const audioBlob = new Blob(

                recording.chunks,

                {
                    type: "audio/webm"
                }

            );


            if (!audioBlob.size) {
                return;
            }


            isProcessing = true;


            try {

                // Convert audio to Base64
                const audio =
                    await audioToBase64(audioBlob);


                // Reuse the existing Gemini integration
                const response =
                    await chrome.runtime.sendMessage({

                        action: "VOICE_COMMAND",

                        audio: audio,

                        mimeType: "audio/webm"

                    });


                if (!response?.success) {

                    throw new Error(
                        response?.error || "Command failed"
                    );

                }


                console.log(

                    "Shreya: Command executed",

                    response

                );


            } catch (error) {

                console.error(

                    "Shreya: Command failed",

                    error.message

                );


            } finally {

                isProcessing = false;

            }

        };



        // Begin recording
        recorder.start();

        recording.startedAt = performance.now();


        console.log("Shreya: Listening...");



        // Safety limit: cancel if held for over 15 seconds
        recording.timer = setTimeout(() => {

            stopRecording(sessionId, false);

        }, 15000);


    } catch (error) {

        stream.getTracks().forEach(track => track.stop());

        activeRecording = null;

        throw error;

    }

}



// Stop microphone recording
function stopRecording(sessionId, shouldSend = true) {

    const recording = activeRecording;


    if (
        !recording ||
        recording.sessionId !== sessionId
    ) {

        return;

    }


    recording.shouldSend = shouldSend;


    if (recording.recorder.state === "recording") {

        recording.recorder.stop();

    }

}



// Listen for messages from background.js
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

                case "PTT_START":

                    await startRecording(
                        message.sessionId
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

        }


        handleMessage()

            .then(() => {

                sendResponse({
                    success: true
                });

            })

            .catch(error => {

                sendResponse({
                    success: false,
                    error: error.message
                });

            });


        return true;

    }

);
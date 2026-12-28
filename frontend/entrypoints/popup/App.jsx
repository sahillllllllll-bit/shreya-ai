import { useState } from "react";

import {
    Mic,
    Square,
    LoaderCircle
} from "lucide-react";


import useAudioRecorder
    from "../../hooks/useAudioRecorder.js";


import { audioToBase64 }
    from "../../utils/audioUtils.js";



function App() {


    const [isProcessing, setIsProcessing] =
        useState(false);


    const [status, setStatus] =
        useState("Ready to listen");



    const {

        isRecording,

        error,

        startRecording,

        stopRecording

    } = useAudioRecorder();



    // Send recorded audio to background worker
    async function handleAudio(audioBlob) {


        setIsProcessing(true);

        setStatus("Understanding your command...");


        try {


            // Convert audio to Base64
            const audio =
                await audioToBase64(audioBlob);



            // Send message to background worker
            const response =
                await chrome.runtime.sendMessage({

                    action: "VOICE_COMMAND",

                    audio: audio,

                    mimeType: "audio/webm"

                });



            if (!response?.success) {

                throw new Error(

                    response?.error ||
                    "Command failed"

                );

            }



            console.log(response);


            setStatus(
                "Command executed successfully!"
            );


        } catch (error) {


            setStatus(
                "Error: " + error.message
            );


        } finally {

            setIsProcessing(false);

        }

    }



    // Microphone button handler
    function handleMicrophone() {


        if (isProcessing) {

            return;

        }



        if (isRecording) {

            stopRecording();

        } else {


            setStatus("Starting microphone...");


            startRecording(handleAudio);

        }

    }



    // Request microphone permission
    function enableMicrophone() {


        chrome.tabs.create({

            url: chrome.runtime.getURL(
                "permission.html"
            )

        });

    }



    return (


        <div className="w-[320px] min-h-[400px]
                        bg-white text-black p-6">


            {/* Header */}

            <div className="text-center">

                <h1 className="text-2xl font-bold">

                    Shreya AI

                </h1>


                <p className="text-xs text-gray-500 mt-1">

                    Your Voice. Your Browser.

                </p>

            </div>



            {/* Microphone Section */}

            <div className="flex flex-col
                            items-center mt-10">


                <button

                    onClick={handleMicrophone}

                    disabled={isProcessing}

                    className={`w-20 h-20
                    rounded-full text-white
                    flex items-center justify-center
                    transition cursor-pointer

                    ${isRecording

                        ? "bg-red-500 animate-pulse"

                        : isProcessing

                            ? "bg-gray-500"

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



                <p className="mt-4 font-medium">


                    {isProcessing

                        ? "Processing..."

                        : isRecording

                            ? "Listening..."

                            : "Tap to speak"

                    }


                </p>



                <p className="text-xs
                              text-gray-500 mt-2">

                    {isRecording

                        ? "Tap again to stop"

                        : "Hindi · English · Hinglish"

                    }

                </p>

            </div>



            {/* Status */}

            <div className="bg-gray-100
                            rounded-lg p-3 mt-6">


                <p className="text-xs text-gray-500">

                    Status

                </p>


                <p className="text-sm mt-1">

                    {error ||

                        (isRecording

                            ? "Recording your command..."

                            : status)

                    }

                </p>


            </div>



            {/* Microphone Permission */}

            <button

                onClick={enableMicrophone}

                className="w-full border rounded-lg
                           p-2 text-xs mt-4
                           cursor-pointer"

            >

                Enable Microphone Permission

            </button>



            <p className="text-[10px]
                          text-gray-400 mt-3
                          text-center">

                Voice commands are processed using
                Google Gemini.

            </p>



            {/* Footer */}

            <div className="border-t mt-5 pt-3
                            text-center text-xs
                            text-gray-400">

                Shreya AI | SV-1

            </div>


        </div>

    );

}


export default App;
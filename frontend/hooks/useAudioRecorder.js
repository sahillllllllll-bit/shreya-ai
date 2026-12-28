import {
    useState,
    useRef,
    useEffect
} from "react";


export default function useAudioRecorder() {


    const [isRecording, setIsRecording] =
        useState(false);

    const [error, setError] =
        useState("");


    const recorderRef = useRef(null);

    const streamRef = useRef(null);

    const timerRef = useRef(null);

    const startingRef = useRef(false);

    const mountedRef = useRef(true);



    // Release microphone
    function releaseMicrophone() {

        streamRef.current?.getTracks().forEach(
            track => track.stop()
        );

        streamRef.current = null;

    }



    // Stop recording
    function stopRecording() {

        const recorder = recorderRef.current;


        if (
            recorder &&
            recorder.state === "recording"
        ) {

            recorder.stop();

        }

    }



    // Start recording microphone audio
    async function startRecording(onAudioReady) {


        if (
            recorderRef.current ||
            startingRef.current
        ) {

            return;

        }


        startingRef.current = true;

        setError("");


        try {


            // Request microphone access
            const stream =
                await navigator.mediaDevices.getUserMedia({

                    audio: {

                        echoCancellation: true,

                        noiseSuppression: true,

                        autoGainControl: true

                    }

                });


            if (!mountedRef.current) {

                stream.getTracks().forEach(
                    track => track.stop()
                );

                return;

            }


            streamRef.current = stream;


            const mimeType =
                "audio/webm;codecs=opus";


            // Check format support
            if (
                !MediaRecorder.isTypeSupported(
                    mimeType
                )
            ) {

                throw new Error(
                    "WebM audio recording is not supported"
                );

            }



            // Initialize audio recorder
            const recorder = new MediaRecorder(

                stream,

                {
                    mimeType: mimeType,

                    audioBitsPerSecond: 32000
                }

            );


            recorderRef.current = recorder;


            const audioChunks = [];

            let failed = false;



            // Collect recorded audio
            recorder.ondataavailable = event => {

                if (event.data.size > 0) {

                    audioChunks.push(event.data);

                }

            };



            // Handle recording errors
            recorder.onerror = () => {

                failed = true;

                setError("Audio recording failed");

                clearTimeout(timerRef.current);

                releaseMicrophone();

                setIsRecording(false);

            };



            // Recording completed
            recorder.onstop = () => {


                clearTimeout(timerRef.current);


                // Stop microphone access
                releaseMicrophone();


                recorderRef.current = null;


                if (!mountedRef.current) {

                    return;

                }


                setIsRecording(false);


                if (failed) {

                    return;

                }



                // Combine chunks into an audio Blob
                const audioBlob = new Blob(

                    audioChunks,

                    {
                        type: "audio/webm"
                    }

                );


                if (!audioBlob.size) {

                    setError("No audio recorded");

                    return;

                }



                console.log(

                    "Audio size:",

                    audioBlob.size,

                    "bytes"

                );



                // Return recorded audio
                onAudioReady(audioBlob);

            };



            // Start recording
            recorder.start();


            setIsRecording(true);



            // Automatically stop after 10 seconds
            timerRef.current = setTimeout(

                () => stopRecording(),

                10000

            );


        } catch (error) {


            releaseMicrophone();

            recorderRef.current = null;

            setIsRecording(false);

            setError(error.message);


        } finally {

            startingRef.current = false;

        }

    }



    // Cleanup when extension popup closes
    useEffect(() => {


        mountedRef.current = true;


        return () => {


            mountedRef.current = false;


            clearTimeout(timerRef.current);


            const recorder = recorderRef.current;


            if (recorder) {


                recorder.onstop = null;


                if (recorder.state === "recording") {

                    recorder.stop();

                }

            }


            releaseMicrophone();

        };

    }, []);



    return {

        isRecording,

        error,

        startRecording,

        stopRecording

    };

}
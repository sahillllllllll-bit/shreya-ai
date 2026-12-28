import { useState, useRef, useEffect } from "react";

export default function useSpeechRecognition() {

    const [isListening, setIsListening] = useState(false);

    const [transcript, setTranscript] = useState("");

    const [error, setError] = useState("");

    const recognitionRef = useRef(null);


    function startListening(language = "en-IN") {

        // Check whether browser supports speech recognition
        const SpeechRecognition =
            window.SpeechRecognition ||
            window.webkitSpeechRecognition;

        if (!SpeechRecognition) {

            setError("Speech recognition is not supported");

            return;
        }

        // Prevent multiple recognition sessions
        if (recognitionRef.current) {
            return;
        }

        const recognition = new SpeechRecognition();

        recognitionRef.current = recognition;

        // Set recognition language
        recognition.lang = language;

        // Listen for one command at a time
        recognition.continuous = false;

        // Return only final recognized text
        recognition.interimResults = false;

        recognition.maxAlternatives = 1;

        setTranscript("");
        setError("");


        // Called when microphone starts listening
        recognition.onstart = () => {

            setIsListening(true);

        };


        // Called when speech is successfully recognized
        recognition.onresult = (event) => {

            const text =
                event.results[0][0].transcript;

            setTranscript(text);

            console.log("Recognized command:", text);

        };


        // Handle recognition errors
        recognition.onerror = (event) => {

            setError(event.error);

            setIsListening(false);

        };


        // Called when recognition finishes
        recognition.onend = () => {

            setIsListening(false);

            recognitionRef.current = null;

        };


        // Start listening
        try {

            recognition.start();

        } catch (error) {

            setError(error.message);

            recognitionRef.current = null;

            setIsListening(false);

        }

    }


    function stopListening() {

        if (recognitionRef.current) {

            recognitionRef.current.stop();

        }

    }


    // Stop recognition when the popup is closed
    useEffect(() => {

        return () => {

            recognitionRef.current?.abort();

        };

    }, []);


    return {
        isListening,
        transcript,
        error,
        startListening,
        stopListening
    };

}
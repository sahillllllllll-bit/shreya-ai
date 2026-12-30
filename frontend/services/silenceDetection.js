export async function startSilenceDetection(

    stream,

    onSilence,

    onNoSpeech

) {

    const audioContext = new AudioContext();

    let resumeTimer;

    try {

        // Ensure audio analysis is active
        if (audioContext.state !== "running") {

            await Promise.race([

                audioContext.resume(),

                new Promise((_, reject) => {

                    resumeTimer = setTimeout(() => {

                        reject(new Error(
                            "AudioContext could not start"
                        ));

                    }, 1500);

                })

            ]);

        }

    } catch (error) {

        await audioContext.close();

        throw error;

    } finally {

        clearTimeout(resumeTimer);

    }


    const source =
        audioContext.createMediaStreamSource(stream);

    const analyser =
        audioContext.createAnalyser();

    analyser.fftSize = 2048;

    source.connect(analyser);


    const audioData =
        new Float32Array(analyser.fftSize);


    const SILENCE_THRESHOLD = 0.018;

    const SILENCE_DURATION = 1000;

    const INITIAL_TIMEOUT = 5000;


    let lastSpeechTime = performance.now();

    const startedAt = performance.now();

    let speechDetected = false;

    let stopped = false;


    // Analyze microphone audio every 100ms
    const interval = setInterval(() => {

        analyser.getFloatTimeDomainData(audioData);

        let sum = 0;


        for (const sample of audioData) {

            sum += sample * sample;

        }


        // Calculate average audio intensity
        const rms = Math.sqrt(
            sum / audioData.length
        );


        const now = performance.now();


        if (rms > SILENCE_THRESHOLD) {

            speechDetected = true;

            lastSpeechTime = now;

        }


        // User has finished speaking
        if (
            speechDetected &&
            now - lastSpeechTime >= SILENCE_DURATION
        ) {

            stop();

            onSilence();

        }


        // User activated Shreya but didn't speak
        else if (
            !speechDetected &&
            now - startedAt >= INITIAL_TIMEOUT
        ) {

            stop();

            onNoSpeech();

        }

    }, 100);


    function stop() {

        if (stopped) {
            return;
        }

        stopped = true;

        clearInterval(interval);

        source.disconnect();

        analyser.disconnect();

        audioContext.close().catch(console.error);

    }


    return stop;

}
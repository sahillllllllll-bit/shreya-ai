const button = document.getElementById("allow-mic");

const status = document.getElementById("status");

button.addEventListener("click", async () => {

    try {

        // Request access to the user's microphone
        const stream =
            await navigator.mediaDevices.getUserMedia({
                audio: true
            });

        // Stop recording immediately after getting permission
        stream.getTracks().forEach(track => {
            track.stop();
        });

        status.textContent =
            "Microphone permission granted successfully!";

        button.disabled = true;

    } catch (error) {

        status.textContent =
            "Microphone permission denied: " + error.message;

        console.error(error);

    }

});
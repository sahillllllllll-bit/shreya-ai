// Get all available microphones
export async function getMicrophones() {

    const devices =
        await navigator.mediaDevices.enumerateDevices();

    return devices.filter(device =>

        device.kind === "audioinput" &&
        device.deviceId &&
        device.deviceId !== "default" &&
        device.deviceId !== "communications"

    );

}


// Get saved microphone through background.js
export async function getPreferredMicrophone() {

    const response = await chrome.runtime.sendMessage({
        action: "GET_PREFERRED_MICROPHONE"
    });

    if (!response?.success) {
        throw new Error("Unable to load microphone");
    }

    // Respect user's manually selected microphone
    if (response.result) {
        return response.result;
    }

    const microphones = await getMicrophones();

    // Identify the laptop's built-in microphone
    const internalMic = microphones.find(mic => {

        const label = mic.label.toLowerCase();

        return (
            /realtek|microphone array|built-in|internal|intel.*smart sound/.test(label)
            &&
            !/bluetooth|headset|headphone|tws|usb/.test(label)
        );

    });

    return internalMic?.deviceId || "default";
}


// Save microphone through background.js
export async function savePreferredMicrophone(deviceId) {

    const response = await chrome.runtime.sendMessage({

        action: "SAVE_PREFERRED_MICROPHONE",

        deviceId

    });

    if (!response?.success) {

        throw new Error(
            response?.error || "Unable to save microphone"
        );

    }

}


// Open selected microphone
export async function openPreferredMicrophone() {

    const deviceId = await getPreferredMicrophone();

    const audio = {

        echoCancellation: true,

        noiseSuppression: true,

        autoGainControl: true

    };


    if (deviceId !== "default") {

        audio.deviceId = {
            exact: deviceId
        };

    }


    try {

        return await navigator.mediaDevices.getUserMedia({
            audio
        });

    } catch (error) {

        if (
            error.name === "NotFoundError" ||
            error.name === "OverconstrainedError"
        ) {

            throw new Error(
                "Selected microphone unavailable. Please choose another microphone."
            );

        }

        throw error;

    }

}
const API_URL = "http://127.0.0.1:5000/api/command";


export async function sendVoiceCommand(audio, mimeType) {

    const response = await fetch(API_URL, {

        method: "POST",

        headers: {
            "Content-Type": "application/json"
        },

        body: JSON.stringify({
            audio,
            mimeType
        }),

        signal: AbortSignal.timeout(25000)

    });


    const data = await response.json();


    if (!response.ok || !data.success) {

        throw new Error(
            data.message || "Unable to process command"
        );

    }


    return data.functionCall;

}
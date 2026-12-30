let creatingDocument = null;

let messageQueue = Promise.resolve();


async function hasOffscreenDocument() {

    const contexts = await chrome.runtime.getContexts({

        contextTypes: ["OFFSCREEN_DOCUMENT"],

        documentUrls: [
            chrome.runtime.getURL("offscreen.html")
        ]

    });

    return contexts.length > 0;

}


async function ensureOffscreenDocument() {

    if (await hasOffscreenDocument()) {
        return;
    }


    if (!creatingDocument) {

        creatingDocument =
            chrome.offscreen.createDocument({

                url: "offscreen.html",

                reasons: ["USER_MEDIA"],

                justification:
                    "User-enabled voice commands and local wake-word detection"

            }).finally(() => {

                creatingDocument = null;

            });

    }

    await creatingDocument;

}


export function relayPTT(message) {

    const task = messageQueue.then(async () => {

       if (
            message.action === "PTT_START" ||
            message.action === "WAKE_ENABLE" ||
            message.action === "MICROPHONE_CHANGE"
        ) {

            await ensureOffscreenDocument();

        } else if (!(await hasOffscreenDocument())) {

            return {

                success: true,

                enabled: false,

                phase: "idle",

                message: "Ready"

            };

        }


        const response =
            await chrome.runtime.sendMessage({

                target: "offscreen",

                action: message.action,

                sessionId: message.sessionId,

                source: message.source,

                expiresAt: message.expiresAt,

                // NEW
                deviceId: message.deviceId

            });


        if (!response?.success) {

            throw new Error(
                response?.error || "Audio action failed"
            );

        }


        return response;

    });


    messageQueue = task.catch(() => {});


    return task;

}
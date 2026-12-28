let creatingDocument = null;

let messageQueue = Promise.resolve();



// Check whether the offscreen document already exists
async function hasOffscreenDocument() {

    const contexts = await chrome.runtime.getContexts({

        contextTypes: ["OFFSCREEN_DOCUMENT"],

        documentUrls: [
            chrome.runtime.getURL("offscreen.html")
        ]

    });

    return contexts.length > 0;

}



// Create a hidden audio recording document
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
                    "Record audio while the user holds the push-to-talk key"

            }).finally(() => {

                creatingDocument = null;

            });

    }


    await creatingDocument;

}



// Forward keyboard actions to the offscreen document
export function relayPTT(message) {

    const task = messageQueue.then(async () => {


        if (message.action === "PTT_START") {

            await ensureOffscreenDocument();

        } else if (!(await hasOffscreenDocument())) {

            return;

        }


        const response =
            await chrome.runtime.sendMessage({

                target: "offscreen",

                action: message.action,

                sessionId: message.sessionId

            });


        if (!response?.success) {

            throw new Error(
                response?.error || "Audio action failed"
            );

        }


        return response;

    });


    // Keep the queue usable even if an operation fails
    messageQueue = task.catch(() => {});


    return task;

}
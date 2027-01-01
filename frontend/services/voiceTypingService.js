export const VOICE_TYPING_KEY =
    "universalVoiceTypingEnabled";


export const VOICE_TYPING_ORIGINS = [

    "https://*/*",

    "http://*/*"

];


// Check user permission and preference
export async function isVoiceTypingEnabled() {

    const data = await chrome.storage.local.get(
        VOICE_TYPING_KEY
    );


    if (data[VOICE_TYPING_KEY] !== true) {

        return false;

    }


    return await chrome.permissions.contains({

        origins: VOICE_TYPING_ORIGINS

    });

}


// Get the currently active browser tab
async function getActiveTab() {

    const [tab] = await chrome.tabs.query({

        active: true,

        lastFocusedWindow: true

    });


    if (tab?.id == null) {

        throw new Error(
            "No active browser tab found"
        );

    }


    return tab;

}


// Capture target page before Gemini processing
export async function captureVoiceTarget() {

    try {

        if (!await isVoiceTypingEnabled()) {

            return null;

        }


        const tab = await getActiveTab();


        // Only ordinary web pages are supported
        if (

            !tab.url ||

            !/^https?:\/\//i.test(tab.url)

        ) {

            return null;

        }


        let response;


        // Check if our script already exists
        try {

            response = await chrome.tabs.sendMessage(

                tab.id,

                {

                    action: "VOICE_TYPING_CAPTURE"

                },

                {

                    frameId: 0

                }

            );

        } catch {

            // Script has not been injected yet

        }


        // Inject only when necessary
        if (!response?.success) {

            await chrome.scripting.executeScript({

                target: {

                    tabId: tab.id,

                    frameIds: [0]

                },

                files: [

                    "voiceTyping.js"

                ]

            });


            response = await chrome.tabs.sendMessage(

                tab.id,

                {

                    action: "VOICE_TYPING_CAPTURE"

                },

                {

                    frameId: 0

                }

            );

        }


        if (

            !response?.success ||

            response.result?.url !== tab.url

        ) {

            return null;

        }


        return {

            tabId: tab.id,

            snapshot: response.result

        };

    } catch {

        // Failure must not break ordinary voice commands
        return null;

    }

}


// Main universal voice typing service
export async function typeOnWebsite(
    args,
    voiceTarget
) {

    if (!await isVoiceTypingEnabled()) {

        throw new Error(
            "Enable Universal Voice Typing from the extension popup"
        );

    }


    if (!voiceTarget?.snapshot) {

        throw new Error(
            "Could not access the original webpage. Select a supported page and try again."
        );

    }


    const {

        targetMode,

        target,

        text,

        operation

    } = args;


    // Validate Gemini-generated arguments
    if (

        !["focused", "named"].includes(targetMode) ||

        typeof target !== "string" ||

        target.length > 200 ||

        typeof text !== "string" ||

        text.length > 12000 ||

        !["fill", "append", "replace", "clear"]
            .includes(operation)

    ) {

        throw new Error(
            "Invalid voice typing arguments"
        );

    }


    if (

        targetMode === "named" &&

        !target.trim()

    ) {

        throw new Error(
            "Input field name is required"
        );

    }


    if (

        operation !== "clear" &&

        !text.trim()

    ) {

        throw new Error(
            "No text provided"
        );

    }


    // Ensure user is still on the original tab
    const currentTab = await getActiveTab();


    if (

        currentTab.id !== voiceTarget.tabId ||

        currentTab.url !== voiceTarget.snapshot.url

    ) {

        throw new Error(
            "You switched tabs during voice processing"
        );

    }


    // Execute typing inside the original webpage
    const response = await chrome.tabs.sendMessage(

        currentTab.id,

        {

            action: "VOICE_TYPING_EXECUTE",

            targetMode,

            target,

            text,

            operation,

            snapshot: voiceTarget.snapshot

        },

        {

            frameId: 0

        }

    );


    if (!response?.success) {

        throw new Error(

            response?.error ||

            "Universal voice typing failed"

        );

    }


    return response.result;

}

export async function interactOnWebsite(
    args,
    voiceTarget
) {

    // Check user permission
    if (!await isVoiceTypingEnabled()) {

        throw new Error(

            "Enable Universal Voice Typing " +

            "from the extension popup"

        );

    }


    // Validate original webpage context
    if (!voiceTarget?.snapshot) {

        throw new Error(
            "Could not access the original webpage"
        );

    }


    const {

        action,

        target,

        value

    } = args;


    // Validate function arguments
    const allowedActions = [

        "click",

        "scroll",

        "media",

        "select",

        "check",

        "uncheck"

    ];


    if (

        !allowedActions.includes(action) ||

        typeof target !== "string" ||

        !target.trim() ||

        target.length > 200 ||

        typeof value !== "string" ||

        value.length > 500

    ) {

        throw new Error(
            "Invalid website interaction"
        );

    }


    // Ensure the original browser tab is still active
    const currentTab = await getActiveTab();


    if (

        currentTab.id !== voiceTarget.tabId ||

        currentTab.url !== voiceTarget.snapshot.url

    ) {

        throw new Error(
            "You switched tabs during voice processing"
        );

    }


    let response;


    try {

        response = await chrome.tabs.sendMessage(

            currentTab.id,

            {

                action: "VOICE_INTERACTION_EXECUTE",

                interaction: {

                    action,

                    target,

                    value

                },

                snapshot:
                    voiceTarget.snapshot

            },

            {

                frameId: 0

            }

        );

    } catch {

        throw new Error(

            "The webpage changed or became unavailable. " +

            "Check the action before retrying."

        );

    }


    if (!response?.success) {

        throw new Error(

            response?.error ||

            "Website interaction failed"

        );

    }


    return response.result;

}
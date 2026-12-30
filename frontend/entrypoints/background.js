import {

    openWebsite,
    searchGoogle,
    searchYouTube,
    openNewTab,
    switchPreviousTab,
    switchNextTab,
    closeCurrentTab,
    refreshPage,
    goBack,
    goForward

} from "../services/browserService.js";

import {

    enableWakeSession,

    disableWakeSession,

    restoreWakeSession,

    handleSessionExpiry

} from "../services/sessionService.js";

import {
    relayPTT
} from "../services/offscreenService.js";


import {
    sendVoiceCommand
} from "../services/geminiService.js";


import {
    updateStatus
} from "../services/statusService.js";


// Supported websites
const websites = {

    youtube: "https://www.youtube.com",

    google: "https://www.google.com",

    chatgpt: "https://chatgpt.com",

    gemini: "https://gemini.google.com",

    claude: "https://claude.ai",

    perplexity: "https://www.perplexity.ai",

    github: "https://github.com",

    leetcode: "https://leetcode.com"

};



// Validate Gemini-generated search queries
function validateQuery(query) {

    if (
        typeof query !== "string" ||
        !query.trim() ||
        query.length > 500
    ) {

        throw new Error("Invalid search query");

    }

    return query.trim();

}



// Execute Gemini-generated function
async function executeAIFunction(functionCall) {

    const { name, args = {} } = functionCall;


    switch (name) {

        case "openWebsite":

            if (!Object.hasOwn(websites, args.website)) {

                throw new Error("Unsupported website");

            }

            return await openWebsite(
                websites[args.website]
            );


        case "searchGoogle":

            return await searchGoogle(
                validateQuery(args.query)
            );


        case "searchYouTube":

            return await searchYouTube(
                validateQuery(args.query)
            );


        case "openNewTab":

            return await openNewTab();


        case "switchPreviousTab":

            return await switchPreviousTab();


        case "switchNextTab":

            return await switchNextTab();


        case "closeCurrentTab":

            return await closeCurrentTab();


        case "refreshPage":

            return await refreshPage();


        case "goBack":

            return await goBack();


        case "goForward":

            return await goForward();


        default:

            throw new Error(
                "Unsupported AI function"
            );

    }

}



export default defineBackground(() => {

    console.log("Shreya AI background started");

    // Restore saved session when Chrome starts
chrome.runtime.onStartup.addListener(() => {

    console.log("Shreya: Chrome started");

    restoreWakeSession().catch(console.error);

});


// Restore after extension installation/update/reload
chrome.runtime.onInstalled.addListener(() => {

    restoreWakeSession().catch(console.error);

});


// Automatically disable expired sessions
chrome.alarms.onAlarm.addListener((alarm) => {

    handleSessionExpiry(alarm)?.catch(console.error);

});

    chrome.runtime.onConnect.addListener(port => {

    if (
        port.name !== "shreya-popup-recording" ||
        port.sender?.url !== chrome.runtime.getURL("popup.html")
    ) {
        return;
    }


    let sessionId = null;


    port.onMessage.addListener(message => {

        sessionId = message.sessionId;

    });


    port.onDisconnect.addListener(() => {

        // Cancel manual recording if the popup closes
        if (sessionId) {

            relayPTT({

                action: "PTT_CANCEL",

                sessionId

            }).catch(console.error);

        }

    });

});


    chrome.runtime.onMessage.addListener(

        
        (message, sender, sendResponse) => {
            if (message.target === "offscreen") {
                return false;
            }


            if (sender.id !== chrome.runtime.id) {
                return false;
            }


            async function executeCommand() {


                switch (message.action) {
                   
                   case "PTT_START":

                    case "PTT_STOP":

                    case "PTT_CANCEL":

                    case "WAKE_STATUS":

                        return await relayPTT(message);


                    case "WAKE_ENABLE":

                        // Only allow persistent activation from our popup
                        if (
                            sender.url !==
                            chrome.runtime.getURL("popup.html")
                        ) {
                            throw new Error("Invalid activation request");
                        }

                        return await enableWakeSession();
                    case "GET_PREFERRED_MICROPHONE": {

                        const data = await chrome.storage.local.get(
                            "shreyaPreferredMicrophone"
                        );

                        return data.shreyaPreferredMicrophone || "null";

                    }


                    case "SAVE_PREFERRED_MICROPHONE": {

                        if (
                            sender.url !== chrome.runtime.getURL("offscreen.html")
                        ) {
                            throw new Error("Invalid microphone request");
                        }

                        if (
                            typeof message.deviceId !== "string" ||
                            !message.deviceId.trim()
                        ) {
                            throw new Error("Invalid microphone");
                        }

                        await chrome.storage.local.set({

                            shreyaPreferredMicrophone: message.deviceId

                        });

                        return true;

                    }

                    case "WAKE_DISABLE":

                        if (
                            sender.url !==
                            chrome.runtime.getURL("popup.html")
                        ) {
                            throw new Error("Invalid deactivation request");
                        }

                        return await disableWakeSession();

                    case "WAKE_STATUS":

                        return await relayPTT(message);


                    case "SHREYA_STATUS":

                        // Only accept recording status from our offscreen page
                        if (
                            sender.url !==
                            chrome.runtime.getURL("offscreen.html")
                        ) {
                            throw new Error("Invalid status sender");
                        }

                        await updateStatus(message);

                        return true;
                    case "MICROPHONE_CHANGE":

                            // Allow microphone changes only from our popup
                            if (
                                sender.url !==
                                chrome.runtime.getURL("popup.html")
                            ) {

                                throw new Error("Invalid microphone request");

                            }

                            if (
                                typeof message.deviceId !== "string" ||
                                !message.deviceId.trim()
                            ) {

                                throw new Error("Invalid microphone");

                            }

                            return await relayPTT(message);
                    // New AI voice command
                    case "VOICE_COMMAND": {


                        console.time("Voice processing");


                        // Send audio to backend
                        const functionCall =
                            await sendVoiceCommand(

                                message.audio,

                                message.mimeType

                            );


                        console.log(
                            "AI function:",
                            functionCall.name
                        );


                        // Execute selected function
                        const result =
                            await executeAIFunction(
                                functionCall
                            );


                        console.timeEnd(
                            "Voice processing"
                        );


                        return {

                            function: functionCall.name,

                            result: result

                        };

                    }



                    // Existing manual testing actions

                    case "OPEN_WEBSITE":

                        if (
                            typeof message.url !== "string" ||
                            !message.url.startsWith("https://")
                        ) {

                            throw new Error("Invalid URL");

                        }

                        return await openWebsite(
                            message.url
                        );


                    case "SEARCH_GOOGLE":

                        return await searchGoogle(
                            validateQuery(message.query)
                        );


                    case "SEARCH_YOUTUBE":

                        return await searchYouTube(
                            validateQuery(message.query)
                        );


                    case "OPEN_NEW_TAB":

                        return await openNewTab();


                    case "PREVIOUS_TAB":

                        return await switchPreviousTab();


                    case "NEXT_TAB":

                        return await switchNextTab();


                    case "CLOSE_TAB":

                        return await closeCurrentTab();


                    case "REFRESH_PAGE":

                        return await refreshPage();


                    case "GO_BACK":

                        return await goBack();


                    case "GO_FORWARD":

                        return await goForward();


                    default:

                        throw new Error("Unknown action");

                }

            }



            executeCommand()

                .then(result => {

                    sendResponse({

                        success: true,

                        result: result

                    });

                })

                .catch(error => {

                    console.error(error.message);


                    sendResponse({

                        success: false,

                        error: error.message

                    });

                });


            return true;

        }

    );

});
import {

    AI_PROVIDERS,
    getAIProvider,
    isConversationURL

} from "../config/aiProviders.js";


// Small delay
function delay(ms) {

    return new Promise(resolve => {

        setTimeout(resolve, ms);

    });

}


// Find or create the correct AI tab
async function getAITab(provider, conversation) {

    const config = AI_PROVIDERS[provider];


    const [activeTab] = await chrome.tabs.query({

        active: true,

        lastFocusedWindow: true

    });


    // Continue an existing conversation
    if (conversation === "current") {

        // Prefer the currently active conversation
        if (

            activeTab?.url &&

            isConversationURL(
                activeTab.url,
                provider
            )

        ) {

            return {

                tab: activeTab,

                created: false

            };

        }


        // Search for existing conversations
        const tabs = await chrome.tabs.query({

            url: config.match

        });


        const conversations = tabs.filter(tab =>

            tab.url &&

            isConversationURL(
                tab.url,
                provider
            )

        );


        if (conversations.length === 0) {

            throw new Error(
                `No existing ${config.name} conversation found`
            );

        }


        // Avoid sending to the wrong conversation
        if (conversations.length > 1) {

            throw new Error(
                `Multiple ${config.name} conversations found. Open the required chat first.`
            );

        }


        return {

            tab: conversations[0],

            created: false

        };

    }


    // Reuse the active AI website in automatic mode
    if (

        conversation === "auto" &&

        activeTab?.url &&

        getAIProvider(activeTab.url) === provider

    ) {

        return {

            tab: activeTab,

            created: false

        };

    }


    // Create a new tab for a fresh conversation
    const tab = await chrome.tabs.create({

        url: config.url,

        active: true

    });


    return {

        tab,

        created: true

    };

}


// Wait until the content script is ready
async function waitForContentScript(
    tabId,
    provider,
    timeout = 12000
) {

    const start = Date.now();


    while (Date.now() - start < timeout) {

        try {

            const response =
                await chrome.tabs.sendMessage(

                    tabId,

                    {
                        action: "AI_PROMPT_PING"
                    },

                    {
                        frameId: 0
                    }

                );


            if (

                response?.success &&

                response.provider === provider

            ) {

                return response;

            }

        } catch {

            // Content script may still be loading

        }


        await delay(300);

    }


    throw new Error(
        "AI website is not ready. Check login status or refresh the page."
    );

}


// Main AI prompt automation function
export async function sendAIPrompt({

    provider,

    prompt,

    submit,

    conversation

}) {

    // Validate AI provider
    if (
        !Object.hasOwn(AI_PROVIDERS, provider)
    ) {

        throw new Error(
            "Unsupported AI website"
        );

    }


    // Validate prompt
    if (

        typeof prompt !== "string" ||

        !prompt.trim() ||

        prompt.length > 12000

    ) {

        throw new Error("Invalid AI prompt");

    }


    // Validate submission intent
    if (typeof submit !== "boolean") {

        throw new Error(
            "Invalid submission mode"
        );

    }


    // Validate conversation mode
    if (

        !["auto", "new", "current"].includes(
            conversation
        )

    ) {

        throw new Error(
            "Invalid conversation mode"
        );

    }


    const { tab, created } = await getAITab(

        provider,

        conversation

    );


    if (tab.id == null) {

        throw new Error(
            "Could not identify the AI tab"
        );

    }


    // Bring the selected tab into focus
    await chrome.tabs.update(tab.id, {

        active: true

    });


    await chrome.windows.update(tab.windowId, {

        focused: true

    });


    // Wait until website content script is ready
    const ready = await waitForContentScript(

        tab.id,

        provider

    );


    // Ensure an existing conversation has not changed
    if (
        !created &&
        tab.url !== ready.url
    ) {

        throw new Error(
            "The selected conversation has changed"
        );

    }


    const [currentTab] = await chrome.tabs.query({

        active: true,

        lastFocusedWindow: true

    });


    if (

        currentTab?.id !== tab.id ||

        currentTab.url !== ready.url

    ) {

        throw new Error(
            "The user switched tabs before execution"
        );

    }


    // Send prompt to the website
    let response;

    try {

        response =
            await chrome.tabs.sendMessage(

                tab.id,

                {

                    action: "AI_PROMPT_EXECUTE",

                    provider,

                    prompt,

                    submit,

                    expectedURL: ready.url

                },

                {
                    frameId: 0
                }

            );

    } catch {

        throw new Error(
            "Website connection lost. Check the chat before retrying."
        );

    }


    if (!response?.success) {

        throw new Error(

            response?.error ||

            "AI prompt automation failed"

        );

    }


    return response.result;

}
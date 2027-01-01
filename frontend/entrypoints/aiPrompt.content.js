import {

    AI_PROVIDERS,
    getAIProvider

} from "../config/aiProviders.js";


import {

    delay,
    findElement,
    hasVisibleElement,
    waitFor,
    readInput,
    normalizeText,
    writeText

} from "../services/domInputService.js";


export default defineContentScript({

    matches: [

        "https://chatgpt.com/*",

        "https://gemini.google.com/*",

        "https://claude.ai/*"

    ],

    runAt: "document_idle",


    main() {

        let busy = false;


        // Execute the prompt automation
        async function executePrompt(message) {

            const {
                provider,
                prompt,
                submit,
                expectedURL
            } = message;


            // Verify the target page
            if (
                getAIProvider(location.href) !== provider ||
                location.href !== expectedURL
            ) {

                throw new Error(
                    "The target conversation has changed"
                );

            }


            if (
                typeof prompt !== "string" ||
                !prompt.trim() ||
                typeof submit !== "boolean"
            ) {

                throw new Error(
                    "Invalid AI prompt request"
                );

            }


            if (document.visibilityState !== "visible") {

                throw new Error(
                    "Please keep the AI website visible"
                );

            }


            const config = AI_PROVIDERS[provider];


            // Wait for the prompt editor
            const editor = await waitFor(

                () => findElement(config.inputSelectors),

                10000

            );


            // Avoid sending into an ongoing AI response
            if (hasVisibleElement(config.busySelectors)) {

                throw new Error(
                    "The AI is currently generating a response"
                );

            }


            // Protect existing drafts
            if (readInput(editor)) {

                throw new Error(
                    "An existing prompt is already present"
                );

            }


            // Check that the page has not changed
            if (location.href !== expectedURL) {

                throw new Error(
                    "The conversation changed before typing"
                );

            }


            // Reuse our general DOM typing function
            await writeText(editor, prompt);


            // If user only wants typing, stop here
            if (!submit) {

                return {

                    submitted: false,

                    message:
                        `Prompt prepared in ${config.name}`

                };

            }


            // Wait for the send button to become enabled
            let sendButton;

            try {

                sendButton = await waitFor(() => {

                    if (
                        hasVisibleElement(config.busySelectors)
                    ) {

                        return null;

                    }

                    const button =
                        findElement(config.sendSelectors);


                    if (

                        !button ||

                        button.disabled ||

                        button.getAttribute(
                            "aria-disabled"
                        ) === "true"

                    ) {

                        return null;

                    }

                    return button;

                }, 5000);

            } catch {

                throw new Error(
                    "Prompt typed, but Send is unavailable. Please check the website."
                );

            }


            // Final checks before clicking Send
            if (

                location.href !== expectedURL ||

                document.visibilityState !== "visible" ||

                !editor.isConnected ||

                !sendButton.isConnected ||

                sendButton.disabled ||

                sendButton.getAttribute("aria-disabled") === "true" ||

                readInput(editor) !== normalizeText(prompt)

            ) {

                throw new Error(
                    "The page or prompt changed. Submission cancelled."
                );

            }


            // Submit exactly once
            sendButton.click();


            await delay(500);


            // Check for the editor being cleared after submission
            const updatedEditor =
                findElement(config.inputSelectors);


            if (
                updatedEditor &&
                !readInput(updatedEditor)
            ) {

                return {

                    submitted: true,

                    message:
                        `Prompt sent to ${config.name}`

                };

            }


            // Do not retry automatically, to avoid duplicate prompts
            throw new Error(
                "Send was clicked, but submission could not be confirmed. Check the chat before retrying."
            );

        }


        // Receive messages from background.js
        chrome.runtime.onMessage.addListener(

            (message, sender, sendResponse) => {

                if (sender.id !== chrome.runtime.id) {

                    return false;

                }


                // Check whether content script is ready
                if (message.action === "AI_PROMPT_PING") {

                    sendResponse({

                        success: true,

                        provider: getAIProvider(location.href),

                        url: location.href

                    });

                    return false;

                }


                if (
                    message.action !== "AI_PROMPT_EXECUTE"
                ) {

                    return false;

                }


                // Prevent simultaneous prompt execution
                if (busy) {

                    sendResponse({

                        success: false,

                        error:
                            "AI prompt automation is already running"

                    });

                    return false;

                }


                busy = true;


                executePrompt(message)

                    .then(result => {

                        sendResponse({

                            success: true,

                            result

                        });

                    })

                    .catch(error => {

                        sendResponse({

                            success: false,

                            error: error.message

                        });

                    })

                    .finally(() => {

                        busy = false;

                    });


                // Keep response channel open
                return true;

            }

        );

    }

});
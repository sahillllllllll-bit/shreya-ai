import {

    AI_PROVIDERS,
    getAIProvider

} from "../config/aiProviders.js";


import {

    readInput,
    normalizeText,
    writeText

} from "../services/domInputService.js";


import {

    isVisible,
    isEditable,
    findPromptEditor,
    findAssociatedSendButton,
    isAIBusy,
    hasAttachmentDraft,
    waitForDOM

} from "../services/domDetectorService.js";


export default defineContentScript({

    matches: [

        "https://chatgpt.com/*",

        "https://gemini.google.com/*",

        "https://claude.ai/*"

    ],

    runAt: "document_idle",


    main() {

        let busy = false;


        // Validate that the user is still on the intended page
        function assertTarget(provider, expectedURL) {

            if (
                getAIProvider(location.href) !== provider ||
                location.href !== expectedURL
            ) {

                throw new Error(
                    "The target conversation has changed"
                );

            }

            if (document.visibilityState !== "visible") {

                throw new Error(
                    "Please keep the AI website visible"
                );

            }

        }


        // Main prompt automation function
        async function executePrompt(message) {

            const {

                provider,

                prompt,

                submit,

                expectedURL

            } = message;


            // Validate provider
            if (!Object.hasOwn(AI_PROVIDERS, provider)) {

                throw new Error(
                    "Unsupported AI provider"
                );

            }


            // Validate prompt
            if (

                typeof prompt !== "string" ||

                !prompt.trim() ||

                prompt.length > 12000 ||

                typeof submit !== "boolean"

            ) {

                throw new Error(
                    "Invalid AI prompt request"
                );

            }


            const config = AI_PROVIDERS[provider];


            assertTarget(
                provider,
                expectedURL
            );


            // Prevent interference with ongoing AI responses
            if (isAIBusy(config)) {

                throw new Error(
                    "The AI is currently generating a response"
                );

            }


            // Dynamically detect the correct prompt editor
            const editor = await waitForDOM(

                () => {

                    assertTarget(
                        provider,
                        expectedURL
                    );

                    return findPromptEditor(config);

                },

                15000,

                "Could not identify a unique prompt editor"

            );


            console.log(
                "AI Automation: Prompt editor detected"
            );


            // Check the editor again before typing
            assertTarget(
                provider,
                expectedURL
            );


            if (
                !isEditable(editor) ||
                isAIBusy(config)
            ) {

                throw new Error(
                    "The editor is no longer ready"
                );

            }


            // Protect existing user drafts
            if (readInput(editor)) {

                throw new Error(
                    "An existing draft was found. Clear it first."
                );

            }


            // Protect recognizable attachment drafts
            if (hasAttachmentDraft(editor)) {

                throw new Error(
                    "An existing attachment draft was found"
                );

            }


            // Type the prompt using the existing typing engine
            await writeText(
                editor,
                prompt
            );


            // Verify that we are still on the same page
            assertTarget(
                provider,
                expectedURL
            );


            // Verify inserted text
            if (

                !editor.isConnected ||

                readInput(editor) !== normalizeText(prompt)

            ) {

                throw new Error(
                    "Prompt insertion could not be verified"
                );

            }


            console.log(
                "AI Automation: Prompt inserted successfully"
            );


            // Stop here if the user requested typing only
            if (!submit) {

                return {

                    submitted: false,

                    message:
                        `Prompt prepared in ${config.name}`

                };

            }


            // Dynamically find the associated Send button
            const sendButton = await waitForDOM(

                () => {

                    assertTarget(
                        provider,
                        expectedURL
                    );

                    if (!editor.isConnected) {

                        throw new Error(
                            "The prompt editor has changed"
                        );

                    }

                    if (isAIBusy(config)) {

                        throw new Error(
                            "The AI is already generating"
                        );

                    }

                    return findAssociatedSendButton(
                        editor,
                        config
                    );

                },

                5000,

                "Prompt typed, but a unique Send button could not be identified"

            );


            // Final validation before clicking
            assertTarget(
                provider,
                expectedURL
            );


            if (

                !isEditable(editor) ||

                !isVisible(sendButton) ||

                isAIBusy(config) ||

                hasAttachmentDraft(editor) ||

                readInput(editor) !== normalizeText(prompt) ||

                findAssociatedSendButton(
                    editor,
                    config
                ) !== sendButton

            ) {

                throw new Error(
                    "The page or prompt changed. Submission cancelled."
                );

            }


            // Click exactly once
            sendButton.click();


            console.log(
                "AI Automation: Send button clicked"
            );


            // Check whether the editor cleared after submission
            try {

                await waitForDOM(

                    () => (

                        getAIProvider(location.href) === provider &&

                        editor.isConnected &&

                        isVisible(editor) &&

                        !readInput(editor)

                    ),

                    3000

                );


                return {

                    submitted: true,

                    verifiedBy: "editor-cleared",

                    message:
                        `Prompt sent to ${config.name}`

                };

            } catch {

                // Never retry automatically
                return {

                    submitted: null,

                    message:
                        "Send clicked. Check the conversation before retrying."

                };

            }

        }


        // Receive commands from background service worker
        chrome.runtime.onMessage.addListener(

            (message, sender, sendResponse) => {

                if (
                    sender.id !== chrome.runtime.id ||
                    sender.tab
                ) {

                    return false;

                }


                // Check whether content script is ready
                if (message.action === "AI_PROMPT_PING") {

                    sendResponse({

                        success: true,

                        provider:
                            getAIProvider(location.href),

                        url: location.href

                    });

                    return false;

                }


                // Ignore unrelated messages
                if (
                    message.action !== "AI_PROMPT_EXECUTE"
                ) {

                    return false;

                }


                // Prevent simultaneous commands
                if (busy) {

                    sendResponse({

                        success: false,

                        error:
                            "AI automation is already running"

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

                        console.error(
                            "AI Automation:",
                            error.message
                        );

                        sendResponse({

                            success: false,

                            error: error.message

                        });

                    })

                    .finally(() => {

                        busy = false;

                    });


                // Keep the response channel open
                return true;

            }

        );

    }

});
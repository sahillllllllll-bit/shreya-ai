import {

    isSafeField,

    resolveVoiceField,

    findNamedField,

    applyVoiceEdit

} from "../services/voiceFieldService.js";


export default defineUnlistedScript(() => {

    // Prevent duplicate script initialization
    if (globalThis.__ultronVoiceTypingLoaded) {
        return;
    }

    globalThis.__ultronVoiceTypingLoaded = true;


    let busy = false;

    let focusVersion = 0;

    let lastFocusedField = resolveVoiceField(
        document.activeElement
    );


    // Unique identifier for this page document
    const documentKey = Array.from(

        crypto.getRandomValues(
            new Uint32Array(4)
        )

    ).join("-");


    // Remember the selected input
    function rememberField(element) {

        const field = resolveVoiceField(element);

        if (field !== lastFocusedField) {

            lastFocusedField = field;

            focusVersion++;

        }

    }


    // Track input focus
    document.addEventListener(

        "focusin",

        event => {

            rememberField(event.target);

        },

        true

    );


    // Track the field selected by the user
    document.addEventListener(

        "pointerdown",

        event => {

            if (event.isTrusted) {

                rememberField(event.target);

            }

        },

        true

    );


    // Detect manual typing during voice processing
    document.addEventListener(

        "input",

        event => {

            if (event.isTrusted) {

                focusVersion++;

            }

        },

        true

    );


    // Capture the original page and selected input
    function captureTarget() {

        const currentField = resolveVoiceField(
            document.activeElement
        );


        if (currentField) {

            rememberField(currentField);

        }


        return {

            documentKey,

            url: location.href,

            focusVersion,

            hasFocusedField:
                isSafeField(lastFocusedField)

        };

    }


    // Validate that the original page has not changed
    function assertTarget(snapshot) {

        if (

            snapshot?.documentKey !== documentKey ||

            snapshot?.url !== location.href ||

            document.visibilityState !== "visible"

        ) {

            throw new Error(
                "The target webpage has changed"
            );

        }

    }


    // Execute focused or named input automation
    async function executeTyping(message) {

        const {

            targetMode,

            target,

            text,

            operation,

            snapshot

        } = message;


        assertTarget(snapshot);


        let field;


        // PHASE 1: Focused input automation
        if (targetMode === "focused") {

            if (

                !snapshot.hasFocusedField ||

                snapshot.focusVersion !== focusVersion ||

                !isSafeField(lastFocusedField)

            ) {

                throw new Error(
                    "Select an input field and repeat the command"
                );

            }


            field = lastFocusedField;

        }


        // PHASE 2: Intelligent input identification
        else if (targetMode === "named") {

            field = findNamedField(target);

        }


        else {

            throw new Error(
                "Invalid target mode"
            );

        }


        // Final safety check
        assertTarget(snapshot);


        if (!isSafeField(field)) {

            throw new Error(
                "The input is unavailable or restricted"
            );

        }


        // Scroll the selected field into view
        field.scrollIntoView({

            block: "nearest",

            inline: "nearest",

            behavior: "instant"

        });


        // Apply requested typing operation
        await applyVoiceEdit(

            field,

            text,

            operation

        );


        assertTarget(snapshot);


        // Remember successfully edited field
        rememberField(field);


        const messages = {

            fill: "Text entered successfully",

            append: "Text appended successfully",

            replace: "Text replaced successfully",

            clear: "Input cleared successfully"

        };


        return {

            operation,

            message: messages[operation]

        };

    }


    // Receive commands from background service
    chrome.runtime.onMessage.addListener(

        (message, sender, sendResponse) => {

            // Accept extension messages only
            if (

                sender.id !== chrome.runtime.id ||

                sender.tab

            ) {

                return false;

            }


            // Capture current input context
            if (message.action === "VOICE_TYPING_CAPTURE") {

                sendResponse({

                    success: true,

                    result: captureTarget()

                });

                return false;

            }


            // Ignore unrelated commands
            if (
                message.action !== "VOICE_TYPING_EXECUTE"
            ) {

                return false;

            }


            if (busy) {

                sendResponse({

                    success: false,

                    error:
                        "Voice typing is already running"

                });

                return false;

            }


            busy = true;


            executeTyping(message)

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


            return true;

        }

    );


    console.log(
        "ULTRON: Universal Voice Typing initialized"
    );

});
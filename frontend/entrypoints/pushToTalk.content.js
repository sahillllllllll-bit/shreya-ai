export default defineContentScript({

    // Websites where push-to-talk is available
    matches: [
        "https://www.google.com/*",
        "https://www.youtube.com/*",
        "https://chatgpt.com/*",
        "https://github.com/*",
        "https://leetcode.com/*",
        "https://gemini.google.com/*",
        "https://claude.ai/*"
    ],

    runAt: "document_start",

    main() {

        let sessionId = null;


        // Send a message to background.js
        function sendMessage(action, id) {

            chrome.runtime.sendMessage({
                action: action,
                sessionId: id
            }).catch(console.error);

        }


        // When the user presses F8
        window.addEventListener("keydown", (event) => {

            if (!event.isTrusted || event.key !== "F8") {
                return;
            }

            event.preventDefault();
            event.stopPropagation();


            // Prevent repeated recording when holding F8
            if (event.repeat || sessionId) {
                return;
            }


            sessionId = crypto.randomUUID();


            console.log("Shreya: Recording started");


            sendMessage("PTT_START", sessionId);

        }, true);



        // When the user releases F8
        window.addEventListener("keyup", (event) => {

            if (
                !event.isTrusted ||
                event.key !== "F8" ||
                !sessionId
            ) {
                return;
            }


            event.preventDefault();
            event.stopPropagation();


            const id = sessionId;

            sessionId = null;


            console.log("Shreya: Recording stopped");


            sendMessage("PTT_STOP", id);

        }, true);



        // Cancel recording if the webpage loses focus
        function cancelRecording() {

            if (!sessionId) {
                return;
            }

            const id = sessionId;

            sessionId = null;

            sendMessage("PTT_CANCEL", id);

        }


        window.addEventListener("blur", cancelRecording);

        window.addEventListener("pagehide", cancelRecording);


        document.addEventListener("visibilitychange", () => {

            if (document.hidden) {
                cancelRecording();
            }

        });

    }

});




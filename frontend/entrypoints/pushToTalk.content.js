import {
    ASSISTANT_CONFIG
} from "../../shared/assistantConfig.mjs";

export default defineContentScript({

    matches: [
        "https://www.google.com/*",
        "https://www.google.co.in/*",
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

        let trigger = null;

        let indicator = null;

        let hideTimer = null;


        // Send keyboard commands
        async function send(action, id) {

            try {

                const response =
                    await chrome.runtime.sendMessage({

                        action,

                        sessionId: id,

                        source: "keyboard"

                    });


                if (!response?.success) {

                    throw new Error(
                        response?.error || "Action failed"
                    );

                }

            } catch (error) {

                console.error("Shreya:", error.message);

            }

        }


        // Detect Alt + Q or F8
        window.addEventListener("keydown", event => {

            if (!event.isTrusted) {
                return;
            }


            const altQ =
                event.altKey &&
                event.code === "KeyQ";


            const f8 =
                event.code === "F8" ||
                event.key === "F8";


            if (!altQ && !f8) {
                return;
            }


            event.preventDefault();

            event.stopPropagation();


            if (event.repeat || sessionId) {
                return;
            }


            sessionId = crypto.randomUUID();

            trigger = altQ ? "altQ" : "f8";


            send("PTT_START", sessionId);

        }, true);


        // Stop when shortcut is released
        window.addEventListener("keyup", event => {

            if (!event.isTrusted || !sessionId) {
                return;
            }


            const released =

                trigger === "altQ"

                    ? event.code === "KeyQ" ||
                      event.key === "Alt"

                    : event.code === "F8" ||
                      event.key === "F8";


            if (!released) {
                return;
            }


            event.preventDefault();

            event.stopPropagation();


            const id = sessionId;

            sessionId = null;

            trigger = null;


            send("PTT_STOP", id);

        }, true);


        // Cancel on focus loss
        function cancelRecording() {

            if (!sessionId) {
                return;
            }

            const id = sessionId;

            sessionId = null;

            trigger = null;

            send("PTT_CANCEL", id);

        }


        window.addEventListener("blur", cancelRecording);

        window.addEventListener("pagehide", cancelRecording);


        document.addEventListener(
            "visibilitychange",
            () => {

                if (document.hidden) {

                    cancelRecording();

                }

            }
        );


        // Remove existing visual indicator
        function hideIndicator() {

            clearTimeout(hideTimer);

            indicator?.remove();

            indicator = null;

        }


        // Show visual feedback inside the webpage
        function showIndicator(phase) {

            hideIndicator();


            const states = {

                starting: {
                    label: "Starting microphone...",
                    color: "#94a3b8"
                },

                recording: {
                    label:  `${ASSISTANT_CONFIG.name} is listening...`,
                    color: "#4ade80"
                },

                processing: {
                    label: "Understanding command...",
                    color: "#fbbf24"
                },

                done: {
                    label: "Command completed",
                    color: "#4ade80"
                },

                error: {
                    label: "Command failed",
                    color: "#f87171"
                }

            };


            const state = states[phase];


            if (!state || !document.documentElement) {
                return;
            }


            indicator = document.createElement("div");


            indicator.style.cssText = `
                position: fixed;
                top: 20px;
                right: 20px;
                z-index: 2147483647;
                pointer-events: none;
            `;


            // Prevent website CSS from affecting our UI
            const shadow = indicator.attachShadow({
                mode: "closed"
            });


            const style = document.createElement("style");

            style.textContent = `
                .shreya-status {
                    display: flex;
                    align-items: center;
                    gap: 12px;
                    background: #171717;
                    color: white;
                    padding: 13px 20px;
                    border-radius: 50px;
                    font: 13px system-ui, sans-serif;
                    box-shadow: 0 0 24px ${state.color}55;
                    border: 1px solid ${state.color};
                }

                .dot {
                    width: 9px;
                    height: 9px;
                    border-radius: 50%;
                    background: ${state.color};
                    box-shadow: 0 0 10px ${state.color};
                }

                .recording .dot {
                    animation: pulse 1s infinite;
                }

                @keyframes pulse {
                    50% {
                        opacity: 0.4;
                        transform: scale(1.3);
                    }
                }
            `;


            const container =
                document.createElement("div");

            container.className =
                `shreya-status ${phase}`;

            container.setAttribute("role", "status");


            const dot = document.createElement("span");

            dot.className = "dot";


            const text = document.createElement("span");

            text.textContent = state.label;


            container.append(dot, text);

            shadow.append(style, container);

            document.documentElement.append(indicator);


            // Automatically hide success and error messages
            if (phase === "done" || phase === "error") {

                hideTimer = setTimeout(
                    hideIndicator,
                    2500
                );

            }

        }


        // Listen for recording status from background
        chrome.runtime.onMessage.addListener(

            (message, sender) => {

                if (
                    sender.id === chrome.runtime.id &&
                    message.action === "SHREYA_STATUS"
                ) {

                    showIndicator(message.phase);

                }

            }

        );


        console.log("Shreya controls initialized");

    }

});
import {
    ASSISTANT_CONFIG
} from "../../shared/assistantConfig.mjs";
const STATUS_CONFIG = {

    idle: {
        text: "",
        color: "#64748b",
        title: "Shreya AI - Ready"
    },

    standby: {
        text: "ON",
        color: "#2563eb",
        title: "Say Shreya"
    },

    starting: {
        text: "...",
        color: "#64748b",
        title: "Starting microphone"
    },

    recording: {
        text: "REC",
        color: "#16a34a",
        title: "Shreya is listening"
    },

    processing: {
        text: "AI",
        color: "#d97706",
        title: "Understanding your command"
    },

    done: {
        text: "OK",
        color: "#16a34a",
        title: "Command completed"
    },

    error: {
        text: "ERR",
        color: "#dc2626",
        title: "Command failed"
    }

};


export async function updateStatus(message) {

    const config =
        STATUS_CONFIG[message.phase] ||
        STATUS_CONFIG.idle;


    // Change extension icon badge
    await chrome.action.setBadgeBackgroundColor({

        color: config.color

    });


    await chrome.action.setBadgeText({

        text: config.text

    });


    await chrome.action.setTitle({

    title: `${ASSISTANT_CONFIG.displayName} — ${status.message}`

});


    // Notify existing content scripts
    const tabs = await chrome.tabs.query({});


    await Promise.allSettled(

        tabs.map(tab =>

            chrome.tabs.sendMessage(tab.id, {

                action: "SHREYA_STATUS",

                phase: message.phase,

                enabled: message.enabled

            })

        )

    );

}
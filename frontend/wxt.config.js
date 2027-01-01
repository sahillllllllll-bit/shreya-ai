import { defineConfig } from "wxt";

import tailwindcss from "@tailwindcss/vite";

import {
    ASSISTANT_CONFIG
} from "../shared/assistantConfig.mjs";


export default defineConfig({

    modules: ["@wxt-dev/module-react"],

    vite: () => ({
        plugins: [tailwindcss()]
    }),

    manifest: {

        name: ASSISTANT_CONFIG.displayName,

        description: ASSISTANT_CONFIG.tagline,

        version: ASSISTANT_CONFIG.extensionVersion,

        permissions: [
            "offscreen",
            "storage",
            "alarms",
            "scripting"
        ],

        host_permissions: [
            "http://127.0.0.1/*",
             "https://chatgpt.com/*",
            "https://gemini.google.com/*",
            "https://claude.ai/*"
        ],
        optional_host_permissions: [
            "https://*/*",
            "http://*/*"
        ],

        icons: {
            16: "icon/16.png",
            32: "icon/32.png",
            48: "icon/48.png",
            96: "icon/96.png",
            128: "icon/128.png"
        },

        commands: {

            "_execute_action": {

                suggested_key: {
                    default: "Alt+Shift+S"
                }

            }

        }

    }

});
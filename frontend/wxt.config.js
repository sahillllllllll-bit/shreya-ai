import { defineConfig } from 'wxt';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({

    modules: ['@wxt-dev/module-react'],

    vite: () => ({
        plugins: [tailwindcss()],
    }),

    manifest: {

        name: 'Shreya AI',

        description: 'Your Voice. Your Browser.',

        version: '1.0.0',

           permissions: [
            "offscreen",
            "storage",
            "alarms"
        ],

        host_permissions: [
          "http://127.0.0.1/*"
        ],

        icons: {
            16: 'icon/16.png',
            32: 'icon/32.png',
            48: 'icon/48.png',
            96: 'icon/96.png',
            128: 'icon/128.png',
        },

        // Keyboard shortcut configuration
        commands: {

            // Opens the extension popup
            "_execute_action": {

                // Default keyboard shortcut
                suggested_key: {
                    default: "Alt+Shift+S"
                }

            }

        }

    }

});
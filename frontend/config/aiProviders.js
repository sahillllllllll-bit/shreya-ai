export const AI_PROVIDERS = {

    chatgpt: {

        name: "ChatGPT",

        url: "https://chatgpt.com/",

        match: "https://chatgpt.com/*",

        hostname: "chatgpt.com",

        // Supported chat pages
        pagePattern: /^\/(?:c\/[^/]+\/?)?$/,

        conversationPattern: /^\/c\/[^/]+\/?$/,

        // Prompt input selectors
       inputSelectors: [

            'div[data-composer-markdown][contenteditable="true"]',

            'div[aria-label="Ask ChatGPT"][contenteditable="true"]',

            '#prompt-textarea[contenteditable="true"]',

            'textarea#prompt-textarea'

        ],

        sendSelectors: [

            'button[data-composer-primary-action][aria-label="Send"][type="submit"]',

            'button[data-testid="send-button"]',

            'button[aria-label="Send prompt" i]'

        ],

        busySelectors: [

            'button[data-testid="stop-button"]',

            'button[aria-label="Stop generating" i]'

        ]

    },


    gemini: {

        name: "Gemini",

        url: "https://gemini.google.com/app",

        match: "https://gemini.google.com/*",

        hostname: "gemini.google.com",

        pagePattern:
            /^\/(?:u\/\d+\/)?app(?:\/[^/]+)?\/?$/,

        conversationPattern:
            /^\/(?:u\/\d+\/)?app\/[^/]+\/?$/,

        inputSelectors: [

            'rich-textarea .ql-editor[contenteditable="true"]',

            'rich-textarea [contenteditable="true"]',

            '[contenteditable="true"][aria-label="Enter a prompt for Gemini"]'

        ],

        sendSelectors: [

            'button[aria-label="Send message" i]',

            'button[aria-label="Send" i]'

        ],

        busySelectors: [

            'button[aria-label="Stop response" i]',

            'button[aria-label="Stop generating" i]'

        ]

    },


    claude: {

        name: "Claude",

        url: "https://claude.ai/new",

        match: "https://claude.ai/*",

        hostname: "claude.ai",

        pagePattern:
            /^\/(?:new\/?|chat\/[^/]+\/?)?$/,

        conversationPattern:
            /^\/chat\/[^/]+\/?$/,

        inputSelectors: [

            'div.tiptap.ProseMirror[contenteditable="true"]',

            'div.ProseMirror[contenteditable="true"]'

        ],

        sendSelectors: [

            'button[data-testid="send-button"]',

            'button[aria-label="Send message" i]',

            'button[aria-label="Send" i]'

        ],

        busySelectors: [

            'button[aria-label="Stop response" i]',

            'button[aria-label="Stop generating" i]'

        ]

    }

};


// Identify AI provider from a URL
export function getAIProvider(url) {

    try {

        const parsedURL = new URL(url);

        if (parsedURL.protocol !== "https:") {
            return null;
        }

        for (const [key, provider] of Object.entries(AI_PROVIDERS)) {

            if (
                parsedURL.hostname === provider.hostname &&
                provider.pagePattern.test(parsedURL.pathname)
            ) {

                return key;

            }
        }

    } catch {

        return null;

    }

    return null;

}


// Check whether URL represents an existing chat
export function isConversationURL(url, provider) {

    try {

        return (
            getAIProvider(url) === provider &&
            AI_PROVIDERS[provider].conversationPattern.test(
                new URL(url).pathname
            )
        );

    } catch {

        return false;

    }

}
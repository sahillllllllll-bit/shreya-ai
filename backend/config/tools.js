import { Type } from "@google/genai";

export const functionDeclarations = [

    // Open supported websites
   {
    name: "openWebsite",

    description: `
        Open a website or a specific webpage requested
        by the user.

        Understand natural Hindi, English, Hinglish,
        informal sentences and pronunciation mistakes.

        Return the complete official URL when the
        intended website is reliably known.

        If the website or specific page is uncertain,
        use searchGoogle instead.

        Never invent domains or sensitive login URLs.
    `,

    parameters: {

        type: "OBJECT",

        properties: {

            website: {

                type: "STRING",

                description: `
                    Complete website URL, including HTTPS.

                    Examples:
                    https://www.instagram.com/
                    https://stackoverflow.com/
                    https://docs.python.org/3/

                    Do not return guessed or invented URLs.
                `

            }

        },

        required: ["website"]

    }
},
{
    name: "interactWithWebsite",

    description: `
        Interact with visible elements on the user's
        current webpage.

        Supports buttons, links, page scrolling,
        media controls, dropdowns and checkboxes.

        Login and signup navigation is supported.
        Never bypass authentication or security checks.
    `,

    parameters: {

        type: "OBJECT",

        properties: {

            action: {

                type: "STRING",

                enum: [

                    "click",
                    "scroll",
                    "media",
                    "select",
                    "check",
                    "uncheck"

                ]

            },

            target: {

                type: "STRING",

                description: `
                    Visible element label or action target.

                    Examples:
                    login, sign up, search, next page,
                    menu, country, remember me.

                    For scroll:
                    up, down, top, bottom.

                    For media:
                    play, pause, mute, unmute,
                    volume, speed.
                `

            },

            value: {

                type: "STRING",

                description: `
                    Additional action value.

                    Dropdown: India
                    Volume: 50
                    Speed: 2

                    Use an empty string when not required.
                `

            }

        },

        required: [
            "action",
            "target",
            "value"
        ]

    }

},

{
    name: "typeOnWebsite",

    description: `
        Enter, append, replace or clear text in an editable
        input field on the user's current webpage.

        Support focused inputs and automatically identify
        named fields using their labels and placeholders.

        Do not submit forms or click buttons.
        Do not enter passwords, OTPs, payment credentials
        or authentication secrets.
    `,

    parameters: {

        type: "OBJECT",

        properties: {

            targetMode: {

                type: "STRING",

                enum: [
                    "focused",
                    "named"
                ],

                description: `
                    focused: Use the input selected by the user.
                    named: Identify the input from its description.
                `

            },

            target: {

                type: "STRING",

                description: `
                    Description of the target input field.

                    Examples: first name, email, search,
                    message, address, city.

                    Use an empty string in focused mode.
                `

            },

            text: {

                type: "STRING",

                description: `
                    Exact text the user wants to enter.
                    Preserve spelling, meaning and language.
                    Use an empty string for clear.
                `

            },

            operation: {

                type: "STRING",

                enum: [
                    "fill",
                    "append",
                    "replace",
                    "clear"
                ],

                description: `
                    fill: Enter text into an empty field.
                    append: Add text after existing text.
                    replace: Replace existing text.
                    clear: Remove existing text.
                `

            }

        },

        required: [
            "targetMode",
            "target",
            "text",
            "operation"
        ]

    }
},
    // Search Google
    {
        name: "searchGoogle",

        description:
            "Search for information on Google",

        parameters: {
            type: Type.OBJECT,

            properties: {

                query: {
                    type: Type.STRING,
                    description: "The user's search query"
                }

            },

            required: ["query"]
        }
    },


    // Search YouTube
    {
        name: "searchYouTube",

        description:
            "Search for videos on YouTube",

        parameters: {
            type: Type.OBJECT,

            properties: {

                query: {
                    type: Type.STRING,
                    description: "Video search query"
                }

            },

            required: ["query"]
        }
    },


    {
        name: "openNewTab",
        description: "Open a new blank browser tab"
    },


    {
        name: "switchPreviousTab",

        description:
            "Return to the previously active browser tab"
    },


    {
        name: "switchNextTab",

        description:
            "Switch to the next browser tab on the right"
    },


    {
        name: "closeCurrentTab",

        description:
            "Close the currently active browser tab"
    },


    {
        name: "refreshPage",

        description:
            "Reload or refresh the current webpage"
    },


    {
        name: "goBack",

        description:
            "Navigate backwards in the current tab's history"
    },


    {
        name: "goForward",

        description:
            "Navigate forwards in the current tab's history"
    },

    {
    name: "sendAIPrompt",

    description: `
        Write a prompt into ChatGPT, Gemini or Claude
        and optionally submit it.

        Understand conversational Hindi, English and
        Hinglish commands.

        Use this function when the user wants to ask
        an AI assistant a question, request a task,
        or send a follow-up prompt.
    `,

    parameters: {

        type: "OBJECT",

        properties: {

            provider: {

                type: "STRING",

                enum: [
                    "chatgpt",
                    "gemini",
                    "claude"
                ],

                description: "The target AI website"

            },

            prompt: {

                type: "STRING",

                description: `
                    The prompt the user wants to enter.
                    Preserve the user's intent, details
                    and requested language.
                `

            },

            submit: {

                type: "BOOLEAN",

                description: `
                    True if the user wants to ask
                    the AI or submit the prompt.

                    False if the user only wants
                    to type or prepare the prompt.
                `

            },

            conversation: {

                type: "STRING",

                enum: [
                    "auto",
                    "new",
                    "current"
                ],

                description: `
                    new: Start a new conversation.

                    current: Continue an existing
                    conversation.

                    auto: Reuse the active AI chat,
                    otherwise open a new chat.
                `

            }

        },

        required: [
            "provider",
            "prompt",
            "submit",
            "conversation"
        ]

    }
},

];
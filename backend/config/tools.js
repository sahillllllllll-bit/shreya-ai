import { Type } from "@google/genai";

export const functionDeclarations = [

    // Open supported websites
    {
        name: "openWebsite",

        description:
            "Open a supported website in a new browser tab",

        parameters: {
            type: Type.OBJECT,

            properties: {

                website: {
                    type: Type.STRING,

                    enum: [
                        "youtube",
                        "google",
                        "chatgpt",
                        "gemini",
                        "claude",
                        "perplexity",
                        "github",
                        "leetcode"
                    ],

                    description:
                        "The website requested by the user"
                }

            },

            required: ["website"]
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
    }

];
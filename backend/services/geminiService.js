import "dotenv/config";

import { GoogleGenAI } from "@google/genai";

import {
    functionDeclarations
} from "../config/tools.js";


// Initialize Gemini client
const ai = new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY
});


// Instructions for Gemini
const SYSTEM_PROMPT = `

You are Shreya AI, a voice-controlled browser assistant.

Understand commands spoken in Hindi, English, Hinglish
and other supported languages.

Your responsibility is to select the appropriate
browser function based on the user's command.

Rules:

1. Only use the provided functions.
2. Execute only one requested action per recording.
3. Preserve the meaning of the user's search query.
4. Do not invent unsupported functions.
5. If a command is unclear, unsupported or contains
   multiple separate actions, do not call a function.
6. Do not treat background conversations as commands.
7. Do not claim that browser actions have been completed.

If the command is unsupported, return a short explanation.

`;


// Understand audio or text using Gemini
export async function processCommand({
    audio,
    mimeType,
    text
}) {

    const parts = [];


    // Voice command
    if (audio) {

        parts.push({

            inlineData: {
                mimeType: mimeType,
                data: audio
            }

        });

    }


    // Text command for initial testing
    else if (text) {

        parts.push({
            text: text
        });

    }


    else {

        throw new Error("No command provided");

    }


    // Send request to Gemini
    const response = await ai.models.generateContent({

        model: process.env.GEMINI_MODEL,

        contents: [
            {
                role: "user",
                parts: parts
            }
        ],

        config: {

            systemInstruction: SYSTEM_PROMPT,

            tools: [
                {
                    functionDeclarations
                }
            ],

            thinkingConfig: {
                thinkingLevel: "minimal"
            }
        }

    });


    // Extract Gemini-generated function calls
    const calls = response.functionCalls || [];


    // Only one function call is allowed in this version
    if (calls.length !== 1) {

        return {
            success: false,

            message:
                "Please give one clear, supported browser command."
        };

    }


    const functionCall = calls[0];


    return {

        success: true,

        functionCall: {
            name: functionCall.name,
            args: functionCall.args || {}
        }

    };

}
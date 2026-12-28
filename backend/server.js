import "dotenv/config";

import express from "express";

import {
    processCommand
} from "./services/geminiService.js";


const app = express();

const PORT = process.env.PORT || 5000;


// Verify API key configuration
if (!process.env.GEMINI_API_KEY) {

    throw new Error("GEMINI_API_KEY is missing");

}


// Accept JSON containing short base64 audio recordings
app.use(express.json({
    limit: "2mb"
}));


// Basic health check
app.get("/", (req, res) => {

    res.json({

        success: true,

        message: "Shreya AI backend is running"

    });

});


// Voice and text command endpoint
app.post("/api/command", async (req, res) => {

    try {

        const { audio, mimeType, text } = req.body;


        const hasAudio =
            typeof audio === "string" &&
            audio.length > 0;

        const hasText =
            typeof text === "string" &&
            text.trim().length > 0;


        // Exactly one input is required
        if (hasAudio === hasText) {

            return res.status(400).json({

                success: false,

                message: "Provide either audio or text"

            });

        }


        // Validate audio format
        if (hasAudio && mimeType !== "audio/webm") {

            return res.status(400).json({

                success: false,

                message: "Unsupported audio format"

            });

        }


        // Limit the size of audio input
        if (hasAudio && audio.length > 1000000) {

            return res.status(400).json({

                success: false,

                message: "Audio recording is too large"

            });

        }


        if (hasText && text.length > 500) {

            return res.status(400).json({

                success: false,

                message: "Command is too long"

            });

        }


        // Send the command to Gemini
        const result = await processCommand({

            audio,
            mimeType,
            text

        });


        // Log only the selected function name
        console.log(
            "Gemini function:",
            result.functionCall?.name || "None"
        );


        res.json(result);

    } catch (error) {

        console.error(
            "Gemini request failed:",
            error.status || error.name
        );


        const quotaExceeded = error.status === 429;


        res.status(quotaExceeded ? 429 : 500).json({

            success: false,

            message: quotaExceeded

                ? "Gemini API quota exceeded"

                : "Unable to process command with Gemini"

        });

    }

});


// Local development server only
app.listen(PORT, "127.0.0.1", () => {

    console.log(
        `Shreya AI backend running on http://127.0.0.1:${PORT}`
    );

});
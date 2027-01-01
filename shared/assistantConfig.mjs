// Change this name to rename the entire assistant
const NAME = "ultron";


// Optional pronunciation aliases for particular names
const PRONUNCIATION_ALIASES = {

    shreya: ["shriya"],

    jarvis: ["jarves"],

    friday: ["fri day"],

    ultron: ["alt ron"]

};


// Automatically derive the wake word
const wakeWord = NAME.toLowerCase();


export const ASSISTANT_CONFIG = Object.freeze({

    name: NAME,

    displayName: `${NAME} AI`,

    wakeWord: wakeWord,

    wakeWordAliases: Object.freeze([

        wakeWord,

        ...(PRONUNCIATION_ALIASES[wakeWord] || [])

    ]),

    tagline: "Your Voice. Your Browser.",

    version: "SV-1",

    extensionVersion: "1.0.0"

});
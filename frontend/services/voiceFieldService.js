import {
    isVisible
} from "./domDetectorService.js";

import {
    normalizeText,
    readInput,
    writeText,
    delay
} from "./domInputService.js";


// Supported text fields
const FIELD_SELECTOR = [

    "input",

    "textarea",

    '[contenteditable="true"]',

    '[contenteditable="plaintext-only"]',

    '[role="textbox"]'

].join(", ");


// Common field-name variations
const FIELD_ALIASES = {

    "first name": [
        "first name",
        "given name",
        "firstname",
        "fname"
    ],

    "last name": [
        "last name",
        "family name",
        "surname",
        "lastname",
        "lname"
    ],

    "full name": [
        "full name",
        "fullname",
        "your name",
        "name"
    ],

    "email": [
        "email",
        "e mail",
        "email address"
    ],

    "phone": [
        "phone",
        "mobile",
        "contact number",
        "telephone",
        "tel"
    ],

    "search": [
        "search",
        "search query",
        "query"
    ],

    "message": [
        "message",
        "comment",
        "reply",
        "write a message"
    ],

    "address": [
        "address",
        "street address",
        "street"
    ],

    "city": [
        "city",
        "town"
    ],

    "postal code": [
        "postal code",
        "zip code",
        "pin code",
        "pincode",
        "postcode"
    ],
    "username": [

    "username",

    "user name",

    "login name",

    "user id"

],

"country": [

    "country",

    "country name",

    "nation"

]

};


// Normalize labels and field descriptions
function normalize(value) {

    return String(value || "")

        .replace(/([a-z])([A-Z])/g, "$1 $2")

        .normalize("NFKC")

        .toLowerCase()

        .replace(/[^\p{L}\p{N}\p{M}]+/gu, " ")

        .trim();

}


// Extract descriptive information from an input
function getFieldMetadata(element) {

    const labels = Array.from(
        element.labels || []
    ).map(label => label.textContent);


    const labelledBy = (
        element.getAttribute("aria-labelledby") || ""
    )

        .split(/\s+/)

        .filter(Boolean)

        .map(id =>

            document.getElementById(id)?.textContent || ""

        );


    const childPlaceholder = element.querySelector(
        "[data-placeholder]"
    )?.getAttribute("data-placeholder");


    const metadata = [

        element.id,

        element.getAttribute("name"),

        element.getAttribute("placeholder"),

        element.getAttribute("aria-label"),

        element.getAttribute("title"),

        element.getAttribute("autocomplete"),

        element.getAttribute("data-testid"),

        element.getAttribute("data-placeholder"),

        element.getAttribute("type"),

        childPlaceholder,

        ...labels,

        ...labelledBy

    ];


    // Include relevant search context
    if (element.closest('[role="search"]')) {

        metadata.push("search");

    }


    return metadata

        .map(normalize)

        .filter(Boolean);

}


// Block sensitive fields
function isSensitiveField(element) {

    if (

        element instanceof HTMLInputElement &&

        ![
            "text",
            "search",
            "email",
            "tel",
            "url"
        ].includes(element.type)

    ) {

        return true;

    }


    const metadata = getFieldMetadata(
        element
    ).join(" ");


    const sensitivePattern =
        /\b(password|passcode|otp|one time code|verification code|authentication code|security code|cvv|cvc|card number|credit card|debit card|payment|bank account|account number|routing number|secret|token|api key|recovery code|social security|ssn|aadhaar|upi pin|atm pin|transaction pin)\b/;


    if (sensitivePattern.test(metadata)) {

        return true;

    }


    // Block standalone PIN fields,
    // but permit ordinary postal PIN codes
    if (

    /\b(pin|pincode)\b/.test(metadata) &&

    !/\b(postal|zip|address)\b/.test(metadata)

) {

    return true;

}


    const autocomplete = normalize(
        element.getAttribute("autocomplete")
    );


    if (

        /\b(cc|password|one time code|webauthn)\b/
            .test(autocomplete)

    ) {

        return true;

    }


    // Avoid interacting with authentication forms
    const form = element.closest("form");


        // Allow only recognizable non-secret fields
        // inside login and signup forms
        if (form?.querySelector('input[type="password"]')) {

            const ordinaryField =

                ["email", "tel"].includes(element.type) ||

                /\b(username|user name|user id|email|e mail|first name|given name|last name|family name|surname|full name|your name|phone|mobile|telephone)\b/

                    .test(metadata);


            if (!ordinaryField) {

                return true;

            }

        }


    return false;

}


// Check whether a field is eligible for automation
export function isSafeField(element) {

    if (

        !element ||

        !isVisible(element)

    ) {

        return false;

    }


    if (

        element.matches(":disabled") ||

        element.readOnly ||

        element.closest(
            '[aria-disabled="true"], [aria-readonly="true"], [inert]'
        )

    ) {

        return false;

    }


    const editable = (

        element instanceof HTMLInputElement ||

        element instanceof HTMLTextAreaElement ||

        element.isContentEditable

    );


    if (!editable) {

        return false;

    }


    // Avoid complex rich-text content
    // containing attachments or embedded widgets
    if (

        element.isContentEditable &&

        element.querySelector(
            'img, video, iframe, input, button, [contenteditable="false"], [data-attachment-id]'
        )

    ) {

        return false;

    }


    return !isSensitiveField(element);

}


// Find all usable input fields
export function getVoiceFields(root = document) {

    const fields = [

        ...root.querySelectorAll(FIELD_SELECTOR)

    ].filter(isSafeField);


    // Remove duplicate nested rich-text elements
    return fields.filter(field => {

        return !fields.some(other =>

            other !== field &&

            other.isContentEditable &&

            other.contains(field)

        );

    });

}


// Find editable ancestor of a clicked or focused element
export function resolveVoiceField(element) {

    if (!(element instanceof Element)) {

        return null;

    }


    // Avoid nested non-editable rich-text widgets
    if (
        element.closest('[contenteditable="false"]')
    ) {

        return null;

    }


    let field = element.closest(FIELD_SELECTOR);


    if (

        field?.isContentEditable &&

        field.parentElement?.isContentEditable

    ) {

        while (
            field.parentElement?.isContentEditable
        ) {

            field = field.parentElement;

        }

    }


    return isSafeField(field)
        ? field
        : null;

}


// Get matching aliases for a requested field
function getTargetAliases(target) {

    const normalized = normalize(target);

    for (
        const [canonical, aliases]
        of Object.entries(FIELD_ALIASES)
    ) {

        if (

            normalized === canonical ||

            aliases.includes(normalized)

        ) {

            return [

                ...new Set([
                    normalized,
                    canonical,
                    ...aliases
                ])

            ];

        }

    }

    return [normalized];

}


// Match complete words or phrases
function containsPhrase(text, phrase) {

    return ` ${text} `.includes(
        ` ${phrase} `
    );

}


// Calculate relevance score for an input
function scoreField(element, target) {

    const aliases = getTargetAliases(target);

    const metadata = getFieldMetadata(element);

    let score = 0;


    for (const alias of aliases) {

        for (const value of metadata) {

            // Exact label or name match
            if (value === alias) {

                score = Math.max(score, 100);

            }


            // Match complete phrase
            else if (containsPhrase(value, alias)) {

                score = Math.max(score, 75);

            }


            // Match all meaningful words
            else {

                const words = alias.split(" ");

                if (

                    words.length > 1 &&

                    words.every(word =>
                        containsPhrase(value, word)
                    )

                ) {

                    score = Math.max(score, 60);

                }

            }

        }

    }


    return score;

}


// Find the correct input using a natural field description
export function findNamedField(target) {

    if (

        typeof target !== "string" ||

        !target.trim()

    ) {

        throw new Error("Input field name is required");

    }


    const candidates = getVoiceFields()

        .map(element => ({

            element,

            score: scoreField(element, target)

        }))

        .filter(item => item.score >= 60)

        .sort((a, b) => b.score - a.score);


    if (candidates.length === 0) {

        throw new Error(
            "Matching input field not found"
        );

    }


    const best = candidates[0];

    const second = candidates[1];


    // Avoid guessing between similar fields
    if (

        second &&

        best.score - second.score < 20

    ) {

        throw new Error(
            "Multiple matching inputs. Select the required field first."
        );

    }


    return best.element;

}


// Get existing text without trimming it
function readRawText(element) {

    if (

        element instanceof HTMLInputElement ||

        element instanceof HTMLTextAreaElement

    ) {

        return element.value;

    }

    return element.innerText || "";

}


// Write to standard HTML inputs
function setNativeValue(element, value) {

    const prototype =
        element instanceof HTMLTextAreaElement

            ? HTMLTextAreaElement.prototype

            : HTMLInputElement.prototype;


    const setter =
        Object.getOwnPropertyDescriptor(
            prototype,
            "value"
        )?.set;


    if (!setter) {

        throw new Error(
            "Input value setter unavailable"
        );

    }


    setter.call(element, value);


    element.dispatchEvent(

        new Event("input", {

            bubbles: true

        })

    );

}


// Edit a contenteditable field
function editRichText(element, text, operation) {

    if (document.activeElement !== element) {

        throw new Error(
            "Could not focus the editable field"
        );

    }


    const selection = window.getSelection();

    const range = document.createRange();


    range.selectNodeContents(element);


    // Append without replacing existing content
    if (operation === "append") {

        range.collapse(false);

    }


    selection.removeAllRanges();

    selection.addRange(range);


    if (operation === "clear") {

        document.execCommand("delete", false);

    } else {

        document.execCommand(
            "insertText",
            false,
            text
        );

    }

}


// Main reusable voice editing function
export async function applyVoiceEdit(
    element,
    text,
    operation
) {

    if (!isSafeField(element)) {

        throw new Error(
            "Input is unavailable or restricted"
        );

    }


    if (

        !["fill", "append", "replace", "clear"]
            .includes(operation)

    ) {

        throw new Error(
            "Unsupported typing operation"
        );

    }


    if (

        typeof text !== "string" ||

        text.length > 12000 ||

        (operation !== "clear" && !text.trim())

    ) {

        throw new Error("Invalid input text");

    }


    const previous = readRawText(element);


    // Never overwrite existing content automatically
    if (

        operation === "fill" &&

        readInput(element)

    ) {

        throw new Error(
            "Input already contains text. Say append, replace or clear."
        );

    }


    // Reuse our existing typing engine
    // for supported empty fields
    if (

        operation === "fill" &&

        (

            element instanceof HTMLTextAreaElement ||

            element.isContentEditable ||

            (

                element instanceof HTMLInputElement &&

                ["text", "search"].includes(element.type)

            )

        )

    ) {

        await writeText(element, text);

        return true;

    }


    let expected;


    switch (operation) {

        case "append":

            expected = previous + text;

            break;


        case "clear":

            expected = "";

            break;


        default:

            expected = text;

    }


    element.focus();


    // Recheck after focusing
    if (

        !isSafeField(element) ||

        readRawText(element) !== previous ||

        document.activeElement !== element

    ) {

        throw new Error(
            "The input changed before typing"
        );

    }


    // Standard HTML fields
    if (

        element instanceof HTMLInputElement ||

        element instanceof HTMLTextAreaElement

    ) {

        setNativeValue(element, expected);

    }


    // Rich-text fields
    else if (element.isContentEditable) {

        editRichText(
            element,
            text,
            operation
        );

    }


    // Allow website state to update
    await delay(200);


    // Verify that the intended value was inserted
    if (

        !element.isConnected ||

        normalizeText(
            readRawText(element)
        ) !== normalizeText(expected)

    ) {

        throw new Error(
            "Text change could not be verified. Check the field."
        );

    }


    return true;

}
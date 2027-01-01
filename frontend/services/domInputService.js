// Small reusable delay
export function delay(ms) {

    return new Promise(resolve => {
        setTimeout(resolve, ms);
    });

}


// Check whether an element is visible
export function isVisible(element) {

    if (!element || !element.isConnected) {

        return false;

    }

    const style = window.getComputedStyle(element);

    return (

        element.getClientRects().length > 0 &&

        style.display !== "none" &&

        style.visibility !== "hidden"

    );

}


// Find one visible element using CSS selectors
export function findElement(selectors) {

    const elements = new Set();

    for (const selector of selectors) {

        for (const element of document.querySelectorAll(selector)) {

            if (isVisible(element)) {

                elements.add(element);

            }

        }

    }

    // Do not guess if multiple elements match
    if (elements.size > 1) {

        throw new Error(
            "Multiple matching elements found"
        );

    }

    return [...elements][0] || null;

}


// Check if any matching visible element exists
export function hasVisibleElement(selectors) {

    return selectors.some(selector =>

        [...document.querySelectorAll(selector)]
            .some(isVisible)

    );

}


// Wait until a requested element becomes available
export async function waitFor(
    condition,
    timeout = 10000
) {

    const start = Date.now();

    while (Date.now() - start < timeout) {

        const result = condition();

        if (result) {

            return result;

        }

        await delay(150);

    }

    throw new Error(
        "Required website element not found or not ready"
    );

}


// Normalize text for comparison
export function normalizeText(text) {

    return String(text || "")

        .replace(/\r\n/g, "\n")

        .replace(/[\u200B\uFEFF]/g, "")

        .replace(/\u00A0/g, " ")

        .trim();

}


// Read existing editor text
export function readInput(element) {

    if (

        element instanceof HTMLInputElement ||

        element instanceof HTMLTextAreaElement

    ) {

        return normalizeText(element.value);

    }

    return normalizeText(element.innerText);

}


// Check whether an element supports safe typing
function isEditable(element) {

    if (!isVisible(element)) {

        return false;

    }

    if (
        element.disabled ||
        element.readOnly ||
        element.getAttribute("aria-disabled") === "true" ||
        element.getAttribute("aria-readonly") === "true"
    ) {

        return false;

    }

    if (element instanceof HTMLInputElement) {

        return ["text", "search"].includes(
            element.type
        );

    }

    return (

        element instanceof HTMLTextAreaElement ||

        element.isContentEditable

    );

}


// Write text into an input or contenteditable editor
export async function writeText(element, text) {

    if (
        typeof text !== "string" ||
        !text.trim()
    ) {

        throw new Error("Invalid input text");

    }

    if (!isEditable(element)) {

        throw new Error(
            "The requested input is not editable"
        );

    }

    // Protect existing user drafts
    if (readInput(element)) {

        throw new Error(
            "An existing draft was found. Please clear it first."
        );

    }

    element.focus();

    // Check again after focus
    if (
        !isEditable(element) ||
        readInput(element)
    ) {

        throw new Error(
            "The input changed before typing"
        );

    }


    // Normal HTML input or textarea
    if (

        element instanceof HTMLInputElement ||

        element instanceof HTMLTextAreaElement

    ) {

        const prototype =
            element instanceof HTMLTextAreaElement

                ? HTMLTextAreaElement.prototype

                : HTMLInputElement.prototype;


        const setter =
            Object.getOwnPropertyDescriptor(
                prototype,
                "value"
            ).set;


        setter.call(element, text);


        element.dispatchEvent(

            new Event("input", {
                bubbles: true
            })

        );

    }


    // Rich text editors used by AI websites
    else if (element.isContentEditable) {

        if (document.activeElement !== element) {

            throw new Error(
                "Could not focus the prompt editor"
            );

        }

        // Place cursor inside the editor
        const selection = window.getSelection();

        const range = document.createRange();

        range.selectNodeContents(element);

        range.collapse(false);

        selection.removeAllRanges();

        selection.addRange(range);


        // Insert text through browser editing behaviour
        document.execCommand(
            "insertText",
            false,
            text
        );

    }


    // Allow the website framework to update
    await delay(200);


    // Verify that text was inserted correctly
    if (
        !element.isConnected ||
        readInput(element) !== normalizeText(text)
    ) {

        throw new Error(
            "Text insertion could not be verified. Please check the draft."
        );

    }

    return true;

}
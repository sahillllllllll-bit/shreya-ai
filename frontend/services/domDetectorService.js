// Common editable elements across websites
const EDITOR_SELECTOR = [
    'input[type="text"]',
    'input[type="search"]',
    'input:not([type])',
    'textarea',
    '[contenteditable="true"]',
    '[contenteditable="plaintext-only"]',
    '[role="textbox"]'
].join(", ");


// Check if an element is actually visible
export function isVisible(element) {

    if (!element?.isConnected) {
        return false;
    }

    if (
        element.closest(
            '[hidden], [inert], [aria-hidden="true"]'
        )
    ) {
        return false;
    }

    const style = window.getComputedStyle(element);

    return (
        element.getClientRects().length > 0 &&
        style.display !== "none" &&
        style.visibility === "visible" &&
        style.opacity !== "0"
    );
}


// Check if an element supports text input
export function isEditable(element) {

    if (!isVisible(element)) {
        return false;
    }

    if (
        element.matches(":disabled") ||
        element.readOnly ||
        element.closest('[aria-disabled="true"]') ||
        element.closest('[aria-readonly="true"]')
    ) {
        return false;
    }

    // Exclude navigation, sidebar and modal inputs
    if (
        element.closest(
            'nav, [role="navigation"], [role="dialog"], dialog'
        )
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


// Normalize metadata for comparison
function normalize(text) {

    return String(text || "")
        .toLowerCase()
        .replace(/[-_]+/g, " ")
        .replace(/\s+/g, " ")
        .trim();

}


// Read descriptive information about an input
function getInputMetadata(element) {

    const labelledBy =
        element.getAttribute("aria-labelledby") || "";

    const referencedLabels = labelledBy
        .split(/\s+/)
        .filter(Boolean)
        .map(id =>
            document.getElementById(id)?.textContent || ""
        );

    const labels = Array.from(
        element.labels || []
    ).map(label => label.textContent);

    const childPlaceholder =
        element.querySelector("[data-placeholder]")
            ?.getAttribute("data-placeholder");

    return normalize([

        element.id,

        element.getAttribute("name"),

        element.getAttribute("aria-label"),

        element.getAttribute("placeholder"),

        element.getAttribute("data-placeholder"),

        element.getAttribute("data-testid"),

        element.getAttribute("autocomplete"),

        childPlaceholder,

        ...labels,

        ...referencedLabels

    ].filter(Boolean).join(" "));

}


// Check known provider selectors as additional evidence
function matchesKnownSelector(element, selectors = []) {

    return selectors.some(selector => {

        try {

            return element.matches(selector);

        } catch {

            return false;

        }

    });

}


// Find all visible, editable elements
export function getEditableElements(root = document) {

    const candidates = [
        ...root.querySelectorAll(EDITOR_SELECTOR)
    ].filter(isEditable);

    // Remove duplicate nested contenteditable elements
    return candidates.filter(element => {

        return !candidates.some(other =>

            other !== element &&

            other.isContentEditable &&

            other.contains(element)

        );

    });

}


// Find small containers surrounding an editor
function getEditorScopes(editor) {

    const scopes = [];

    const form = editor.closest("form");

    let parent = editor.parentElement;

    for (let depth = 0; parent && depth < 10; depth++) {

        if (
            parent.matches(
                'body, html, main, nav, [role="main"]'
            )
        ) {

            break;

        }

        // Avoid scanning unrelated large page sections
        if (
            !form &&
            parent.getBoundingClientRect().height > 700
        ) {

            break;

        }

        scopes.push(parent);

        // Never go outside the editor's own form
        if (parent === form) {
            break;
        }

        parent = parent.parentElement;

    }

    return scopes;

}


// Check if the button is near the target editor
function isNearEditor(button, editor) {

    const a = button.getBoundingClientRect();

    const b = editor.getBoundingClientRect();

    const horizontalGap = Math.max(
        0,
        a.left - b.right,
        b.left - a.right
    );

    const verticalGap = Math.max(
        0,
        a.top - b.bottom,
        b.top - a.bottom
    );

    return (
        horizontalGap <= 200 &&
        verticalGap <= 250
    );

}


// Recognize Send buttons using their semantic information
function isSendButton(button, config) {

    if (!isVisible(button)) {
        return false;
    }

    const label = normalize(
        button.getAttribute("aria-label") ||
        button.getAttribute("title") ||
        button.textContent
    );

    const testId = normalize(
        button.getAttribute("data-testid")
    );

    // Explicitly reject unrelated actions
    if (
        /\b(stop|cancel|delete|remove|voice|microphone|attach|upload)\b/
            .test(label)
    ) {

        return false;

    }

    // Common Send button names
    const semanticMatch =
        /^(send( (a |your )?(message|prompt|query|button))?|submit (message|prompt|query))( (enter|return))?$/
            .test(label);

    const testIdMatch =
        /^(send|send button|send message button|send prompt button)$/
            .test(testId);

    const knownMatch = matchesKnownSelector(
        button,
        config.sendSelectors
    );

    return (
        semanticMatch ||
        testIdMatch ||
        knownMatch
    );

}


// Check whether a button can be clicked
function isButtonEnabled(button) {

    return (

        !button.matches(":disabled") &&

        !button.closest('[aria-disabled="true"]') &&

        !button.closest("[inert]")

    );

}


// Find Send button associated with the selected editor
export function findAssociatedSendButton(
    editor,
    config,
    requireEnabled = true
) {

    const scopes = getEditorScopes(editor);

    for (const scope of scopes) {

        const editors = getEditableElements(scope);

        // Do not guess when the container has multiple inputs
        if (
            editors.length !== 1 ||
            editors[0] !== editor
        ) {

            return null;

        }

        const buttons = [
            ...scope.querySelectorAll(
                'button, [role="button"]'
            )
        ].filter(button =>

            isSendButton(button, config) &&

            isNearEditor(button, editor)

        );

        // Multiple Send buttons = ambiguous target
        if (buttons.length > 1) {
            return null;
        }

        if (buttons.length === 1) {

            const button = buttons[0];

            if (
                requireEnabled &&
                !isButtonEnabled(button)
            ) {

                return null;

            }

            return button;

        }

    }

    return null;

}


// Calculate how likely an input is to be an AI prompt editor
function scoreEditor(element, config) {

    let score = 0;

    const metadata = getInputMetadata(element);

    const reasons = [];

    // Reject search, authentication and unrelated fields
    if (
        element.type === "search" ||
        /\b(search|filter|rename|password|otp|email|username|one time code|current password|new password)\b/
            .test(metadata)
    ) {

        return null;

    }


    // Previously verified website-specific selectors
    const known = matchesKnownSelector(
        element,
        config.inputSelectors
    );

    if (known) {

        score += 65;

        reasons.push("Known editor selector");

    }


    // Natural semantic information
    const semantic =
        /\b(ask|prompt|message|reply|chat|type here|how can i help|what can i help)\b/
            .test(metadata);

    if (semantic) {

        score += 45;

        reasons.push("Prompt-related label");

    }


    // Common composer structures
    const composer = Boolean(
        element.closest(
            'rich-textarea, [data-composer-input], [data-chatgpt-composer]'
        )
    );

    if (composer) {

        score += 35;

        reasons.push("Composer container");

    }


    // Rich text editor or textarea
    if (
        element.isContentEditable ||
        element instanceof HTMLTextAreaElement
    ) {

        score += 20;

        reasons.push("Rich text or multiline editor");

    }


    // Accessibility role
    if (element.getAttribute("role") === "textbox") {

        score += 12;

        reasons.push("Textbox role");

    }


    // Prefer normal-sized input editors
    const rect = element.getBoundingClientRect();

    if (rect.width >= 200) {

        score += 8;

        reasons.push("Editor width");

    }


    // Small bonus for the currently focused input
    if (
        document.activeElement === element ||
        element.contains(document.activeElement)
    ) {

        score += 8;

        reasons.push("Focused editor");

    }


    // Use nearby Send button as additional evidence
    let associatedSend = false;

    if (!known && !semantic && !composer) {

        associatedSend = Boolean(
            findAssociatedSendButton(
                element,
                config,
                false
            )
        );

        if (associatedSend) {

            score += 35;

            reasons.push("Associated Send button");

        }

    }


    // Require evidence that this is a prompt editor
    if (
        !known &&
        !semantic &&
        !composer &&
        !associatedSend
    ) {

        return null;

    }

    return {

        element,

        score,

        reasons

    };

}


// Rank all candidate editors
export function rankPromptEditors(config) {

    return getEditableElements()

        .map(element => scoreEditor(element, config))

        .filter(Boolean)

        .sort((a, b) => b.score - a.score);

}


// Select the highest-confidence prompt editor
export function findPromptEditor(config) {

    const candidates = rankPromptEditors(config);

    if (candidates.length === 0) {
        return null;
    }

    const best = candidates[0];

    const second = candidates[1];

    // Minimum acceptable score
    if (best.score < 45) {
        return null;
    }

    // If two candidates have similar scores, do not guess
    if (
        second &&
        best.score - second.score < 15
    ) {

        return null;

    }

    return best.element;

}


// Check if the AI is currently generating a response
export function isAIBusy(config) {

    const selectors = [

        ...(config.busySelectors || []),

        'button[aria-label="Stop generating" i]',

        'button[aria-label="Stop response" i]',

        'button[aria-label="Stop generation" i]',

        'button[aria-label="Stop streaming" i]'

    ];

    return selectors.some(selector =>

        [...document.querySelectorAll(selector)]
            .some(isVisible)

    );

}


// Protect recognizable attachment-only drafts
export function hasAttachmentDraft(editor) {

    // Detect embedded non-text content
    if (
        editor.querySelector(
            'img, [data-attachment-id], [contenteditable="false"]'
        )
    ) {

        return true;

    }

    for (const scope of getEditorScopes(editor)) {

        const containers = [
            ...scope.querySelectorAll(
                "[data-composer-attachments]"
            )
        ];

        if (
            containers.some(container =>
                container.children.length > 0
            )
        ) {

            return true;

        }

        const buttons = [
            ...scope.querySelectorAll(
                'button[aria-label], button[title]'
            )
        ];

        const attachmentExists = buttons.some(button => {

            const label = normalize(
                button.getAttribute("aria-label") ||
                button.getAttribute("title")
            );

            return (

                isVisible(button) &&

                /\b(remove|clear|delete)\b/.test(label) &&

                /\b(attachment|file|image)\b/.test(label)

            );

        });

        if (attachmentExists) {
            return true;
        }

    }

    return false;

}


// Wait for DOM changes instead of continuously scanning
export function waitForDOM(
    condition,
    timeout = 10000,
    errorMessage = "Required website element not found"
) {

    return new Promise((resolve, reject) => {

        let completed = false;

        let observer;

        let timeoutId;

        let fallbackInterval;

        let scheduledCheck;


        function finish(error, result) {

            if (completed) {
                return;
            }

            completed = true;

            observer?.disconnect();

            clearTimeout(timeoutId);

            clearTimeout(scheduledCheck);

            clearInterval(fallbackInterval);

            if (error) {

                reject(error);

            } else {

                resolve(result);

            }

        }


        function check() {

            if (completed) {
                return;
            }

            try {

                const result = condition();

                if (result) {

                    finish(null, result);

                }

            } catch (error) {

                finish(error);

            }

        }


        // Combine multiple rapid DOM changes into one check
        function scheduleCheck() {

            if (
                completed ||
                scheduledCheck != null
            ) {

                return;

            }

            scheduledCheck = setTimeout(() => {

                scheduledCheck = null;

                check();

            }, 60);

        }


        observer = new MutationObserver(
            scheduleCheck
        );

        observer.observe(document.documentElement, {

            childList: true,

            subtree: true,

            attributes: true,

            attributeFilter: [

                "disabled",
                "aria-disabled",
                "aria-hidden",
                "aria-label",
                "contenteditable",
                "class",
                "style",
                "hidden",
                "inert"

            ]

        });


        // Fallback for changes not captured by observer
        fallbackInterval = setInterval(
            check,
            400
        );


        timeoutId = setTimeout(() => {

            finish(new Error(errorMessage));

        }, timeout);


        // Immediate check: no waiting if element exists
        check();

    });

}
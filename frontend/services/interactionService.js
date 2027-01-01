import {
    isVisible
} from "./domDetectorService.js";


// Supported interactive elements
const CLICK_SELECTOR = [

    "button",

    "a[href]",

    '[role="button"]',

    '[role="link"]',

    '[role="switch"]',

    'input[type="button"]',

    'input[type="submit"]',

    "summary"

].join(", ");


// Common alternative names
const ACTION_ALIASES = {

    login: [
        "login",
        "log in",
        "sign in",
        "signin"
    ],

    signup: [
        "signup",
        "sign up",
        "register",
        "create account"
    ],

    logout: [
        "logout",
        "log out",
        "sign out"
    ],

    next: [
        "next",
        "next page"
    ],

    previous: [
        "previous",
        "previous page",
        "prev"
    ],

    menu: [
        "menu",
        "open menu",
        "navigation menu"
    ],

    search: [
        "search",
        "search button"
    ],

    close: [
        "close",
        "dismiss"
    ],

    submit: [
        "submit",
        "submit form"
    ]

};


// Normalize text for matching
function normalize(value) {

    return String(value || "")

        .replace(/([a-z])([A-Z])/g, "$1 $2")

        .normalize("NFKC")

        .toLowerCase()

        .replace(/[^\p{L}\p{N}\p{M}]+/gu, " ")

        .trim();

}


// Get common alternative names
function getAliases(target) {

    const normalized = normalize(target);

    for (
        const [key, aliases]
        of Object.entries(ACTION_ALIASES)
    ) {

        if (
            key === normalized ||
            aliases.includes(normalized)
        ) {

            return [
                ...new Set([
                    normalized,
                    key,
                    ...aliases
                ])
            ];

        }

    }

    return [normalized];

}


// Check whether an element can be interacted with
function isAvailable(element) {

    return (

        element instanceof HTMLElement &&

        isVisible(element) &&

        !element.matches(":disabled") &&

        !element.closest(
            '[aria-disabled="true"], [inert]'
        ) &&

        window.getComputedStyle(element)
            .pointerEvents !== "none"

    );

}


// Get the semantic labels of an element
function getLabels(element) {

    const labels = Array.from(
        element.labels || []
    ).map(label => label.textContent);


    const labelledBy = (
        element.getAttribute("aria-labelledby") || ""
    )

        .split(/\s+/)

        .filter(Boolean)

        .map(id =>

            document.getElementById(id)
                ?.textContent || ""

        );


    // Read value only from actual button controls
    const buttonValue = element.matches(
        'input[type="button"], input[type="submit"]'
    )

        ? element.value

        : "";


    // Avoid reading the entire content of large containers
    const visibleText =

        element.matches(CLICK_SELECTOR)

            ? (element.innerText || "").slice(0, 150)

            : "";


    return [

        ...labelledBy,

        element.getAttribute("aria-label"),

        ...labels,

        visibleText,

        buttonValue,

        element.getAttribute("title"),

        element.getAttribute("placeholder"),

        element.getAttribute("name"),

        element.id,

        element.getAttribute("data-testid")

    ]

        .map(normalize)

        .filter(Boolean);

}


// Get relevance score
function scoreElement(element, target) {

    const aliases = getAliases(target);

    const labels = getLabels(element);

    let score = 0;


    for (const alias of aliases) {

        if (!alias) {
            continue;
        }

        for (const label of labels) {

            // Exact semantic match
            if (label === alias) {

                score = Math.max(score, 100);

            }


            // Complete word or phrase match
            else if (

                ` ${label} `.includes(
                    ` ${alias} `
                )

            ) {

                score = Math.max(score, 70);

            }

        }

    }

    return score;

}


// Find the best matching interactive element
function findTarget(selector, target) {

    if (!normalize(target)) {

        throw new Error(
            "Element name is required"
        );

    }


    const candidates = [

        ...document.querySelectorAll(selector)

    ]

        .filter(isAvailable)

        // Avoid duplicate nested button roles
        .filter(element => {

            const parent = element.parentElement;

            return !parent?.closest(selector);

        })

        .map(element => ({

            element,

            score: scoreElement(
                element,
                target
            )

        }))

        .filter(item => item.score >= 70)

        .sort((a, b) => b.score - a.score);


    if (candidates.length === 0) {

        throw new Error(
            `Could not find: ${target}`
        );

    }


    const best = candidates[0];

    const second = candidates[1];


    // Never randomly choose between similar elements
    if (

        second &&

        best.score - second.score < 20

    ) {

        throw new Error(
            `Multiple matching elements found for ${target}`
        );

    }


    return best.element;

}


// Get a readable element name for confirmation
function getDisplayName(element, fallback) {

    return (

        element.getAttribute("aria-label") ||

        element.innerText?.trim() ||

        element.getAttribute("title") ||

        element.getAttribute("name") ||

        fallback

    ).slice(0, 120);

}


// Confirm actions that may have side effects
function confirmAction(message) {

    const accepted = window.confirm(

        `ULTRON AI\n\n${message}\n\n` +

        `Website: ${location.origin}\n\n` +

        "Do you want to continue?"

    );


    if (!accepted) {

        throw new Error(
            "Action cancelled or confirmation unavailable"
        );

    }

}


// Prevent unsafe navigation schemes
function validateLink(element) {

    if (
        element instanceof HTMLAnchorElement
    ) {

        const url = new URL(
            element.href,
            location.href
        );

        if (

            !["http:", "https:"]
                .includes(url.protocol) ||

            url.username ||

            url.password

        ) {

            throw new Error(
                "Unsupported link destination"
            );

        }

    }

}


// ========================================
// PHASE 1: BUTTON AND LINK CLICKING
// ========================================

function clickElement(target, assertTarget) {

    const element = findTarget(
        CLICK_SELECTOR,
        target
    );


    validateLink(element);

    const originalHref =

    element instanceof HTMLAnchorElement

        ? element.href

        : null;


    const label = getDisplayName(
        element,
        target
    );


    // Show the destination when clicking a link
    const destination =

        element instanceof HTMLAnchorElement

            ? `\nDestination: ${element.href}`

            : "";


    // Conservative first implementation:
    // confirm every click, including form submissions
    confirmAction(

        `Click "${label}"?${destination}`

    );


    // Verify the original webpage after confirmation
    assertTarget();


    // Ensure the intended element has not changed
    if (

        !isAvailable(element) ||

        findTarget(CLICK_SELECTOR, target)
            !== element

    ) {

        throw new Error(
            "The target element has changed"
        );

    }


    validateLink(element);


    element.scrollIntoView({

        block: "nearest",

        inline: "nearest",

        behavior: "instant"

    });


    // Click exactly once
    element.click();


    return {

        message:
            `Clicked "${label}"`

    };

}


// ========================================
// PHASE 2: SCROLLING
// ========================================

function scrollPage(target) {

    const direction = normalize(target);

    const distance = Math.round(
        window.innerHeight * 0.8
    );


    switch (direction) {

        case "down":

            window.scrollBy({

                top: distance,

                behavior: "smooth"

            });

            break;


        case "up":

            window.scrollBy({

                top: -distance,

                behavior: "smooth"

            });

            break;


        case "top":

            window.scrollTo({

                top: 0,

                behavior: "smooth"

            });

            break;


        case "bottom":

            window.scrollTo({

                top:
                    document.scrollingElement
                        .scrollHeight,

                behavior: "smooth"

            });

            break;


        default:

            throw new Error(
                "Unsupported scroll direction"
            );

    }


    return {

        message:
            `Scroll ${direction} requested`

    };

}


// ========================================
// PHASE 3: MEDIA CONTROLS
// ========================================


// Find the current video or audio
function getMediaElement() {

    const allMedia = [

        ...document.querySelectorAll(
            "video, audio"
        )

    ].filter(element => element.isConnected);


    const playing = allMedia.filter(

        element =>

            !element.paused &&

            !element.ended

    );


    // Prefer the only currently playing media
    if (playing.length === 1) {

        return playing[0];

    }


    if (playing.length > 1) {

        throw new Error(
            "Multiple media elements are playing"
        );

    }


    const visibleVideos = allMedia.filter(

        element =>

            element instanceof HTMLVideoElement &&

            isVisible(element)

    );


    if (visibleVideos.length === 1) {

        return visibleVideos[0];

    }


    if (allMedia.length === 1) {

        return allMedia[0];

    }


    throw new Error(
        "Could not identify a unique media element"
    );

}


// Control playback
async function controlMedia(target, value) {

    const media = getMediaElement();

    const command = normalize(target);


    switch (command) {

        case "play":

            await media.play();

            return {
                message: "Media playing"
            };


        case "pause":

            media.pause();

            return {
                message: "Media paused"
            };


        case "mute":

            media.muted = true;

            return {
                message: "Media muted"
            };


        case "unmute":

            media.muted = false;

            return {
                message: "Media unmuted"
            };


        case "volume": {

            const volume = Number(value);

            if (

                !value.trim() ||

                !Number.isFinite(volume) ||

                volume < 0 ||

                volume > 100

            ) {

                throw new Error(
                    "Volume must be between 0 and 100"
                );

            }


            media.volume = volume / 100;


            return {

                message:
                    `Volume set to ${volume}%`

            };

        }


        case "speed": {

            const speed = Number(value);

            if (

                !value.trim() ||

                !Number.isFinite(speed) ||

                speed < 0.25 ||

                speed > 4

            ) {

                throw new Error(
                    "Speed must be between 0.25x and 4x"
                );

            }


            media.playbackRate = speed;


            return {

                message:
                    `Playback speed set to ${speed}x`

            };

        }


        default:

            throw new Error(
                "Unsupported media command"
            );

    }

}


// ========================================
// PHASE 4: DROPDOWNS AND CHECKBOXES
// ========================================


// Select a native dropdown option
function selectOption(
    target,
    value,
    assertTarget
) {

    const select = findTarget(
        "select",
        target
    );


    if (select.multiple) {

        throw new Error(
            "Multiple-selection dropdowns are not supported"
        );

    }


    const options = Array.from(select.options)

        .filter(option =>

            !option.disabled &&

            !option.hidden &&

            !option.closest("optgroup[disabled]") &&

            (

                normalize(option.textContent)
                    === normalize(value) ||

                normalize(option.value)
                    === normalize(value)

            )

        );


    if (options.length !== 1) {

        throw new Error(
            "Could not identify a unique dropdown option"
        );

    }


    const option = options[0];

    const originalValue = select.value;


    confirmAction(

        `Select "${option.textContent.trim()}" ` +

        `in "${target}"?`

    );


    assertTarget();


    if (

        !isAvailable(select) ||

        findTarget("select", target) !== select ||

        select.value !== originalValue ||

        !select.contains(option) ||

        option.disabled ||

        option.hidden ||

        option.closest("optgroup[disabled]")

    ) {

        throw new Error(
            "The dropdown has changed"
        );

    }


    // Update using the native value setter
    const setter = Object.getOwnPropertyDescriptor(

        HTMLSelectElement.prototype,

        "value"

    ).set;


    setter.call(
        select,
        option.value
    );


    select.dispatchEvent(

        new Event("input", {
            bubbles: true
        })

    );


    select.dispatchEvent(

        new Event("change", {
            bubbles: true
        })

    );


    if (

        !select.isConnected ||

        select.value !== option.value

    ) {

        throw new Error(
            "Dropdown selection could not be verified"
        );

    }


    return {

        message:
            `Selected ${option.textContent.trim()}`

    };

}


// Check or uncheck a checkbox
function changeCheckbox(
    target,
    checked,
    assertTarget
) {

    const checkbox = findTarget(

        'input[type="checkbox"], input[type="radio"]',

        target

    );


    if (

        checkbox.type === "radio" &&

        !checked

    ) {

        throw new Error(
            "Radio buttons cannot be unchecked directly"
        );

    }


    if (checkbox.checked === checked) {

        return {

            message:
                "The requested state is already active"

        };

    }


    const originalState = checkbox.checked;


    confirmAction(

        `${checked ? "Select" : "Unselect"} "${target}"?`

    );


    assertTarget();


    if (

        !isAvailable(checkbox) ||

        checkbox.checked !== originalState ||

        findTarget(

            'input[type="checkbox"], input[type="radio"]',

            target

        ) !== checkbox

    ) {

        throw new Error(
            "The checkbox has changed"
        );

    }


    checkbox.click();


    if (checkbox.checked !== checked) {

        throw new Error(
            "Checkbox state could not be verified"
        );

    }


    return {

        message:
            `${target} ${checked ? "selected" : "unselected"}`

    };

}


// ========================================
// MAIN INTERACTION FUNCTION
// ========================================

export async function executeInteraction(
    args,
    assertTarget
) {

    const {

        action,

        target,

        value

    } = args;


    // Validate all AI-generated arguments
    if (

        typeof target !== "string" ||

        !normalize(target) ||

        target.length > 200 ||

        typeof value !== "string" ||

        value.length > 500

    ) {

        throw new Error(
            "Invalid interaction arguments"
        );

    }


    assertTarget();


    switch (action) {

        case "click":

            return clickElement(
                target,
                assertTarget
            );


        case "scroll":

            return scrollPage(target);


        case "media":

            return await controlMedia(
                target,
                value
            );


        case "select":

            return selectOption(
                target,
                value,
                assertTarget
            );


        case "check":

            return changeCheckbox(
                target,
                true,
                assertTarget
            );


        case "uncheck":

            return changeCheckbox(
                target,
                false,
                assertTarget
            );


        default:

            throw new Error(
                "Unsupported interaction action"
            );

    }

}
import { relayPTT } from "./offscreenService.js";


// Session configuration
const SESSION_DAYS = 45;

const SESSION_DURATION =
    SESSION_DAYS * 24 * 60 * 60 * 1000;

const SESSION_KEY = "shreyaWakeSession";

const EXPIRY_ALARM = "shreyaSessionExpiry";


// Serialize session operations
let queue = Promise.resolve();

function run(task) {

    const result = queue.then(task);

    queue = result.catch(() => {});

    return result;

}


// Get saved session
export async function getWakeSession() {

    const data = await chrome.storage.local.get(
        SESSION_KEY
    );

    return data[SESSION_KEY] || null;

}


// Check whether session is valid
function isValid(session) {

    return (

        session?.enabled === true &&

        Number.isFinite(session.expiresAt) &&

        Date.now() < session.expiresAt

    );

}


// Remove saved session
async function clearSession() {

    await chrome.storage.local.remove(SESSION_KEY);

    await chrome.alarms.clear(EXPIRY_ALARM);

    return await relayPTT({
        action: "WAKE_DISABLE"
    });

}


// Start a new 45-day session
export function enableWakeSession() {

    return run(async () => {

        const now = Date.now();

        const session = {

            enabled: true,

            createdAt: now,

            expiresAt: now + SESSION_DURATION

        };

        try {

            await chrome.storage.local.set({

                [SESSION_KEY]: session

            });


            await chrome.alarms.create(EXPIRY_ALARM, {

                when: session.expiresAt

            });


            // Enable existing wake-word detector
            return await relayPTT({

                action: "WAKE_ENABLE",

                expiresAt: session.expiresAt

            });

        } catch (error) {

            await clearSession().catch(console.error);

            throw error;

        }

    });

}


// Disable hands-free mode immediately
export function disableWakeSession() {

    return run(clearSession);

}


// Restore session when Chrome opens
export function restoreWakeSession() {

    return run(async () => {

        const session = await getWakeSession();


        if (!isValid(session)) {

            await clearSession();

            return;

        }


        try {

            // Recreate expiration alarm after restart
            await chrome.alarms.create(EXPIRY_ALARM, {

                when: session.expiresAt

            });


            await relayPTT({

                action: "WAKE_ENABLE",

                expiresAt: session.expiresAt

            });


            console.log(
                "Shreya: Saved session restored"
            );

        } catch (error) {

            // Do not keep retrying if microphone
            // permission or local recognition fails
            await clearSession().catch(console.error);

            console.error(
                "Session restoration failed:",
                error.message
            );

        }

    });

}


// Handle automatic session expiry
export function handleSessionExpiry(alarm) {

    if (alarm.name !== EXPIRY_ALARM) {
        return;
    }


    return run(async () => {

        const session = await getWakeSession();

        if (!isValid(session)) {

            await clearSession();

            console.log("Shreya: Session expired");

        } else {

            await chrome.alarms.create(EXPIRY_ALARM, {

                when: session.expiresAt

            });

        }

    });

}
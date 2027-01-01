// Open a website in a new tab
export async function openWebsite(website) {

    // Validate the website argument
    if (
        typeof website !== "string" ||
        !website.trim()
    ) {

        throw new Error("Invalid website");

    }

    let url;

    try {

        url = new URL(website.trim());

    } catch {

        throw new Error("Invalid website URL");

    }


    // Allow ordinary web URLs only
    if (
        url.protocol !== "https:" &&
        url.protocol !== "http:"
    ) {

        throw new Error("Unsupported website protocol");

    }


    // Reject URLs containing embedded credentials
    if (url.username || url.password) {

        throw new Error("Unsafe website URL");

    }


    // Open website in a new tab
    return await chrome.tabs.create({

        url: url.href,

        active: true

    });

}

// Search something on Google
export async function searchGoogle(query) {

    const url =
        `https://www.google.com/search?q=${encodeURIComponent(query)}`;

    return await openWebsite(url);
}


// Search something on YouTube
export async function searchYouTube(query) {

    const url =
        `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`;

    return await openWebsite(url);
}

// Get the currently active tab
export async function getActiveTab() {

    const tabs = await chrome.tabs.query({
        active: true,
        lastFocusedWindow: true
    });

    if (!tabs.length) {
        throw new Error("No active tab found");
    }

    return tabs[0];
}


// Open a new blank tab
export async function openNewTab() {

    const tab = await chrome.tabs.create({});

    return tab.id;
}


// Switch to the previously active tab
export async function switchPreviousTab() {

    const currentTab = await getActiveTab();

    const tabs = await chrome.tabs.query({
        windowId: currentTab.windowId
    });

    // Remove the current tab and sort by last accessed time
    const previousTabs = tabs
        .filter(tab => tab.id !== currentTab.id)
        .sort((a, b) => b.lastAccessed - a.lastAccessed);

    if (!previousTabs.length) {
        throw new Error("No previous tab available");
    }

    await chrome.tabs.update(previousTabs[0].id, {
        active: true
    });

    return previousTabs[0].id;
}


// Switch to the next tab on the right
export async function switchNextTab() {

    const currentTab = await getActiveTab();

    const tabs = await chrome.tabs.query({
        windowId: currentTab.windowId
    });

    const nextIndex =
        (currentTab.index + 1) % tabs.length;

    const nextTab = tabs.find(
        tab => tab.index === nextIndex
    );

    if (!nextTab) {
        throw new Error("No next tab available");
    }

    await chrome.tabs.update(nextTab.id, {
        active: true
    });

    return nextTab.id;
}


// Close the current tab
export async function closeCurrentTab() {

    const tab = await getActiveTab();

    await chrome.tabs.remove(tab.id);

    return "Tab closed";
}


// Refresh the current page
export async function refreshPage() {

    const tab = await getActiveTab();

    await chrome.tabs.reload(tab.id);

    return "Page refreshed";
}


// Go to the previous page
export async function goBack() {

    const tab = await getActiveTab();

    await chrome.tabs.goBack(tab.id);

    return "Navigated back";
}


// Go to the next page
export async function goForward() {

    const tab = await getActiveTab();

    await chrome.tabs.goForward(tab.id);

    return "Navigated forward";
}
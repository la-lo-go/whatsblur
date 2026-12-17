// Shared settings schema for the content script, popup and background worker.
const WB_DEFAULTS = {
    enabled: true,
    blurLevel: 5,
    hoverReveal: true,
    zones: {
        chatList: true,
        messages: true,
        header: true,
        composer: false,
    },
    // Interface elements to remove entirely.
    hide: {
        navRail: false,
        titleBar: false,
        windowsPromo: false,
        welcome: false,
    },
    // Replace the browser tab title and favicon.
    disguise: {
        enabled: false,
        title: 'Notes',
        icon: 'doc',
    },
};

// Generic favicons (no real brand), as SVG data URIs.
const WB_ICONS = (() => {
    const svg = (body) => 'data:image/svg+xml,' + encodeURIComponent(
        `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32">${body}</svg>`);
    return {
        doc: svg('<path d="M7 2h13l7 7v21H7z" fill="#5b7fbf"/><path d="M20 2v7h7z" fill="#a9bde0"/>'
            + '<path d="M11 15h12M11 19h12M11 23h8" stroke="#fff" stroke-width="2"/>'),
        sheet: svg('<path d="M7 2h13l7 7v21H7z" fill="#4f9a6e"/><path d="M20 2v7h7z" fill="#a7d1b8"/>'
            + '<path d="M11 14h12v11H11zM11 19.5h12M17 14v11" fill="none" stroke="#fff" stroke-width="1.8"/>'),
        mail: svg('<rect x="3" y="7" width="26" height="18" fill="#8a8f98"/>'
            + '<path d="M3 7l13 10 13-10" fill="none" stroke="#fff" stroke-width="2.2"/>'),
        calendar: svg('<rect x="4" y="6" width="24" height="22" fill="#fff" stroke="#8a8f98" stroke-width="2"/>'
            + '<rect x="4" y="6" width="24" height="6" fill="#c0564b"/>'
            + '<path d="M10 3v6M22 3v6" stroke="#8a8f98" stroke-width="2"/>'
            + '<path d="M9 16h4v4H9zM15 16h4v4h-4zM21 16h2v4h-2zM9 22h4v3H9z" fill="#8a8f98"/>'),
        folder: svg('<path d="M3 7h10l3 3h13v17H3z" fill="#d6a43a"/><path d="M3 12h26v15H3z" fill="#e8bb55"/>'),
        blank: svg(''),
    };
})();

const WB_BLUR_MIN = 1;
const WB_BLUR_MAX = 10;

function wbMerge(stored) {
    const s = stored || {};
    const merged = {
        ...WB_DEFAULTS,
        ...s,
        zones: { ...WB_DEFAULTS.zones, ...(s.zones || {}) },
        hide: { ...WB_DEFAULTS.hide, ...(s.hide || {}) },
        disguise: { ...WB_DEFAULTS.disguise, ...(s.disguise || {}) },
    };
    if (!(merged.disguise.icon in WB_ICONS)) merged.disguise.icon = WB_DEFAULTS.disguise.icon;
    // Clamp so values saved with an older, wider range stay valid.
    const level = Number(merged.blurLevel);
    merged.blurLevel = Number.isFinite(level)
        ? Math.min(WB_BLUR_MAX, Math.max(WB_BLUR_MIN, level))
        : WB_DEFAULTS.blurLevel;
    return merged;
}

// Reads settings, migrating the legacy `blurEnabled` key from v0.1/0.2.
function wbLoad(callback) {
    chrome.storage.local.get(['settings', 'blurEnabled'], ({ settings, blurEnabled }) => {
        const merged = wbMerge(settings);
        if (!settings && typeof blurEnabled === 'boolean') merged.enabled = blurEnabled;
        callback(merged);
    });
}

function wbSave(settings) {
    chrome.storage.local.set({ settings });
}

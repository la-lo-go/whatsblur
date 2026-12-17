// WhatsBlur: blurs parts of WhatsApp Web, revealing each item while hovered.
//
// Uses stable semantic selectors (ids / ARIA roles) instead of WhatsApp's
// obfuscated class names, and plain CSS (:hover) so it keeps working when
// WhatsApp re-renders or virtualizes the lists.
// Depends on scripts/settings.js (loaded first, see manifest.json).

const STYLE_ID = 'whatsblur-style';

// `blur` is what gets the filter, `hover` is what reveals it.
const ZONE_SELECTORS = {
    chatList: { blur: '#pane-side [role="row"]', hover: '#pane-side [role="row"]:hover' },
    // Message rows must NOT get a filter themselves: WhatsApp then lands the
    // chat thousands of px above the latest message when opening it. Blurring
    // the row's content instead keeps the initial scroll position correct.
    messages: { blur: '#main [role="row"] > *', hover: '#main [role="row"]:hover > *' },
    header: { blur: '#main header', hover: '#main header:hover' },
    composer: { blur: '#main footer', hover: '#main footer:hover' },
};

// Interface elements that can be removed. Selectors rely on data-testid
// attributes, so they don't depend on the UI language.
const RAIL = 'header[data-testid="chatlist-header"]:not(:has([data-testid="drawer-title-body"]))';
const HIDE_RULES = {
    // Left icon bar (Chats, Status, Channels, Communities, Meta AI…).
    // Drawers (profile, settings…) are offset by its 64px width, so realign them.
    navRail: `${RAIL} { display: none !important; }
[data-testid="drawer-fullscreen"] { left: 0 !important; width: 100% !important; }
[data-testid="drawer-left"] { margin-left: 0 !important; }`,
    // Top bar of the chat list with the "WhatsApp" wordmark, menu and new-chat button.
    // The search box then sits flush against the top, so give it some room.
    titleBar: `header[data-testid="chatlist-header"]:has([data-testid="drawer-title-body"]) { display: none !important; }
#side { padding-top: 12px !important; }`,
    // "Get WhatsApp for Windows" button under the chat list and card on the welcome screen.
    windowsPromo: `#side > [role="button"],
[data-testid="intro_panel_v2_title_card"] { display: none !important; }`,
    // Whole welcome screen shown when no chat is open.
    welcome: `[data-testid="intro-panel-content"] { display: none !important; }`,
};

function buildHideCss(s) {
    return Object.entries(HIDE_RULES)
        .filter(([key]) => s.hide[key])
        .map(([, css]) => css)
        .join('\n');
}

function buildCss(s) {
    if (!s.enabled) return '';
    return [buildBlurCss(s), buildHideCss(s)].filter(Boolean).join('\n');
}

function buildBlurCss(s) {
    const zones = Object.entries(ZONE_SELECTORS)
        .filter(([zone]) => s.zones[zone])
        .map(([, sel]) => sel);
    if (!zones.length) return '';

    let css = `${zones.map((z) => z.blur).join(',\n')} {
    filter: blur(${Number(s.blurLevel)}px);
    transition: filter 0.15s ease;
}`;
    if (s.hoverReveal) {
        css += `\n${zones.map((z) => z.hover).join(',\n')} {
    filter: none;
}`;
    }
    return css;
}

function apply(settings) {
    let style = document.getElementById(STYLE_ID);
    if (!style) {
        style = document.createElement('style');
        style.id = STYLE_ID;
        (document.head || document.documentElement).appendChild(style);
    }
    style.textContent = buildCss(settings);
}

// ---------- tab disguise (title + favicon) ----------
//
// WhatsApp rewrites the title ("(3) WhatsApp") and favicon whenever unread
// counts change, so watch <head> and re-apply. Whatever WhatsApp writes is
// remembered as the "real" value, to restore it when the disguise is off.

const ICON_ATTR = 'data-whatsblur-real-href';
let disguise = null;          // active disguise settings, or null
let realTitle = document.title;
let appliedTitle = null;      // last title we wrote, to tell it apart from WhatsApp's
let headObserver = null;
const OUR_ICONS = new Set(Object.values(WB_ICONS));

function enforceDisguise() {
    if (!disguise) return;
    const title = disguise.title.trim() || ' ';
    if (document.title !== title) {
        if (document.title !== appliedTitle) realTitle = document.title;
        appliedTitle = title;
        document.title = title;
    }
    const href = WB_ICONS[disguise.icon];
    document.querySelectorAll('link[rel~="icon"]').forEach((link) => {
        const current = link.getAttribute('href');
        if (current !== href) {
            if (!OUR_ICONS.has(current)) link.setAttribute(ICON_ATTR, current);
            link.setAttribute('href', href);
        }
    });
}

function restoreTab() {
    appliedTitle = null;
    document.title = realTitle;
    document.querySelectorAll(`link[${ICON_ATTR}]`).forEach((link) => {
        link.setAttribute('href', link.getAttribute(ICON_ATTR));
        link.removeAttribute(ICON_ATTR);
    });
}

function applyDisguise(s) {
    const wanted = s.enabled && s.disguise.enabled ? s.disguise : null;
    if (!wanted) {
        if (disguise) {
            disguise = null;
            headObserver.disconnect();
            restoreTab();
        }
        return;
    }
    disguise = wanted;
    if (!headObserver) headObserver = new MutationObserver(enforceDisguise);
    headObserver.observe(document.head, {
        subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['href'],
    });
    enforceDisguise();
}

function applyAll(settings) {
    apply(settings);
    applyDisguise(settings);
}

wbLoad(applyAll);

chrome.storage.onChanged.addListener((changes, area) => {
    if (area === 'local' && 'settings' in changes) {
        applyAll(wbMerge(changes.settings.newValue));
    }
});

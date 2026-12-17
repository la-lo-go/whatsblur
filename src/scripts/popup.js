const $ = (sel) => document.querySelector(sel);
const enabledEl = $('#enabled');
const blurEl = $('#blurLevel');
const blurValueEl = $('#blurLevelValue');
const hoverEl = $('#hoverReveal');
const zoneEls = document.querySelectorAll('[data-zone]');
const hideEls = document.querySelectorAll('[data-hide]');
const disguiseEl = $('#disguiseEnabled');
const titleEl = $('#disguiseTitle');
const pickerEl = $('#iconPicker');

let settings = wbMerge();

// ---------- tabs ----------

const TAB_KEY = 'popupTab';
function showTab(name) {
    document.querySelectorAll('[role="tab"]').forEach((t) => {
        t.setAttribute('aria-selected', String(t.dataset.tab === name));
    });
    document.querySelectorAll('.panel').forEach((p) => { p.hidden = p.dataset.panel !== name; });
    localStorage.setItem(TAB_KEY, name);
}
document.querySelectorAll('[role="tab"]').forEach((t) => {
    t.addEventListener('click', () => showTab(t.dataset.tab));
});
showTab(localStorage.getItem(TAB_KEY) || 'blur');

// ---------- icon picker ----------

Object.entries(WB_ICONS).forEach(([name, href]) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'icon-option';
    btn.dataset.icon = name;
    btn.title = name;
    btn.setAttribute('role', 'radio');
    btn.innerHTML = `<img src="${href}" alt="${name}" width="18" height="18">`;
    btn.addEventListener('click', () => update({ disguise: { ...settings.disguise, icon: name } }));
    pickerEl.appendChild(btn);
});

// ---------- render / save ----------

function render() {
    enabledEl.checked = settings.enabled;
    blurEl.value = settings.blurLevel;
    blurValueEl.textContent = `${settings.blurLevel}px`;
    hoverEl.checked = settings.hoverReveal;
    zoneEls.forEach((el) => { el.checked = settings.zones[el.dataset.zone]; });
    hideEls.forEach((el) => { el.checked = settings.hide[el.dataset.hide]; });
    disguiseEl.checked = settings.disguise.enabled;
    if (document.activeElement !== titleEl) titleEl.value = settings.disguise.title;
    pickerEl.querySelectorAll('.icon-option').forEach((b) => {
        b.setAttribute('aria-checked', String(b.dataset.icon === settings.disguise.icon));
    });
    $('#disguiseOptions').classList.toggle('disabled', !settings.disguise.enabled);
    $('#options').classList.toggle('disabled', !settings.enabled);
}

function update(patch) {
    settings = wbMerge({ ...settings, ...patch });
    render();
    wbSave(settings);
}

enabledEl.addEventListener('change', () => update({ enabled: enabledEl.checked }));
blurEl.addEventListener('input', () => update({ blurLevel: Number(blurEl.value) }));
hoverEl.addEventListener('change', () => update({ hoverReveal: hoverEl.checked }));
zoneEls.forEach((el) => el.addEventListener('change', () => {
    update({ zones: { ...settings.zones, [el.dataset.zone]: el.checked } });
}));
hideEls.forEach((el) => el.addEventListener('change', () => {
    update({ hide: { ...settings.hide, [el.dataset.hide]: el.checked } });
}));
disguiseEl.addEventListener('change', () => {
    update({ disguise: { ...settings.disguise, enabled: disguiseEl.checked } });
});
titleEl.addEventListener('input', () => {
    update({ disguise: { ...settings.disguise, title: titleEl.value } });
});
$('#reset').addEventListener('click', () => {
    titleEl.blur();
    update(structuredClone(WB_DEFAULTS));
});

// Show the shortcut the user actually has assigned (it can be changed in
// chrome://extensions/shortcuts).
chrome.commands.getAll((cmds) => {
    const cmd = cmds.find((c) => c.name === 'toggle-blur');
    $('#shortcut').textContent = (cmd && cmd.shortcut) || 'not set';
});

wbLoad((s) => { settings = s; render(); });

importScripts('settings.js');

// Keyboard shortcut (see "commands" in manifest.json) flips the master switch.
chrome.commands.onCommand.addListener((command) => {
    if (command !== 'toggle-blur') return;
    wbLoad((s) => wbSave({ ...s, enabled: !s.enabled }));
});

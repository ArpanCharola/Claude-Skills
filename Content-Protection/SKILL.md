---
name: content-protection
description: Add a deterrent to a website that blocks the right-click menu, copy/select/drag, and the shortcuts for developer tools, view-source and save-page, using one shared script loaded on every page. Use when the user asks to block inspect element, dev tools, right-click, copying, or view source on a site.
---

# Content protection (deterrent only)

Blocks the casual routes to copying or inspecting a site. It is a deterrent, not security: the browser must receive the HTML/CSS/JS, so people can still open DevTools from the browser menu, use `view-source:` in the address bar, or download pages with tools like curl. Say this to the user; never present it as real protection.

The working script is bundled with this skill: `protect.js` (same folder as this file). Copy it; do not rewrite it.

## Steps

1. **Look first.** List every HTML page, including subfolders. Find any existing right-click blocking (for example an inline `contextmenu` + `preventDefault` script) and note where it is. If the site uses a shared layout or template, you only need to edit that.
2. **Add the script.** Copy `protect.js` into the project's JS folder (for example `assets/js/protect.js`).
3. **Load it on every page.**
   - Remove any old inline right-click script found in step 1.
   - Add `<script src="assets/js/protect.js"></script>` before `</body>` on every page, with the correct relative path in subfolders (`../assets/js/protect.js`).
   - Do this with a script, not by hand. Back up the files first, make it safe to run twice, and print how many pages were changed, already had it, or were skipped.
4. **Verify.** Every page references the script and no old inline block remains. Forms (contact, search, login) must still accept typing and pasting.
5. **Report.** Say what was added, then state what it does not stop: DevTools from the browser menu, `view-source:` in the address bar, "Save page as" from the menu, and tools like curl. Warn that it also blocks the developer's own F12 and Ctrl+U while working; to turn it off temporarily, comment out the script tag. Suggest which text (phone, email, address) might be marked `class="allow-copy"`.

## What protect.js does

- Blocks the right-click menu, copy, cut, select and drag, except inside `input, textarea, select, [contenteditable]` and anything with class `allow-copy`.
- Injects CSS: `user-select:none` on `body`, re-enabled for the allowed selectors, and no image dragging.
- Blocks F12, Ctrl/Cmd+Shift+I/J/C/K, Cmd+Option+I/J/C/U, Ctrl/Cmd+U, Ctrl/Cmd+S, and Ctrl/Cmd+A/C/X outside typing fields.

## Do not add

A `debugger` loop, console-clearing loops, or detecting DevTools by window size and blanking the page. They produce false positives and harm real users.

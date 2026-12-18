/* Content protection (deterrent only).
   Blocks the casual routes: right-click menu, copy/cut/select/drag, and the
   common shortcuts for developer tools, view-source and save-page.
   It cannot stop someone who opens DevTools from the browser menu, types
   "view-source:", or downloads the page with a tool: the browser must receive
   the files to display them.
   Typing fields stay normal (contact form etc.). To let visitors copy a piece
   of text (phone, email, address), add class="allow-copy" to its element. */
(function () {
    'use strict';

    var ALLOW = 'input, textarea, select, [contenteditable=""], [contenteditable="true"], .allow-copy';

    function allowed(target) {
        return !!(target && target.closest && target.closest(ALLOW));
    }
    function block(e) {
        e.preventDefault();
        e.stopPropagation();
        return false;
    }

    // No text selection / image dragging, except in typing fields and .allow-copy
    var css = document.createElement('style');
    css.textContent =
        'body{-webkit-user-select:none;-moz-user-select:none;-ms-user-select:none;user-select:none;-webkit-touch-callout:none}' +
        'input,textarea,select,[contenteditable],.allow-copy,.allow-copy *{-webkit-user-select:text;-moz-user-select:text;-ms-user-select:text;user-select:text}' +
        'img{-webkit-user-drag:none;user-drag:none}';
    (document.head || document.documentElement).appendChild(css);

    // Right-click menu
    document.addEventListener('contextmenu', function (e) {
        if (!allowed(e.target)) block(e);
    }, true);

    // Copy, cut, select, drag
    ['copy', 'cut', 'selectstart', 'dragstart'].forEach(function (type) {
        document.addEventListener(type, function (e) {
            if (!allowed(e.target)) block(e);
        }, true);
    });

    // Keyboard shortcuts
    document.addEventListener('keydown', function (e) {
        var ctrl = e.ctrlKey || e.metaKey;
        var code = e.code || '';

        // F12
        if (e.key === 'F12' || e.keyCode === 123) return block(e);

        // Developer tools: Ctrl/Cmd+Shift+I, J, C, K  (Cmd+Option+I, J, C, U on Mac)
        if (ctrl && e.shiftKey && /^Key[IJCK]$/.test(code)) return block(e);
        if (e.metaKey && e.altKey && /^Key[IJCU]$/.test(code)) return block(e);

        // View source / save page: Ctrl+U, Ctrl+S
        if (ctrl && !e.shiftKey && !e.altKey && /^Key[US]$/.test(code)) return block(e);

        // Select all / copy / cut outside typing fields
        if (ctrl && !e.shiftKey && !e.altKey && /^Key[ACX]$/.test(code) && !allowed(e.target)) return block(e);
    }, true);
})();

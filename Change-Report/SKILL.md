---
name: change-report
description: Use when the user types /change-report, or asks "which files and which lines changed", "what did we change", "explain the fixes with file links", or wants a short per-fix summary of uncommitted or recent work.
---

# Change Report

List every fix or change as: what it does in one line, then each file with clickable line links and a one-line note on what changed there.

## Steps

1. Get the real changes. Run `git status --short` and `git diff -U0` (add `git log -p -n <N>` if the user means recent commits). Never write line numbers from memory.
2. Take line numbers from the `@@ -a,b +c,d @@` hunks: the range is `c` to `c+d-1`. For untracked files, the whole file.
3. Group files into fixes (the bug or feature they belong to), not one entry per file. Number the fixes.
4. Write each fix as the format below.

## Format

```
**N. Fix name.** One or two plain sentences: what was wrong, what is true now.
   - [File.tsx:LINE](relative/path/File.tsx#LLINE): lines A–B (short note on what changed there).
```

- File links are markdown links, paths relative to the workspace root, never backticks or HTML.
- Several ranges in one file go on one line, separated by commas, each with its own short note.
- A fix with no code change says so ("No change") and gives the reason.
- Mark new files with "(new file)".

## Rules

- Short: one line per file, no code blocks, no background story.
- Plain words. If a technical term is unavoidable, say what it means in a few words.
- End with one line asking whether to commit, and in how many batches. Commit messages follow the user's rules: 4 to 8 words, one line, no attribution.
- Do not claim something was verified unless it was actually run.

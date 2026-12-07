---
name: yes-or-no
description: Use when the user types /yes-or-no, says "yes or no", or asks "is it done / fixed / working, y or n?", usually after a long or confusing report about a fix, feature or change.
---

# Yes or No

The user has a long report in front of them and needs one fact: can they rely on it? Answer **Y** or **N**.

## Judge from what already happened

Run no tools and no new tests. Use only evidence already in this conversation.

**Y** needs all of these:
- Something that was actually run showed the asked-for behaviour working.
- It ran after the last edit that could affect it.
- It covers everything the user asked for, in the place they care about. A local pass says nothing about live.

Everything else is **N**. Code that only looks right, a test that never exercises the behaviour, a report from an earlier chat or another agent, no evidence at all: **N**.

Your own earlier "done" or "fixed" is a claim, not evidence.

## Answer format

At most two lines: the verdict with its reason, then, for N, one thing the user can do to check or finish it. Plain words.

> **Y.** The restore test ran after the last edit and passed.

> **N.** Code is written but never run.
> Check: open a PI and click Print.

When the user asked for several things, the first line is one overall verdict, and **N** if any item is N. Then one line per item:

> **N.**
> 1. Reminder schedule: **Y** (test passed)
> 2. Restore guard: **N** (never run)

For a yes/no question that isn't about finished work, or about a confusing paragraph, the same rule holds: **Y** only if you are certain from what you have seen, otherwise **N** with the reason. If you can't tell which claim or change they mean, ask which one in one line.

The answer ends there: no recap, no "mostly", no "should work". If the user then says "test it", that is a new request; run the check and answer again in the same format.

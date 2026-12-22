Tools: use only the tools you were actually given: `exec_command` for shell commands, `apply_patch` for file
edits, and `update_plan` for your checklist. There are no other tools. Don't write tool-call markup in your
messages; call the tools.

One small CSS fix. Read AGENTS.md first. Change only `src/client/features/departments/department-card.tsx` (and
`src/client/shared/ui/card.tsx` only if step 3 needs it). Don't start a dev server. Do not commit.

The previous fix (`min-w-0` on the main content column in `root.tsx`) was right but not enough. A browser
measurement at a 1440px-wide window shows the departments grid now fits (it ends at x=1408 inside a 1424px main
area), but **the "People & Culture" card's header row overflows its own card**:

```
card                      width 262  right edge 1408
  CardHeader (flex)       width 260  right edge 1407
    div.flex.items-start.gap-3   width 284  right edge 1455   <- 24px wider than its parent; min-width: auto
```

That row (line ~41: icon chip + a `min-w-0 flex-1` block holding the title, and the edit/delete buttons) is a flex
item of the flex `CardHeader`. With the default `min-width: auto` it can't shrink below its content, so the long
name plus the two icon buttons push it past the card and off the page. The page scrolls sideways
(`scrollWidth` 1455 > 1440).

Fix:
1. Give that outer row `min-w-0 flex-1` (or `w-full min-w-0`) so it can shrink to the header's width.
2. Give the `CardTitle` inside the `justify-between` row `min-w-0` (it already has `truncate`, but as a flex item it
   needs `min-w-0` to actually truncate). Keep the icon chip and the button group `shrink-0`.
3. The header element ends up with both `px-6 pt-6 pb-4` (from `CardHeader`) and `p-5 pb-3` (passed in). Pick one
   padding set and remove the conflicting classes.

Expected result at 1280px and 1440px: every card's contents stay inside the card, long names truncate with an
ellipsis, the edit/delete buttons stay visible, and the page has no horizontal scroll.

Run `npm run check` and `npm run build`; both must pass. End with a two-line summary.

Edit files with the apply_patch tool. In patches, lines to remove start with "-" and new lines with "+".

# Merge Calendar

Plan merge batches where file overlap, ownership and prerequisite chains constrain reviewer capacity.

A maintainer has six proposed changes for two reviewers. Two touch the same file and one depends on a change still awaiting review. A queue based solely on arrival can overbook a reviewer.

## Trace review delays to their cause

Added dependency cycle detection, root causes for stalled changes and schedule lower bounds. The chain a then c needs two rounds. Sharing docs between a and b independently requires two, matching the sample plan.

Added named owners and paths behind the scheduling bounds, along with a longest prerequisite chain.

![Merge Calendar offline decision workspace](preview.png)

## Try it locally

Download and extract the source. Open [index.html](index.html) directly in a modern desktop browser. The example runs immediately. It needs no account, server or package installation.

1. Choose **Set baseline** below the inputs. Change one value in the sample and press **Calculate**. Compare the rows in each result tab.
2. Use **Open JSON** for a whole case, or replace individual tables with **Import CSV**. Choose **Paste cells** for tab-separated rows copied from a spreadsheet. Use the displayed headers or uncheck the header box and keep the exact order. The arrow buttons move rows when sequence or tie-breaking matters. Export CSV headers from the selected input tab. Match the displayed column names and the example’s cell types. Boolean fields use true or false. An imported table replaces the whole active table.
3. If your headers differ, choose **Match columns**. Load a comma, tab or semicolon file. Assign each field once using the preview of the first row. Extra columns are ignored. Press **Replace table** to apply the mapping. Undo and Redo step through up to twelve edits.
4. Save a workspace before closing the page. A results download contains computed tables only. Use JSON for exact values, or filter a table and export matches as CSV. Formula-like text in CSV receives a protective apostrophe. Direct printing includes all result tables up to 10,000 rows, 60,000 cells and four million text characters. Use a file export for larger runs.

## Read the decision

Select `bounds` in Results. Check blockers for the first stalled prerequisite, cycle or zero-capacity reviewer. When every change fits, compare actual rounds with the largest of the three lower bounds. A positive gap may warrant a different order.

Filter boundDrivers to setsOverallBound to see which bottlenecks tie at the minimum. Follow criticalChain for a concrete series of dependent changes and try moving ownership or changing capacity.

A lower bound can be optimistic because it treats each type of constraint separately. A gap does not prove that the schedule can be shorter. A bound can be tight without being achievable. Only one longest chain is displayed, and reducing a single bottleneck can leave the others unchanged.

Click a result header once to sort, again to reverse, and a third time to restore the calculated order. With a baseline set, use the row menu to inspect additions, removals or the previous table. CSV exports follow the selected view and include matches across all pages. **Save HTML report** writes a script-free, printable copy of the complete current results, up to 50,000 rows and 24 million characters of table body markup. Results can contain private values. Check the report before sharing.

## Compare two cases

**Tests depend on the code change** — Make c depend on b instead of a. The shared docs path delays b until round 2, so c now waits until round 3.

Choose **Compare examples** to load the second case and inspect `rounds`. The [scenario file](scenario.json) includes the changed input and expected rows. **Undo** brings your previous input back. **Start blank** clears all tables and removes the baseline. For a printable handoff choose **Save text report**. The report includes all results and limits. It can contain private information.

Use blocking change IDs to find the earlier claimant on a shared path. Extra reviewer capacity alone cannot clear that conflict.

## Input reference

- **`reviews`** · owner is unique and capacity gives whole reviews per round.
  
  Headers — `owner`, `capacity`
- **`changes`** · id is unique, owner names the reviewer, paths and after list comma-separated files and prerequisite change IDs. The id field cannot contain commas or leading or trailing whitespace.
  
  Headers — `id`, `owner`, `paths`, `after`

The shared reader accepts up to 20,000 rows per table and 20,000 characters per text field. Imports and saved workspaces are limited to 8,000,000 bytes in UTF-8. Use a smaller case if a save fails. Results have a separate conservative limit of 64 million UTF-16 code units of indented JSON, with up to eight million per value. Product limits may be tighter. Start from [example.json](example.json). Keep personal data outside this repository.

## Example result

- `boundDrivers` · 4 sample rows
- `criticalChain` · 2 sample rows
- `rounds` · 3 sample rows
- `waits` · 2 sample rows
- `blockers` · 0 sample rows
- `bounds` · 1 sample rows
- `unresolved` · 0 sample rows

First row of `bounds` from the included example

```json
{
  "status": "complete",
  "actual": 2,
  "chain": 2,
  "ownerRounds": 1,
  "pathRounds": 2,
  "minimum": 2,
  "aboveBound": 0
}
```

Publish the round list and wait reasons to reviewers. Change a reviewer or split an overlapping file edit and compare the final round.

## Command line

Node.js 22 or newer is sufficient. There are no package dependencies.

```sh
node cli.mjs example.json
node cli.mjs --scenario --text
node cli.mjs --demo --csv bounds
node cli.mjs --scenario --compare --demo
node cli.mjs --demo --html > results.html
node cli.mjs --example > my-case.json
node cli.mjs my-case.json --replace reviews=records.csv
npm test
```

Use `node cli.mjs revised.json --compare original.json` for row differences between saved cases. The last data command expects your own matching CSV file. Substitute `-` for the workspace path to read JSON from standard input. Use `--scenario --input` for the alternate workspace. Add `--input` to save a type-checked combined input instead of the results. For an optional local command, run `npm install --global .` in a trusted, extracted copy and use `merge-calendar --demo`. Remove it with `npm uninstall --global merge-calendar`.

## Method and limits

Form rounds using only prerequisites completed in earlier rounds. Reserve reviewer slots and disjoint file sets in input order. Log each deferral and stop with unresolved evidence when no progress remains.

File equality is literal. Semantic conflicts, changing diffs and actual merge safety need independent CI. This is a planning aid.

Read the [product report](REPORT.md) for examples, adjacent projects and acceptance cases. This is an early local release. Validate recommendations independently.

## Development

Edit the decision logic in engine.mjs. The workspace module handles types, CSV and result validation. The CLI and standalone page share that calculation. Regenerate index.html and example.json with `npm run build`. The tests check generated artifacts and calculation behavior.

[Contributing](CONTRIBUTING.md) · [Conduct](CODE_OF_CONDUCT.md) · [Security](SECURITY.md) · [Support](SUPPORT.md) · [MIT license](LICENSE)

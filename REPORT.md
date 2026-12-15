# Merge Calendar

Engineering and data · Product report · Version 0.2.0 · 15 December 2026

**Plan merge batches where file overlap, ownership and prerequisite chains constrain reviewer capacity.**

## Who would open it

A maintainer has six proposed changes for two reviewers. Two touch the same file and one depends on a change still awaiting review. A queue based solely on arrival can overbook a reviewer.

## Trace review delays to their cause

When several changes remain unresolved, a reviewer needs to know which constraint to fix first. A stalled item may be blocked by a dependency cycle, an owner with zero capacity or an earlier change that is itself stuck. The wait log can repeat the same symptoms without showing root causes.

Added dependency cycle detection, root causes for stalled changes and schedule lower bounds.

Select `bounds` in **Results**. Check blockers for the first stalled prerequisite, cycle or zero-capacity reviewer. When every change fits, compare actual rounds with the largest of the three lower bounds. A positive gap may warrant a different order.

**Worked example** — The chain a then c needs two rounds. Sharing docs between a and b independently requires two, matching the sample plan.

## Research and comparison

* [GitHub Docs · Managing a merge queue](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/configuring-pull-request-merges/managing-a-merge-queue) — GitHub can validate groups of queued changes together. The scheduling question before entering a queue is which reviews can actually be finished in parallel.

* [GitHub Docs · Code owners](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/customizing-your-repository/about-code-owners) — Changes to owned paths can trigger review requests. An owner’s ability to review is a distinct constraint from file overlap and dependency order.

The original rounds model chooses a valid set in input order. It does not claim optimality. A diagnostic can distinguish permanent blockers from transient scheduling collisions and give a lower bound on the time available for improvement.

## Design and verification for version 0.2

Explain each stalled change by finding dependency cycles and zero-capacity owners. Include a concrete blocker for descendants. For a fully schedulable set compare actual round count with lower bounds from critical depth, reviews per owner and repeated paths.

Use iterative graph traversal to identify strongly connected components, including self-loops. Seed a propagation queue with hard blockers and track an upstream witness. For acyclic work compute longest dependency depth, the maximum round count required by any owner and the number of users of the busiest path. Avoid enumerating every possible dependency chain.

**Check this case** — The example needs two rounds both because a precedes c and because a and b share docs. Add mutual a and b dependencies and c is downstream of a cycle. Give Sam zero capacity and distinguish the owner restriction from the waiting changes.

One path or owner capacity can constrain several changes at the same time. Bounds may be loose. An apparently valid plan still needs real code review, branch policy and CI checks.

**Implementation limits** — A lower bound can be optimistic because it treats each type of constraint separately. A gap does not prove that the schedule can be shorter.

## Follow-up review

Added named owners and paths behind the scheduling bounds, along with a longest prerequisite chain.

Filter boundDrivers to setsOverallBound to see which bottlenecks tie at the minimum. Follow criticalChain for a concrete series of dependent changes and try moving ownership or changing capacity.

**Regression case** — Two owners and two paths tie at two rounds alongside a two-change chain. A cycle suppresses the bound witnesses until the blockers are resolved.

A bound can be tight without being achievable. Only one longest chain is displayed, and reducing a single bottleneck can leave the others unchanged.

## Alternate example · Tests depend on the code change

Make c depend on b instead of a. The shared docs path delays b until round 2, so c now waits until round 3.

Choose **Compare examples** in the app. It sets the built-in example as a baseline, loads the alternate inputs and selects the `rounds` result. Review the changed rows. Use Undo to return to the previous input or Restore example to start over.

**Review tip** — Use blocking change IDs to find the earlier claimant on a shared path. Extra reviewer capacity alone cannot clear that conflict.

## Why build a separate tool

Form review rounds without shared paths or overbooked reviewers and explain each deferral.

Try that task with [mergifyio/mergify](https://github.com/mergifyio/mergify) or your existing workflow as a benchmark. Include preparation time in the comparison. The specific question is whether the resulting decision is useful enough to repeat.

The GitHub screen used two queries. [`merge queue stars:>=1000`](https://github.com/search?type=repositories&q=merge+queue+stars%3A%3E%3D1000) returned 0 of up to 12 leads. [`merge batching stars:1..999`](https://github.com/search?type=repositories&q=merge+batching+stars%3A1..999) returned 5 of up to 5 leads. The counts include unrelated results and may change. The comparison project was selected separately. Similar work may exist elsewhere.

## What to bring

* **`reviews`** — owner is unique and capacity gives whole reviews per round.

* **`changes`** — id is unique, owner names the reviewer, paths and after list comma-separated files and prerequisite change IDs. The id field cannot contain commas or leading or trailing whitespace.

Start with one small case that you can check by hand. Keep identifiers as text where the example uses text, including leading zeroes. Use consistent units throughout a case. Replace sample tables together so that references stay meaningful. Use aliases for personal records. When possible, work on copies with sensitive columns removed.

## How the decision works

Form rounds using only prerequisites completed in earlier rounds. Reserve reviewer slots and disjoint file sets in input order. Log each deferral and stop with unresolved evidence when no progress remains.

## What to do with the result

Publish the round list and wait reasons to reviewers. Change a reviewer or split an overlapping file edit and compare the final round.

Keep a baseline before changing assumptions. Compare the rows affected by a single change and retain the original input with the decision. A reviewer should be able to reproduce the conclusion and point to the records behind it.

## Data reference

Input headers and cell types follow the bundled example.

* **`reviews`** — `owner` (string), `capacity` (number)

* **`changes`** — `id` (string), `owner` (string), `paths` (string), `after` (string)

The counts below compare the original example with the alternate case, in that order. Columns are those observed in the two runs. Other inputs can reveal additional diagnostics.

* **`boundDrivers`** · 4 → 4 rows. `kind`, `name`, `changes`, `perRound`, `rounds`, `setsOverallBound`.

* **`criticalChain`** · 2 → 2 rows. `position`, `change`, `owner`.

* **`rounds`** · 3 → 3 rows. `round`, `id`, `owner`, `paths`.

* **`waits`** · 2 → 3 rows. `round`, `id`, `reason`, `blockingChanges`.

* **`blockers`** · 0 → 0 rows. Empty in both examples.

* **`bounds`** · 1 → 1 rows. `status`, `actual`, `chain`, `ownerRounds`, `pathRounds`, `minimum`, `aboveBound`.

* **`unresolved`** · 0 → 0 rows. Empty in both examples.

## Components and data flow

1. **Workspace.** An offline page opens with editable sample data. The table editor handles adding, duplicating and removing records. Whole-workspace JSON preserves data types and supports a repeatable handoff. Load a table from a matching CSV or paste cells copied from a spreadsheet. Use Match columns to map renamed headers, semicolon exports or tab-delimited data and skip unused columns. When pasting without a header, follow the displayed column order.
2. **Input checks.** The example defines table names, required columns and cell types. A shared validator rejects malformed records before the product rules run. The decision engine applies the domain rules above. Errors must leave the input available for correction.
3. **Calculation.** A standalone JavaScript module consumes the supplied records. It makes no calls to remote services. The same calculation powers the command line and the browser edition so the example can become an automated regression check.
4. **Review.** Output tables retain detail for inspection. Filter the rows to investigate a particular case. Select a result header to sort, reverse or reset its order. Set a baseline and review the added and removed rows before acting. An empty table may mean no matching evidence, so interpret it alongside the other results and the stated limitations.
5. **Handoff.** Save the source workspace separately from the result. JSON preserves the calculated values. A CSV supplies a single result table for a spreadsheet. Direct printing includes all result tables together, up to 10,000 rows, 60,000 cells and four million text characters. Larger cases need a file export. The plain-text and static HTML reports include every current output table with the limitations. HTML export supports up to 50,000 rows and 24 million characters of table body markup. Anyone receiving those files can read their contents.
6. **Recovery.** The browser works in memory. An explicit workspace download provides a checkpoint that survives closing the page. A file must fit within 8 MB in UTF-8. Oversized saves are blocked. Results have a separate conservative budget of 64 million UTF-16 code units for indented JSON, with a limit of eight million per value. Split calculations that exceed it. Store it privately. Edits to the working copy do not change the external source files.

## Boundaries and failure modes

File equality is literal. Semantic conflicts, changing diffs and actual merge safety need independent CI. This is a planning aid.

## Acceptance cases

A prerequisite forces a later round. Two overlapping paths cannot share a round. A cycle stalls explicitly.

Also check a malformed import, compare a repeated run with identical data and verify the saved result independently of screen formatting. Treat the cases above as a test specification. The automated test files define the checks actually run.

Product checks in `engine.test.mjs` include the following cases.

* Overlap and dependency delayed
* Open slot
* Cycle
* Each file clash identifies the scheduled change that occupies the path
* A chain and repeated file both bound the sample to two rounds
* Cycle members and downstream descendants have different repair instructions
* Zero reviewer capacity and self-cycles are detected with a witness
* Name every tied owner and path plus one exact critical prerequisite chain
* List references cannot silently select another changes identifier

## Pilot before broader release

Replay a day of reviews and compare predicted waits against observed overlapping work.

Record setup time as well as time spent interpreting results. Ask a second person to work from the export without coaching. If the incumbent catches the same issues faster or the preparation cost exceeds the benefit, revisit the workflow before promotion. No pilot, adoption figure or future star count is implied.

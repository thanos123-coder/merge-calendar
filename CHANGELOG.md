# Changes

## 0.2.0 · 15 December 2026

Added dependency cycle detection, root causes for stalled changes and schedule lower bounds.

The chain a then c needs two rounds. Sharing docs between a and b independently requires two, matching the sample plan.

Added named owners and paths behind the scheduling bounds, along with a longest prerequisite chain.

Two owners and two paths tie at two rounds alongside a two-change chain. A cycle suppresses the bound witnesses until the blockers are resolved.

Added file column mapping, row-level comparisons, redo, sortable results, static HTML reports and CLI comparisons. The original workspace schema is unchanged.

## 0.1.0 · Initial local edition

Plan merge batches where file overlap, ownership and prerequisite chains constrain reviewer capacity. Includes offline editing, example inputs, CLI, result exports and automated checks.

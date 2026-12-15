function check(ok, msg) {
  if (!ok) throw new Error(msg);
}
function unique(rows, k) {
  let m = new Map();
  for (const r of rows) {
    let id = r[k];
    check((typeof id !== "string" || id.trim()) && !m.has(id), "Blank or duplicate " + k + " " + id);
    m.set(id, r);
  }
  return m;
}
function words(s) {
  return [
    ...new Set(
      s
        .split(",")
        .map((x) => x.trim())
        .filter(Boolean),
    ),
  ];
}
function nat(x, min = 0, max = 1e7) {
  check(
    Number.isSafeInteger(x) && x >= min && x <= max,
    "Expected integer between " + min + " and " + max + ", got " + x,
  );
  return x;
}
function label(a) {
  return a.join(", ");
}
export const example = {
  reviews: [
    { owner: "Sam", capacity: 2 },
    { owner: "Ali", capacity: 1 },
  ],
  changes: [
    { id: "a", owner: "Sam", paths: "docs", after: "" },
    { id: "b", owner: "Ali", paths: "docs,code", after: "" },
    { id: "c", owner: "Sam", paths: "test", after: "a" },
  ],
};
export function analyze({ reviews, changes }) {
  for (const row of changes)
    check(
      row.id === row.id.trim() && !row.id.includes(","),
      "Use changes identifiers without commas or leading and trailing spaces.",
    );
  let people = unique(reviews, "owner"),
    by = unique(changes, "id");
  for (let r of reviews) nat(r.capacity);
  let pending = changes.map((r) => {
    let paths = words(r.paths),
      after = words(r.after);
    check(
      paths.length && people.has(r.owner) && after.every((id) => by.has(id)),
      "Check paths, owner and prerequisites",
    );
    return { ...r, paths, after };
  });
  const graph = new Map(pending.map((r) => [r.id, r]));
  const children = new Map(changes.map((r) => [r.id, []]));
  const pathCount = new Map(),
    ownerCount = new Map();
  for (const r of pending) {
    for (const k of r.after) children.get(k).push(r.id);
    for (const path of r.paths) pathCount.set(path, (pathCount.get(path) || 0) + 1);
    ownerCount.set(r.owner, (ownerCount.get(r.owner) || 0) + 1);
  }
  let done = new Set(),
    rounds = [],
    waits = [],
    round = 1;
  let waitBudget = 10000000;
  while (pending.length) {
    let files = new Map(),
      counts = new Map(),
      ready = [];
    for (let { id, owner, paths, after } of pending) {
      let count = counts.get(owner) || 0,
        needs = after.filter((k) => !done.has(k)),
        clash = paths.filter((k) => files.has(k));
      let reason = needs.length
        ? "needs " + label(needs)
        : clash.length
          ? "same paths " + label(clash)
          : count >= people.get(owner).capacity
            ? "reviewer full"
            : "";
      if (reason) {
        check(waits.length < 100000, "Too many deferrals");
        const blockers = needs.length ? needs : [...new Set(clash.map((path) => files.get(path)))];
        waitBudget -= id.length + reason.length + blockers.reduce((acc, k) => acc + k.length + 2, 0);
        check(waitBudget >= 0, "Deferral details too long. Split the changes.");
        waits.push({ round, id, reason, blockingChanges: label(blockers) });
        continue;
      }
      paths.forEach((p) => files.set(p, id));
      counts.set(owner, count + 1);
      ready.push(id);
      rounds.push({ round, id, owner, paths: label(paths) });
    }
    if (!ready.length) break;
    ready.forEach((id) => done.add(id));
    pending = pending.filter((r) => !done.has(r.id));
    round++;
  }
  // Iterative Kosaraju avoids call-stack limits on long prerequisite chains.
  const visited = new Set(),
    finish = [],
    causes = new Map(),
    queue = [];
  for (const { id } of pending)
    if (!visited.has(id)) {
      const stack = [{ id, pos: 0 }];
      visited.add(id);
      while (stack.length) {
        const top = stack.at(-1),
          list = graph.get(top.id).after;
        if (top.pos === list.length) {
          finish.push(top.id);
          stack.pop();
          continue;
        }
        const next = list[top.pos++];
        if (!done.has(next) && !visited.has(next)) {
          visited.add(next);
          stack.push({ id: next, pos: 0 });
        }
      }
    }
  visited.clear();
  for (const id of finish.reverse())
    if (!visited.has(id)) {
      const component = [id];
      visited.add(id);
      for (const u of component)
        for (const child of children.get(u))
          if (!visited.has(child) && !done.has(child)) {
            visited.add(child);
            component.push(child);
          }
      if (component.length > 1 || graph.get(id).after.includes(id)) {
        for (const u of component) causes.set(u, { reason: "cycle", root: id, via: u });
      }
    }
  for (const r of pending) {
    if (!people.get(r.owner).capacity && !causes.has(r.id))
      causes.set(r.id, { reason: "zero reviewer capacity", root: r.id, via: r.id });
    if (causes.has(r.id)) queue.push(r.id);
  }
  for (const u of queue)
    for (const child of children.get(u))
      if (!causes.has(child)) {
        const parent = causes.get(u);
        causes.set(child, { reason: "blocked prerequisite", root: parent.root, via: u });
        queue.push(child);
      }
  const blockers = pending.map((r) => ({
    id: r.id,
    owner: r.owner,
    ...causes.get(r.id),
    rootIssue: causes.get(causes.get(r.id).root).reason,
    zeroCapacity: people.get(r.owner).capacity === 0,
  }));
  const depth = new Map(),
    parent = new Map();
  let deepest;
  let chain = 0,
    ownerRounds = 0,
    pathRounds = 0;
  for (const { id } of rounds) {
    let d = 1;
    for (const k of graph.get(id).after)
      if (1 + depth.get(k) > d) {
        d = 1 + depth.get(k);
        parent.set(id, k);
      }
    if (d > chain) deepest = id;
    depth.set(id, d);
    chain = Math.max(chain, d);
  }
  for (const [owner, count] of ownerCount)
    if (people.get(owner).capacity)
      ownerRounds = Math.max(ownerRounds, Math.ceil(count / people.get(owner).capacity));
  for (const count of pathCount.values()) pathRounds = Math.max(count, pathRounds);
  const actual = rounds.at(-1)?.round ?? 0,
    minimum = Math.max(chain, ownerRounds, pathRounds);
  const boundDrivers = [],
    criticalChain = [];
  if (!pending.length) {
    function add(kind, name, count, capacity, rounds) {
      boundDrivers.push({
        kind,
        name,
        changes: count,
        perRound: capacity,
        rounds,
        setsOverallBound: rounds === minimum,
      });
    }
    for (const [owner, count] of ownerCount) {
      const capacity = people.get(owner).capacity;
      if (Math.ceil(count / capacity) === ownerRounds) add("reviewer", owner, count, capacity, ownerRounds);
    }
    for (const [path, count] of pathCount) if (count === pathRounds) add("path", path, count, 1, pathRounds);
    for (let id = deepest; id !== undefined; id = parent.get(id))
      criticalChain.push({ position: depth.get(id), change: id, owner: graph.get(id).owner });
    criticalChain.reverse();
    if (chain) add("prerequisites", deepest, chain, 1, chain);
  }
  return {
    boundDrivers,
    criticalChain,
    rounds,
    waits,
    blockers,
    bounds: [
      {
        status: pending.length ? "resolve blockers" : "complete",
        actual: pending.length ? "" : actual,
        chain: pending.length ? "" : chain,
        ownerRounds: pending.length ? "" : ownerRounds,
        pathRounds: pending.length ? "" : pathRounds,
        minimum: pending.length ? "" : minimum,
        aboveBound: pending.length ? "" : actual - minimum,
      },
    ],
    unresolved: pending.map((r) => ({ id: r.id, owner: r.owner })),
  };
}

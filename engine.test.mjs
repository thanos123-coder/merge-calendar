import test from "node:test";
import assert from "node:assert/strict";
import { example, analyze } from "./engine.mjs";
test("overlap and dependency delayed", () => {
  const x = structuredClone(example);
  assert.deepEqual(
    analyze(x).rounds.map((r) => r.round),
    [1, 2, 2],
  );
});
test("open slot", () => {
  const x = structuredClone(example);
  x.changes[1].paths = "other";
  assert.equal(analyze(x).rounds[1].round, 1);
});
test("cycle", () => {
  const x = structuredClone(example);
  x.changes[0].after = "c";
  assert.equal(analyze(x).unresolved.length, 2);
});

test("Each file clash identifies the scheduled change that occupies the path", () => {
  const x = structuredClone(example);
  const y = analyze(x).waits;
  assert.equal(y.find((r) => r.id === "b").blockingChanges, "a");
  x.changes[2].after = "";
  x.changes[2].paths = "code";
  x.changes.push(x.changes.splice(1, 1)[0]);
  const clash = analyze(x).waits.find((r) => r.id === "b");
  assert.equal(clash.blockingChanges, "a, c");
});

test("a chain and repeated file both bound the sample to two rounds", () => {
  const y = analyze(example).bounds[0];
  assert.equal(y.minimum, 2);
  assert.equal(y.pathRounds, 2);
  assert.equal(y.chain, 2);
  assert.equal(y.aboveBound, 0);
});
test("cycle members and downstream descendants have different repair instructions", () => {
  const x = structuredClone(example);
  x.changes[0].after = "b";
  x.changes[1].after = "a";
  const y = analyze(x);
  assert.deepEqual(
    y.blockers.map((r) => r.reason),
    ["cycle", "cycle", "blocked prerequisite"],
  );
  assert.equal(y.blockers[2].rootIssue, "cycle");
  assert.equal(y.bounds[0].minimum, "");
});
test("zero reviewer capacity and self-cycles are detected with a witness", () => {
  const x = structuredClone(example);
  x.reviews[0].capacity = 0;
  x.changes[1].after = "b";
  const y = analyze(x);
  assert.equal(y.blockers[0].reason, "zero reviewer capacity");
  assert.equal(y.blockers[1].reason, "cycle");
  assert.equal(y.blockers[2].zeroCapacity, true);
});

test("name every tied owner and path plus one exact critical prerequisite chain", () => {
  const x = structuredClone(example);
  x.reviews[0].capacity = 1;
  x.changes.push({ id: "d", owner: "Ali", paths: "code", after: "b" });
  const r = analyze(x);
  assert.deepEqual(
    r.boundDrivers.map((v) => v.name),
    ["Sam", "Ali", "docs", "code", "c"],
  );
  assert.ok(r.boundDrivers.every((v) => v.rounds === 2 && v.setsOverallBound));
  assert.deepEqual(
    r.criticalChain.map((v) => v.change),
    ["a", "c"],
  );
  x.changes[0].after = "c";
  assert.deepEqual(analyze(x).boundDrivers, []);
  assert.deepEqual(analyze(x).criticalChain, []);
});

test("list references cannot silently select another changes identifier", () => {
  for (const bad of ["ref ", "ref,part", " ref"]) {
    const x = structuredClone(example);
    x.changes[0].id = bad;
    assert.throws(() => analyze(x), /commas|spaces/);
  }
});

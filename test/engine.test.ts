import { mkdtemp } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import assert from "node:assert/strict";

import { ArtifactGameEngine } from "../src/game/engine.js";
import { SequenceRandomSource } from "../src/game/random.js";
import { JsonGameRepository } from "../src/game/storage.js";

async function createHarness(randomValues: number[]) {
  const directory = await mkdtemp(join(tmpdir(), "artifact-game-"));
  const repository = new JsonGameRepository(join(directory, "state.json"));
  await repository.ready();

  const engine = new ArtifactGameEngine(repository, {
    cooldownSeconds: 120,
    random: new SequenceRandomSource(randomValues),
  });

  return { engine, repository };
}

test("pull awards a unique artifact and persists score", async () => {
  const { engine, repository } = await createHarness([0, 0]);
  const response = await engine.handleMessage({
    userId: "1",
    username: "alice",
    message: "!artifact",
    nowMs: 1_000,
  });

  assert.match(response ?? "", /Off-by-One/);
  assert.match(response ?? "", /\+35 очков/);

  const user = await repository.read((state) => state.users["1"]);
  assert.equal(user?.score, 35);
  assert.equal(user?.inventory["off-by-one"], 1);
});

test("duplicate artifact grants fragments after cooldown", async () => {
  const { engine, repository } = await createHarness([0, 0, 0, 0]);

  await engine.handleMessage({
    userId: "1",
    username: "alice",
    message: "!artifact",
    nowMs: 1_000,
  });

  const duplicate = await engine.handleMessage({
    userId: "1",
    username: "alice",
    message: "!artifact",
    nowMs: 130_000,
  });

  assert.match(duplicate ?? "", /Дубликат/);
  assert.match(duplicate ?? "", /\+4 фрагм/);

  const user = await repository.read((state) => state.users["1"]);
  assert.equal(user?.fragments, 4);
  assert.equal(user?.score, 39);
});

test("leaderboard sorts users by score", async () => {
  const { engine } = await createHarness([0.995, 0, 0, 0]);

  await engine.handleMessage({
    userId: "1",
    username: "alice",
    message: "!artifact",
    nowMs: 1_000,
  });

  await engine.handleMessage({
    userId: "2",
    username: "bob",
    message: "!artifact",
    nowMs: 2_000,
  });

  const leaderboard = await engine.handleMessage({
    userId: "3",
    username: "carol",
    message: "!artifact top",
  });

  assert.match(leaderboard ?? "", /1\) alice 400/);
  assert.match(leaderboard ?? "", /2\) bob 35/);
});

test("pull is written to recent pulls for overlay", async () => {
  const { engine, repository } = await createHarness([0, 0]);

  await engine.handleMessage({
    userId: "1",
    username: "alice",
    message: "!artifact",
    nowMs: 1_000,
  });

  const recentPull = await repository.read((state) => state.recentPulls[0]);
  assert.equal(recentPull?.username, "alice");
  assert.equal(recentPull?.artifactName, "Off-by-One");
  assert.equal(recentPull?.isDuplicate, false);
});

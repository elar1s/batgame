import { createInterface } from "node:readline";

import { loadGameConfig } from "./config.js";
import { ArtifactGameEngine } from "./game/engine.js";
import { JsonGameRepository } from "./game/storage.js";

async function main(): Promise<void> {
  const gameConfig = loadGameConfig();
  const repository = new JsonGameRepository(gameConfig.statePath);
  await repository.ready();

  const engine = new ArtifactGameEngine(repository, {
    cooldownSeconds: gameConfig.cooldownSeconds,
  });

  const readline = createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  console.log("Local simulator is ready.");
  console.log('Input format: "alice !artifact" or just "!artifact" for default user.');
  console.log('Exit with "exit".');

  for await (const line of readline) {
    const shouldExit = await handleLine(engine, line);
    if (shouldExit) {
      readline.close();
      break;
    }
  }

  async function handleLine(
    gameEngine: ArtifactGameEngine,
    line: string,
  ): Promise<boolean> {
    const trimmed = line.trim();
    if (!trimmed) {
      return false;
    }

    if (trimmed === "exit") {
      return true;
    }

    const parsed = parseSimulatorLine(trimmed);
    const response = await gameEngine.handleMessage(parsed);
    console.log(response ?? "(ignored)");
    return false;
  }
}

function parseSimulatorLine(line: string): {
  userId: string;
  username: string;
  message: string;
} {
  if (line.startsWith("!")) {
    return {
      userId: "sim:viewer",
      username: "viewer",
      message: line,
    };
  }

  const [rawUsername, ...messageParts] = line.split(/\s+/);
  const username = rawUsername?.replace(/^@/, "").toLowerCase() || "viewer";
  const message = messageParts.join(" ") || "!artifact";

  return {
    userId: `sim:${username}`,
    username,
    message,
  };
}

await main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});

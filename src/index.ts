import { loadGameConfig, loadOverlayConfig, loadTwitchConfig } from "./config.js";
import { ArtifactGameEngine } from "./game/engine.js";
import { JsonGameRepository } from "./game/storage.js";
import { TwitchArtifactBot } from "./twitch/bot.js";
import { OverlayServer } from "./ui/server.js";

async function main(): Promise<void> {
  const gameConfig = loadGameConfig();
  const overlayConfig = loadOverlayConfig();
  const twitchConfig = loadTwitchConfig();

  const repository = new JsonGameRepository(gameConfig.statePath);
  await repository.ready();

  const engine = new ArtifactGameEngine(repository, {
    cooldownSeconds: gameConfig.cooldownSeconds,
  });

  const overlayServer = new OverlayServer(gameConfig.statePath, overlayConfig);
  await overlayServer.start();

  const bot = new TwitchArtifactBot(twitchConfig, engine);
  await bot.start();
}

await main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});

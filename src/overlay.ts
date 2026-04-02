import { loadGameConfig, loadOverlayConfig } from "./config.js";
import { OverlayServer } from "./ui/server.js";

async function main(): Promise<void> {
  const gameConfig = loadGameConfig();
  const overlayConfig = loadOverlayConfig();

  const server = new OverlayServer(gameConfig.statePath, overlayConfig);
  await server.start();
}

await main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});


import dotenv from "dotenv";

dotenv.config({ quiet: true });

export interface GameConfig {
  statePath: string;
  cooldownSeconds: number;
}

export interface OverlayConfig {
  host: string;
  port: number;
}

export interface TwitchConfig {
  clientId: string;
  oauthToken: string;
  broadcasterUserId: string;
  botUserId: string;
  wsUrl: string;
}

export function loadGameConfig(): GameConfig {
  return {
    statePath: process.env.GAME_STATE_PATH?.trim() || "data/game-state.json",
    cooldownSeconds: readPositiveInteger("ARTIFACT_COOLDOWN_SECONDS", 120),
  };
}

export function loadOverlayConfig(): OverlayConfig {
  return {
    host: process.env.OVERLAY_HOST?.trim() || "0.0.0.0",
    port: readPositiveInteger("OVERLAY_PORT", 3210),
  };
}

export function loadTwitchConfig(): TwitchConfig {
  return {
    clientId: requireEnv("TWITCH_CLIENT_ID"),
    oauthToken: normalizeToken(requireEnv("TWITCH_OAUTH_TOKEN")),
    broadcasterUserId: requireEnv("TWITCH_BROADCASTER_USER_ID"),
    botUserId: requireEnv("TWITCH_BOT_USER_ID"),
    wsUrl: process.env.TWITCH_WS_URL?.trim() || "wss://eventsub.wss.twitch.tv/ws",
  };
}

function requireEnv(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) {
    throw new Error(`Environment variable ${name} is required.`);
  }

  return value;
}

function readPositiveInteger(name: string, fallback: number): number {
  const raw = process.env[name]?.trim();
  if (!raw) {
    return fallback;
  }

  const parsed = Number.parseInt(raw, 10);
  if (!Number.isFinite(parsed) || parsed <= 0) {
    throw new Error(`Environment variable ${name} must be a positive integer.`);
  }

  return parsed;
}

function normalizeToken(token: string): string {
  return token.replace(/^Bearer\s+/i, "").replace(/^oauth:/i, "");
}

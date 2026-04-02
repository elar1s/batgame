import type { ArtifactGameEngine } from "../game/engine.js";
import type { TwitchConfig } from "../config.js";
import { TwitchApiClient } from "./api.js";

interface EventSubEnvelope {
  metadata?: {
    message_type?: string;
  };
  payload?: {
    session?: {
      id?: string;
      reconnect_url?: string;
    };
    subscription?: {
      type?: string;
      status?: string;
    };
    event?: {
      chatter_user_id?: string;
      chatter_user_login?: string;
      chatter_user_name?: string;
      message?: {
        text?: string;
      };
    };
  };
}

export class TwitchArtifactBot {
  private socket: WebSocket | null = null;
  private reconnectTimer: NodeJS.Timeout | null = null;
  private subscriptionActive = false;

  constructor(
    private readonly config: TwitchConfig,
    private readonly engine: ArtifactGameEngine,
    private readonly apiClient = new TwitchApiClient(config),
  ) {}

  async start(): Promise<void> {
    if (typeof WebSocket === "undefined") {
      throw new Error("This Node.js runtime does not expose a global WebSocket implementation.");
    }

    const validation = await this.apiClient.validateToken();
    console.log(
      `Validated token for Twitch login "${validation.login}" with scopes: ${validation.scopes.join(", ")}`,
    );

    if (validation.user_id !== this.config.botUserId) {
      console.warn(
        `Configured TWITCH_BOT_USER_ID=${this.config.botUserId}, but token belongs to user ${validation.user_id}.`,
      );
    }

    await this.connect(this.config.wsUrl);
  }

  private async connect(url: string): Promise<void> {
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }

    if (this.socket) {
      this.socket.close();
    }

    console.log(`Connecting to Twitch EventSub WebSocket: ${url}`);
    const socket = new WebSocket(url);
    this.socket = socket;

    socket.addEventListener("open", () => {
      console.log("Twitch EventSub socket opened.");
    });

    socket.addEventListener("message", (event) => {
      void this.handleSocketMessage(event);
    });

    socket.addEventListener("close", (event) => {
      console.log(`Twitch EventSub socket closed (${event.code}).`);
      this.scheduleReconnect();
    });

    socket.addEventListener("error", () => {
      console.warn("Twitch EventSub socket emitted an error.");
    });
  }

  private async handleSocketMessage(event: MessageEvent): Promise<void> {
    const envelope = JSON.parse(String(event.data)) as EventSubEnvelope;
    const messageType = envelope.metadata?.message_type;

    switch (messageType) {
      case "session_welcome": {
        const sessionId = envelope.payload?.session?.id;
        if (!sessionId) {
          throw new Error("Twitch EventSub welcome message did not include a session id.");
        }

        console.log(`Twitch session established: ${sessionId}`);
        if (!this.subscriptionActive) {
          await this.apiClient.createChatMessageSubscription(sessionId);
          this.subscriptionActive = true;
          console.log("Subscribed to channel.chat.message.");
        }
        return;
      }
      case "session_keepalive":
        return;
      case "session_reconnect": {
        const reconnectUrl = envelope.payload?.session?.reconnect_url;
        if (!reconnectUrl) {
          throw new Error("Twitch asked for reconnect without providing reconnect_url.");
        }

        console.log("Twitch requested session reconnect.");
        await this.connect(reconnectUrl);
        return;
      }
      case "notification":
        await this.handleNotification(envelope);
        return;
      case "revocation":
        this.subscriptionActive = false;
        console.warn(
          `Twitch revoked subscription: ${envelope.payload?.subscription?.type ?? "unknown"}.`,
        );
        return;
      default:
        console.log(`Ignoring Twitch EventSub message type: ${messageType ?? "unknown"}`);
    }
  }

  private async handleNotification(envelope: EventSubEnvelope): Promise<void> {
    const subscriptionType = envelope.payload?.subscription?.type;
    if (subscriptionType !== "channel.chat.message") {
      return;
    }

    const event = envelope.payload?.event;
    const chatterUserId = event?.chatter_user_id;
    const chatterLogin = event?.chatter_user_login;
    const chatterName = event?.chatter_user_name ?? chatterLogin;
    const messageText = event?.message?.text?.trim();

    if (!chatterUserId || !chatterLogin || !chatterName || !messageText) {
      return;
    }

    if (chatterUserId === this.config.botUserId) {
      return;
    }

    const response = await this.engine.handleMessage({
      userId: chatterUserId,
      username: chatterLogin,
      message: messageText,
    });

    if (!response) {
      return;
    }

    await this.apiClient.sendChatMessage(response);
  }

  private scheduleReconnect(): void {
    if (this.reconnectTimer) {
      return;
    }

    this.reconnectTimer = setTimeout(() => {
      this.reconnectTimer = null;
      void this.connect(this.config.wsUrl);
    }, 5_000);
  }
}


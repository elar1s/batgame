import type { TwitchConfig } from "../config.js";

interface ValidateTokenResponse {
  client_id: string;
  login: string;
  scopes: string[];
  user_id: string;
}

export class TwitchApiClient {
  constructor(private readonly config: TwitchConfig) {}

  async validateToken(): Promise<ValidateTokenResponse> {
    const response = await fetch("https://id.twitch.tv/oauth2/validate", {
      headers: {
        Authorization: `OAuth ${this.config.oauthToken}`,
      },
    });

    if (!response.ok) {
      throw new Error(`Failed to validate Twitch token (${response.status}).`);
    }

    return (await response.json()) as ValidateTokenResponse;
  }

  async createChatMessageSubscription(sessionId: string): Promise<void> {
    const payload = {
      type: "channel.chat.message",
      version: "1",
      condition: {
        broadcaster_user_id: this.config.broadcasterUserId,
        user_id: this.config.botUserId,
      },
      transport: {
        method: "websocket",
        session_id: sessionId,
      },
    };

    await this.apiRequest("https://api.twitch.tv/helix/eventsub/subscriptions", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  }

  async sendChatMessage(message: string): Promise<void> {
    const payload = {
      broadcaster_id: this.config.broadcasterUserId,
      sender_id: this.config.botUserId,
      message: truncateMessage(message),
    };

    const response = await this.apiRequest("https://api.twitch.tv/helix/chat/messages", {
      method: "POST",
      body: JSON.stringify(payload),
    });

    const body = (await response.json()) as {
      data?: Array<{ is_sent: boolean; drop_reason?: { message: string } }>;
    };

    const result = body.data?.[0];
    if (result && !result.is_sent) {
      throw new Error(`Twitch rejected chat message: ${result.drop_reason?.message ?? "unknown reason"}`);
    }
  }

  private async apiRequest(url: string, init: RequestInit): Promise<Response> {
    const response = await fetch(url, {
      ...init,
      headers: {
        Authorization: `Bearer ${this.config.oauthToken}`,
        "Client-Id": this.config.clientId,
        "Content-Type": "application/json",
        ...(init.headers ?? {}),
      },
    });

    if (!response.ok) {
      const body = await response.text();
      throw new Error(`Twitch API request failed (${response.status}): ${body}`);
    }

    return response;
  }
}

function truncateMessage(message: string): string {
  if (message.length <= 500) {
    return message;
  }

  return `${message.slice(0, 497)}...`;
}


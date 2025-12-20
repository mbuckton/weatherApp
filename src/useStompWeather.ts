import { useEffect, useMemo, useRef, useState } from "react";
import { Client } from "@stomp/stompjs";
import type { IMessage } from "@stomp/stompjs";
import type {WeatherMessage} from "./types/WeatherMessage.ts";

export type ConnectionState = "disconnected" | "connecting" | "connected";

export type WeatherFeedState = {
  connectionState: ConnectionState;
  lastMessage: WeatherMessage | null;
  error: string | null;
  samples: WeatherMessage[];
};

export type WeatherFeedConfig = {
  stompUrl: string;
  topic: string;
  debug: boolean;
  maxSamples: number;
};

function safeParseWeather(body: string): WeatherMessage | null {
  try {
    const trimmedBody = body.trim();

    const decodedOrRaw = trimmedBody.startsWith("{")
        ? trimmedBody
        : atob(trimmedBody);

    const parsed = JSON.parse(decodedOrRaw);
    console.log(`[stomp] ${decodedOrRaw}`);

    if (!parsed || typeof parsed !== "object") {
      console.log(`[error] not object`);
      return null;
    }

    if (typeof parsed.timestamp !== "string") {
      return null;
    }

    return parsed as WeatherMessage;
  }
  catch {
    return null;
  }
}
export function useStompWeather(config: WeatherFeedConfig): WeatherFeedState {
  const [connectionState, setConnectionState] = useState<ConnectionState>("disconnected");
  const [lastMessage, setLastMessage] = useState<WeatherMessage | null>(null);
  const [samples, setSamples] = useState<WeatherMessage[]>([]);
  const [error, setError] = useState<string | null>(null);

  const clientRef = useRef<Client | null>(null);

  const stableConfig = useMemo(
      () => config,
      [config.stompUrl, config.topic, config.debug, config.maxSamples]
  );

  useEffect(() => {
    setConnectionState("connecting");
    setError(null);

    const client = new Client({
      brokerURL: stableConfig.stompUrl,
      reconnectDelay: 3000,
      heartbeatIncoming: 10000,
      heartbeatOutgoing: 10000,
debug: (message: string) => {
    if (stableConfig.debug) {
      console.log(`[stomp] ${message}`);
    }
  }
    });

    client.onConnect = () => {
      setConnectionState("connected");
      setError(null);

      client.subscribe(stableConfig.topic, (message: IMessage) => {
        const parsed = safeParseWeather(message.body);
        if (parsed == null) {
          setError("Received invalid JSON payload");
          return;
        }

        setLastMessage(parsed);
        setSamples((existing) => {
          const next = [...existing, parsed];
          if (next.length > stableConfig.maxSamples) {
            return next.slice(next.length - stableConfig.maxSamples);
          }
          return next;
        });
      });
    };

    client.onWebSocketError = () => {
      setError("WebSocket error (check URL, TLS, origin policy, or server availability)");
      setConnectionState("disconnected");
    };

    client.onStompError = (frame) => {
      setError(`STOMP error: ${frame.headers["message"] ?? "unknown"}`);
      setConnectionState("disconnected");
    };

    client.onDisconnect = () => {
      setConnectionState("disconnected");
    };

    client.activate();
    clientRef.current = client;

    return () => {
      try {
        clientRef.current?.deactivate();
      }
      finally {
        clientRef.current = null;
      }
    };
  }, [stableConfig]);

  return { connectionState, lastMessage, error, samples };
}


export type DashboardConfig = {
  stompUrl: string;
  topic: string;
  debug: boolean;
};

export function loadConfig(): DashboardConfig {
  const params = new URLSearchParams(window.location.search);

  const stompUrl =
      params.get("stompUrl")
      ?? import.meta.env.VITE_STOMP_URL
      ?? "ws://10.140.62.74:8675/stomp";

  const topic =
      params.get("topic")
      ?? import.meta.env.VITE_STOMP_TOPIC
      ?? "/serial/SEN0657/data";

  const debugRaw =
      params.get("debug")
      ?? import.meta.env.VITE_DEBUG
      ?? "false";

  const debug = debugRaw.toLowerCase() === "true";

  // Defensive trim: avoids invisible “why does it not work” whitespace bugs.
  return { stompUrl: stompUrl.trim(), topic: topic.trim(), debug };
}


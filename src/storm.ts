import type {WeatherMessage} from "./types/WeatherMessage.ts";


export type StormAlertLevel = "none" | "rising" | "high" | "warning";

export type StormAlert = {
  level: StormAlertLevel;
  message: string | null;
};

function toPercent(value: number): number {
  // Accept either 0..1 or 0..100
  return value <= 1.0 ? value * 100.0 : value;
}

function findSampleAtOrBefore(
    samples: WeatherMessage[],
    targetTimeMs: number
): WeatherMessage | null {
  for (let index = samples.length - 1; index >= 0; index--) {
    const sample = samples[index];
    const timeMs = Date.parse(sample.timestamp);
    if (!Number.isNaN(timeMs) && timeMs <= targetTimeMs) {
      return sample;
    }
  }
  return null;
}

export function computeStormAlert(samples: WeatherMessage[]): StormAlert {
  if (samples.length === 0) {
    return { level: "none", message: null };
  }

  const latest = samples[samples.length - 1];

  if (latest.stormWarning === true) {
    return { level: "warning", message: "Storm warning" };
  }

  if (latest.stormRisk == null || Number.isNaN(latest.stormRisk)) {
    return { level: "none", message: null };
  }

  const latestRisk = toPercent(latest.stormRisk);
  const latestTimeMs = Date.parse(latest.timestamp);

  if (Number.isNaN(latestTimeMs)) {
    return { level: "none", message: null };
  }

  const fiveMinutesAgoMs = latestTimeMs - (5 * 60 * 1000);
  const reference = findSampleAtOrBefore(samples, fiveMinutesAgoMs);

  const referenceRisk = reference?.stormRisk != null
      ? toPercent(reference.stormRisk)
      : latestRisk;

  const delta = latestRisk - referenceRisk;

  if (latestRisk >= 60) {
    return {
      level: "high",
      message: `Storm risk high (${latestRisk.toFixed(0)}%)`
    };
  }

  if ((referenceRisk < 30 && latestRisk >= 30) || delta >= 15) {
    return {
      level: "rising",
      message: `Storm risk rising (${latestRisk.toFixed(0)}%, +${delta.toFixed(0)}% in ~5 min)`
    };
  }

  return { level: "none", message: null };
}


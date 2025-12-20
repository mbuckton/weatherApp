import { useMemo, useState } from "react";
import { Paper, Stack, ToggleButton, ToggleButtonGroup, Typography } from "@mui/material";
import {
    CartesianGrid,
    Line,
    LineChart,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis
} from "recharts";
import type { WeatherMessage } from "./types/WeatherMessage";


type RangeKey = "15m" | "1h" | "6h" | "24h";

function rangeToMs(range: RangeKey): number {
    switch (range) {
        case "15m":
            return 15 * 60 * 1000;
        case "1h":
            return 60 * 60 * 1000;
        case "6h":
            return 6 * 60 * 60 * 1000;
        case "24h":
            return 24 * 60 * 60 * 1000;
        default:
            return 60 * 60 * 1000;
    }
}

function formatTimeLabel(timestampIso: string): string {
    const date = new Date(timestampIso);
    if (Number.isNaN(date.getTime())) {
        return "";
    }
    return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

function downsample(samples: WeatherMessage[], maxPoints: number): WeatherMessage[] {
    if (samples.length <= maxPoints) {
        return samples;
    }
    const step = Math.ceil(samples.length / maxPoints);
    const result: WeatherMessage[] = [];
    for (let index = 0; index < samples.length; index += step) {
        result.push(samples[index]);
    }
    return result;
}

export function TemperatureChartCard(props: { samples: WeatherMessage[] }) {
    const [range, setRange] = useState<RangeKey>("1h");

    const chartData = useMemo(() => {
        if (props.samples.length === 0) {
            return [];
        }

        const latest = props.samples[props.samples.length - 1];
        const latestTimeMs = Date.parse(latest.timestamp);

        if (Number.isNaN(latestTimeMs)) {
            return [];
        }

        const windowStartMs = latestTimeMs - rangeToMs(range);

        const windowed = props.samples.filter((sample) => {
            const timeMs = Date.parse(sample.timestamp);
            return !Number.isNaN(timeMs) && timeMs >= windowStartMs && timeMs <= latestTimeMs;
        });

        const sampled = downsample(windowed, 600);

        return sampled.map((sample) => ({
            time: formatTimeLabel(sample.timestamp),
            temperature: sample.temperature,
            feelsLike: sample.heatIndex ?? sample.temperature,
            dewPoint: sample.dewPoint
        }));
    }, [props.samples, range]);

    return (
        <Paper elevation={2} sx={{ p: 2, borderRadius: 3, height: "100%" }}>
            <Stack spacing={2}>
                <Stack
                    direction={{ xs: "column", sm: "row" }}
                    spacing={1}
                    alignItems={{ xs: "flex-start", sm: "center" }}
                    justifyContent="space-between"
                >
                    <Typography variant="h6">Temperature</Typography>

                    <ToggleButtonGroup
                        size="small"
                        exclusive
                        value={range}
                        onChange={(_, next) => {
                            if (next) {
                                setRange(next);
                            }
                        }}
                    >
                        <ToggleButton value="15m">15m</ToggleButton>
                        <ToggleButton value="1h">1h</ToggleButton>
                        <ToggleButton value="6h">6h</ToggleButton>
                        <ToggleButton value="24h">24h</ToggleButton>
                    </ToggleButtonGroup>
                </Stack>

                <div style={{ width: "100%", height: 260 }}>
                    <ResponsiveContainer>
                        <LineChart data={chartData} margin={{ top: 10, right: 20, bottom: 0, left: 0 }}>
                            <CartesianGrid strokeDasharray="3 3" />
                            <XAxis dataKey="time" tickMargin={8} minTickGap={24} />
                            <YAxis
                                tickMargin={8}
                                domain={["dataMin - 0.5", "dataMax + 0.5"]}
                                tickFormatter={(value) => `${value.toFixed(1)}`}
                            />
                            <Tooltip
                                formatter={(value, name) => {
                                    if (typeof value !== "number") {
                                        return ["–", String(name)];
                                    }

                                    const label =
                                        name === "temperature"
                                            ? "Temp"
                                            : name === "feelsLike"
                                                ? "Feels like"
                                                : name === "dewPoint"
                                                    ? "Dew point"
                                                    : String(name);

                                    return [`${value.toFixed(1)} °C`, label];
                                }}
                            />
                            <Line type="monotone" dataKey="temperature" dot={false} strokeWidth={2} />
                            <Line type="monotone" dataKey="feelsLike" dot={false} strokeWidth={1} />
                            <Line type="monotone" dataKey="dewPoint" dot={false} strokeWidth={1} />
                        </LineChart>
                    </ResponsiveContainer>
                </div>

                <Typography variant="body2" color="text.secondary">
                    Shows temperature, feels like (heat index), and dew point for the selected window.
                </Typography>
            </Stack>
        </Paper>
    );
}

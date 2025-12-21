import { useMemo, useState } from "react";
import { Paper, Stack, ToggleButton, ToggleButtonGroup, Typography } from "@mui/material";
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { WeatherMessage } from "./types/WeatherMessage";

type RangeKey = "15m" | "1h" | "6h" | "24h";

function rangeToMs(range: RangeKey): number {
    switch (range) {
        case "15m": return 15 * 60 * 1000;
        case "1h": return 60 * 60 * 1000;
        case "6h": return 6 * 60 * 60 * 1000;
        case "24h": return 24 * 60 * 60 * 1000;
    }
}

function formatTime(iso: string): string {
    const d = new Date(iso);
    return Number.isNaN(d.getTime()) ? "" : d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

function downsample<T>(items: T[], maxPoints: number): T[] {
    if (items.length <= maxPoints) {
        return items;
    }
    const step = Math.ceil(items.length / maxPoints);
    const out: T[] = [];
    for (let index = 0; index < items.length; index += step) {
        out.push(items[index]);
    }
    return out;
}

export function PressureMiniChartCard(props: { samples: WeatherMessage[]; compact?: boolean }) {
    const [range, setRange] = useState<RangeKey>("6h");

    const data = useMemo(() => {
        if (props.samples.length === 0) {
            return [];
        }

        const latest = props.samples.at(-1)!;
        const latestTime = Date.parse(latest.timestamp);
        if (Number.isNaN(latestTime)) {
            return [];
        }

        const start = latestTime - rangeToMs(range);
        const windowed = props.samples.filter((s) => {
            const t = Date.parse(s.timestamp);
            return !Number.isNaN(t) && t >= start && t <= latestTime;
        });

        return downsample(windowed, 400).map((s) => ({
            time: formatTime(s.timestamp),
            pressure: s.pressure
        }));
    }, [props.samples, range]);

    return (
        <Paper elevation={2} sx={{ p: 2, borderRadius: 3, height: "100%" }}>
            <Stack spacing={1.5}>
                <Stack direction="row" justifyContent="space-between" alignItems="center">
                    <Typography variant="h6">Pressure</Typography>
                    <ToggleButtonGroup
                        size="small"
                        exclusive
                        value={range}
                        onChange={(_, next) => next && setRange(next)}
                    >
                        <ToggleButton value="15m">15m</ToggleButton>
                        <ToggleButton value="1h">1h</ToggleButton>
                        <ToggleButton value="6h">6h</ToggleButton>
                        <ToggleButton value="24h">24h</ToggleButton>
                    </ToggleButtonGroup>
                </Stack>

                <div style={{ width: "100%", height: props.compact ? 160 : 220 }}>
                    <ResponsiveContainer>
                        <LineChart data={data}>
                            <CartesianGrid strokeDasharray="3 3" />
                            <XAxis dataKey="time" minTickGap={24} />
                            <YAxis
                                domain={["dataMin - 0.5", "dataMax + 0.5"]}
                                tickFormatter={(v) => `${v.toFixed(0)}`}
                            />
                            <Tooltip
                                formatter={(value) =>
                                    typeof value === "number"
                                        ? [`${value.toFixed(1)} hPa`, "Pressure"]
                                        : ["–", "Pressure"]
                                }
                            />
                            <Line type="monotone" dataKey="pressure" dot={false} strokeWidth={2} />
                        </LineChart>
                    </ResponsiveContainer>
                </div>
            </Stack>
        </Paper>
    );
}

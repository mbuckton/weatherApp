
import { useMemo } from "react";
import {
  Alert,
  AppBar,
  Box,
  Chip,
  Grid,
  Container,
  Paper,
  Stack,
  Toolbar,
  Typography
} from "@mui/material";
import CloudIcon from "@mui/icons-material/Cloud";
import BoltIcon from "@mui/icons-material/Bolt";
import WaterDropIcon from "@mui/icons-material/WaterDrop";
import AirIcon from "@mui/icons-material/Air";
import WbSunnyIcon from "@mui/icons-material/WbSunny";

import { loadConfig } from "./config";
import { useStompWeather } from "./useStompWeather";
import type { WeatherMessage } from "./types/WeatherMessage";
import { computeStormAlert } from "./storm";

function formatTimestampIsoToLocal(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return iso;
  }
  return date.toLocaleString();
}

function formatNumber(value: number | undefined, decimals: number): string {
  if (value == null || Number.isNaN(value)) {
    return "-";
  }
  return value.toFixed(decimals);
}

function luxText(lux: number | undefined): string {
  if (lux == null || Number.isNaN(lux)) {
    return "-";
  }
  return lux.toLocaleString();
}

function pickFeelsLike(message: WeatherMessage): number {
  // Use heatIndex if present and meaningful; else fall back to temperature
  if (message.heatIndex != null && !Number.isNaN(message.heatIndex)) {
    return message.heatIndex;
  }
  return message.temperature;
}

function asPercent(risk: number | undefined): string {
  if (risk == null || Number.isNaN(risk)) {
    return "-";
  }
  const percent = risk <= 1.0 ? risk * 100.0 : risk;
  return `${percent.toFixed(0)}%`;
}

function MetricCard(props: { title: string; icon?: React.ReactNode; children: React.ReactNode }) {
  return (
      <Paper elevation={2} sx={{ p: 2, borderRadius: 3, height: "100%" }}>
        <Stack spacing={1}>
          <Stack direction="row" spacing={1} alignItems="center">
            {props.icon}
            <Typography variant="h6">{props.title}</Typography>
          </Stack>
          {props.children}
        </Stack>
      </Paper>
  );
}

export default function App() {
  const config = useMemo(() => loadConfig(), []);
  const feed = useStompWeather({
    stompUrl: config.stompUrl,
    topic: config.topic,
    debug: config.debug,
    maxSamples: 600
  });

  const stormAlert = useMemo(() => computeStormAlert(feed.samples), [feed.samples]);

  const message = feed.lastMessage;

  return (
      <Box sx={{ minHeight: "100vh", bgcolor: "background.default" }}>
        <AppBar position="sticky">
          <Toolbar>
            <CloudIcon sx={{ mr: 1 }} />
            <Typography variant="h6" sx={{ flexGrow: 1 }}>
              Weather
            </Typography>

            <Stack direction="row" spacing={1} alignItems="center">
              <Chip
                  size="small"
                  label={feed.connectionState}
                  color={feed.connectionState === "connected" ? "success" : "warning"}
                  variant="filled"
              />
              <Chip
                  size="small"
                  label={message?.daylightState ?? "—"}
                  icon={<WbSunnyIcon />}
                  variant="outlined"
              />
            </Stack>
          </Toolbar>
        </AppBar>

        <Container maxWidth="lg" sx={{ py: 3 }}>
          <Stack spacing={2}>
            {feed.error != null && (
                <Alert severity="error">
                  {feed.error}
                </Alert>
            )}

            {stormAlert.level !== "none" && (
                <Alert
                    severity={stormAlert.level === "warning" ? "error" : stormAlert.level === "high" ? "warning" : "info"}
                    icon={<BoltIcon />}
                >
                  {stormAlert.message}
                </Alert>
            )}

            {message != null && (
                <Alert severity="info">
                  Last update: {formatTimestampIsoToLocal(message.timestamp)}
                  {message.stormRisk != null ? ` · Storm risk: ${asPercent(message.stormRisk)}` : ""}
                </Alert>
            )}

            {message == null && (
                <Alert severity="warning">
                  Waiting for data on {config.topic}
                </Alert>
            )}

            <Grid component="div"  container spacing={2}>
              <Grid size={{ xs: 12, md: 7 }}>
                <MetricCard title="Now" icon={<CloudIcon />}>
                  <Stack spacing={1}>
                    <Typography variant="h2" sx={{ lineHeight: 1.1 }}>
                      {message ? `${formatNumber(message.temperature, 1)} °C` : "—"}
                    </Typography>

                    <Stack direction="row" spacing={1} flexWrap="wrap">
                      <Chip
                          icon={<WaterDropIcon />}
                          label={message ? `${formatNumber(message.humidity, 1)} %` : "Humidity —"}
                          variant="outlined"
                      />
                      <Chip
                          label={message ? `Feels like ${formatNumber(pickFeelsLike(message), 1)} °C` : "Feels like —"}
                          variant="outlined"
                      />
                      <Chip
                          label={message ? `Dew point ${formatNumber(message.dewPoint, 1)} °C` : "Dew point —"}
                          variant="outlined"
                      />
                      {message?.humidityCategory && (
                          <Chip
                              label={message.humidityCategory}
                              color="primary"
                              variant="filled"
                          />
                      )}
                    </Stack>

                    {message?.dewPointSpread != null && (
                        <Typography variant="body2" color="text.secondary">
                          Dew point spread: {formatNumber(message.dewPointSpread, 1)} °C
                        </Typography>
                    )}
                  </Stack>
                </MetricCard>
              </Grid>
              <Grid size={{ xs: 12, md: 5 }}>
                <Grid container spacing={2}>
                  <Grid size={{ xs: 12 }}>
                    <MetricCard title="Wind" icon={<AirIcon />}>
                      <Stack spacing={1}>
                        <Typography variant="h4">
                          {message ? `${formatNumber(message.windspeed, 1)} m/s` : "—"}
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
                          Gust: {message ? `${formatNumber(message.windGust, 1)} m/s` : "—"}
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
                          Beaufort: {message?.beaufortScale ?? "—"} {message?.beaufortDescription ? `(${message.beaufortDescription})` : ""}
                        </Typography>
                      </Stack>
                    </MetricCard>
                  </Grid>

                  <Grid size={{ xs: 12 }}>
                    <MetricCard title="Light" icon={<WbSunnyIcon />}>
                      <Stack spacing={1}>
                        <Typography variant="h4">
                          {message ? `${luxText(message.lux)} lux` : "—"}
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
                          Daylight: {message?.daylightState ?? "—"}
                        </Typography>
                      </Stack>
                    </MetricCard>
                  </Grid>
                </Grid>
              </Grid>

              <Grid size={{ xs: 12, md:6 }}>
                <MetricCard title="Rain">
                  <Stack spacing={1}>
                    <Typography variant="h4">
                      {message ? `${formatNumber(message.rainfall, 1)} mm` : "—"}
                    </Typography>

                    <Typography variant="body2" color="text.secondary">
                      Rate: {message ? `${formatNumber(message.rainRate ?? 0, 1)} mm/h` : "—"}
                    </Typography>

                    <Stack direction="row" spacing={1} flexWrap="wrap">
                      <Chip
                          label={`1h: ${message ? formatNumber(message.rainLast1Hour ?? 0, 1) : "—"} mm`}
                          variant="outlined"
                      />
                      <Chip
                          label={`24h: ${message ? formatNumber(message.rainLast24Hours ?? 0, 1) : "—"} mm`}
                          variant="outlined"
                      />
                      <Chip
                          label={`10m: ${message ? formatNumber(message.rainLast10Minutes ?? 0, 1) : "—"} mm`}
                          variant="outlined"
                      />
                    </Stack>
                  </Stack>
                </MetricCard>
              </Grid>

              <Grid size={{ xs: 12, md:6 }}>
                <MetricCard title="Pressure">
                  <Stack spacing={1}>
                    <Typography variant="h4">
                      {message ? `${formatNumber(message.pressure, 1)} hPa` : "—"}
                    </Typography>

                    <Typography variant="body2" color="text.secondary">
                      Tendency: {message?.pressureTendency ?? "—"}
                    </Typography>

                    <Stack direction="row" spacing={1} flexWrap="wrap">
                      <Chip
                          label={`1h: ${message ? formatNumber(message.pressureTrendHpaPerHour ?? 0, 1) : "—"} hPa`}
                          variant="outlined"
                      />
                      <Chip
                          label={`3h: ${message ? formatNumber(message.pressureTrendHpaPer3Hours ?? 0, 1) : "—"} hPa`}
                          variant="outlined"
                      />
                    </Stack>
                  </Stack>
                </MetricCard>
              </Grid>

              <Grid size={{ xs: 12}}>
                <MetricCard title="Details (optional)">
                  <Grid container spacing={2}>
                    <Grid size={{ xs: 12, md:4 }}>
                      <Typography variant="body2" color="text.secondary">
                        Vapour pressure: {message ? `${formatNumber(message.vapourPressure, 3)} kPa` : "—"}
                      </Typography>
                      <Typography variant="body2" color="text.secondary">
                        Saturation vapour pressure: {message ? `${formatNumber(message.saturationVapourPressure, 3)} kPa` : "—"}
                      </Typography>
                      <Typography variant="body2" color="text.secondary">
                        Absolute humidity: {message ? `${formatNumber(message.absoluteHumidity, 2)} g/m³` : "—"}
                      </Typography>
                    </Grid>
                    <Grid size={{ xs: 12, md:4 }}>
                      <Typography variant="body2" color="text.secondary">
                        Wind chill: {message ? `${formatNumber(message.windChill, 1)} °C` : "—"}
                      </Typography>
                      <Typography variant="body2" color="text.secondary">
                        Humidex: {message ? formatNumber(message.humidex, 1) : "—"}
                      </Typography>
                      <Typography variant="body2" color="text.secondary">
                        Condensation risk: {message?.condensationRisk ? "Yes" : "No"}
                      </Typography>
                    </Grid>
                    <Grid size={{ xs: 12, md:4 }}>
                      <Typography variant="body2" color="text.secondary">
                        STOMP URL: {config.stompUrl}
                      </Typography>
                      <Typography variant="body2" color="text.secondary">
                        Topic: {config.topic}
                      </Typography>
                    </Grid>
                  </Grid>
                </MetricCard>
              </Grid>
            </Grid>
          </Stack>
        </Container>
      </Box>
  );
}

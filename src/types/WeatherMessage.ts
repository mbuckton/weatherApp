/**
* Normalised weather payload.
* This is the unwrapped `payload` object delivered via STOMP.
* Units follow standard meteorological conventions.
*/
export type WeatherMessage = {

    /** Station pressure */
    pressure: number;                 // hPa

    /** Measurement timestamp (UTC, ISO-8601) */
    timestamp: string;

    /** Incremental rainfall since last reading */
    rainfall: number;                 // mm

    /** Ambient air temperature */
    temperature: number;              // °C

    /** Relative humidity */
    humidity: number;                 // %

    /** Mean wind speed */
    windspeed: number;                // m/s

    /** Peak wind gust */
    windGust: number;                 // m/s

    /** Wind direction (sensor-specific index, if provided) */
    windDirection?: number;

    /** Wind direction in degrees (meteorological) */
    windDirectionAngle?: number;      // degrees (0–360)

    /** Ambient light level */
    lux: number;                      // lux

    /** Dew point temperature */
    dewPoint: number;                 // °C

    /** Difference between air temperature and dew point */
    dewPointSpread: number;           // °C

    /** Heat index (“feels like”) */
    heatIndex: number;                // °C

    /** Humidex value */
    humidex: number;                  // dimensionless

    /** Wind chill temperature */
    windChill: number;                // °C

    /** Saturation vapour pressure */
    saturationVapourPressure: number; // kPa

    /** Actual vapour pressure */
    vapourPressure: number;           // kPa

    /** Absolute humidity */
    absoluteHumidity: number;          // g/m³

    /** Human-readable humidity comfort classification */
    humidityCategory: "Dry" | "Comfortable" | "Humid" | string;

    /** Beaufort scale value */
    beaufortScale: number;             // 0–12

    /** Beaufort description */
    beaufortDescription: string;

    /** Day/night classification */
    daylightState: "Night" | "Day" | "Bright" | string;

    /** Pressure trend over last hour */
    pressureTrendHpaPerHour: number;   // hPa/h

    /** Pressure trend over last 3 hours */
    pressureTrendHpaPer3Hours: number; // hPa/3h

    /** Qualitative pressure tendency */
    pressureTendency: "Rising" | "Falling" | "Steady" | string;

    /** Boolean storm warning flag */
    stormWarning: boolean;

    /** Storm likelihood (0–1 or 0–100, UI normalises) */
    stormRisk: number;

    /** Rain accumulated in last 10 minutes */
    rainLast10Minutes: number;         // mm

    /** Rain accumulated in last hour */
    rainLast1Hour: number;             // mm

    /** Rain accumulated in last 24 hours */
    rainLast24Hours: number;           // mm

    /** Current rain rate */
    rainRate: number;                  // mm/h

    /** Condensation risk flag */
    condensationRisk: boolean;
};

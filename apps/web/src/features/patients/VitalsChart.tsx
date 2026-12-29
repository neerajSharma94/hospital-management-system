import { Box, ToggleButton, ToggleButtonGroup, useColorScheme } from "@mui/material";
import { ChartsReferenceLine } from "@mui/x-charts/ChartsReferenceLine";
import { LineChart } from "@mui/x-charts/LineChart";
import dayjs from "dayjs";
import { useState } from "react";
import type { Measurement } from "../../api/types";
import { buildTicks } from "../../lib/chartTicks";
import { VITAL_RANGES, type VitalKey } from "@hms/shared";

// Categorical slots 1 and 2 of the validated reference palette, stepped per mode.
const SERIES = {
    light: { primary: "#257de0", secondary: "#f47230" },
    dark: { primary: "#338ced", secondary: "#e76624" },
};

interface ReferenceLine {
    y: number;
    label: string;
}

const METRICS: Record<VitalKey, { label: string; unit: string; references: ReferenceLine[] }> = {
    heartRate: {
        label: "Heart rate",
        unit: "bpm",
        references: [
            { y: VITAL_RANGES.heartRate.high, label: `High ${VITAL_RANGES.heartRate.high}` },
            { y: VITAL_RANGES.heartRate.low, label: `Low ${VITAL_RANGES.heartRate.low}` },
        ],
    },
    bloodPressure: {
        label: "Blood pressure",
        unit: "mmHg",
        references: [
            {
                y: VITAL_RANGES.bloodPressure.systolicHigh,
                label: `Systolic high ${VITAL_RANGES.bloodPressure.systolicHigh}`,
            },
        ],
    },
    spo2: {
        label: "SpO₂",
        unit: "%",
        references: [{ y: VITAL_RANGES.spo2.low, label: `Low ${VITAL_RANGES.spo2.low}%` }],
    },
    temperatureC: {
        label: "Temperature",
        unit: "°C",
        references: [{ y: VITAL_RANGES.temperatureC.high, label: `Fever ${VITAL_RANGES.temperatureC.high}°C` }],
    },
};

export function VitalsChart({ measurements }: { measurements: Measurement[] }) {
    const [metric, setMetric] = useState<VitalKey>("heartRate");
    const { mode, systemMode } = useColorScheme();
    const palette = (mode === "system" ? systemMode : mode) === "dark" ? SERIES.dark : SERIES.light;
    const config = METRICS[metric];

    const dates = measurements.map((m) => new Date(m.recordedAt));
    const { ticks, format } = buildTicks(dates);
    const lastIndex = measurements.length - 1;
    const valueFormatter = (value: number | null) => (value === null ? "—" : `${value} ${config.unit}`);

    const series =
        metric === "bloodPressure"
            ? [
                  {
                      data: measurements.map((m) => m.systolic ?? null),
                      label: "Systolic",
                      color: palette.primary,
                      valueFormatter,
                  },
                  {
                      data: measurements.map((m) => m.diastolic ?? null),
                      label: "Diastolic",
                      color: palette.secondary,
                      valueFormatter,
                  },
              ]
            : [
                  {
                      data: measurements.map((m) => m[metric] ?? null),
                      label: config.label,
                      color: palette.primary,
                      valueFormatter,
                  },
              ];

    return (
        <Box>
            <ToggleButtonGroup
                size="small"
                exclusive
                value={metric}
                onChange={(_, value: VitalKey | null) => value && setMetric(value)}
                aria-label="Vital sign to chart"
                sx={{ flexWrap: "wrap", mb: 1 }}
            >
                {(Object.keys(METRICS) as VitalKey[]).map((key) => (
                    <ToggleButton key={key} value={key}>
                        {METRICS[key].label}
                    </ToggleButton>
                ))}
            </ToggleButtonGroup>
            <Box sx={{ height: 320 }} role="img" aria-label={`${config.label} over time`}>
                <LineChart
                    xAxis={[
                        {
                            data: dates,
                            scaleType: "time",
                            tickInterval: ticks,
                            valueFormatter: (date: Date, context) =>
                                context.location === "tooltip"
                                    ? dayjs(date).format("D MMM, h:mm A")
                                    : dayjs(date).format(format),
                        },
                    ]}
                    yAxis={[{ label: config.unit, width: 56 }]}
                    series={series.map((s) => ({
                        ...s,
                        curve: "monotoneX" as const,
                        // Mark only the latest reading with an end dot.
                        showMark: ({ index }: { index: number }) => index === lastIndex,
                        connectNulls: true,
                    }))}
                    grid={{ horizontal: true }}
                    hideLegend={series.length < 2}
                    margin={{ top: 16, right: 24 }}
                    sx={{
                        "& .MuiLineElement-root": { strokeWidth: 2 },
                        "& .MuiMarkElement-root": {
                            r: 5,
                            strokeWidth: 2,
                            stroke: "var(--mui-palette-background-paper)",
                        },
                    }}
                >
                    {config.references.map((ref) => (
                        <ChartsReferenceLine
                            key={ref.label}
                            y={ref.y}
                            label={ref.label}
                            labelAlign="end"
                            lineStyle={{
                                strokeDasharray: "6 4",
                                strokeWidth: 1.5,
                                stroke: "var(--mui-palette-text-secondary)",
                            }}
                            labelStyle={{ fontSize: 12, fill: "var(--mui-palette-text-secondary)" }}
                        />
                    ))}
                </LineChart>
            </Box>
        </Box>
    );
}

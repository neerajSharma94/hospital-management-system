import dayjs from "dayjs";

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;

/**
 * One tick per day (or every few days for long ranges), or every 6 hours when
 * the data spans less than two days, so labels never repeat.
 */
export function buildTicks(dates: Date[]): { ticks: Date[]; format: string } {
    if (dates.length < 2) return { ticks: dates, format: "D MMM, h A" };
    const first = dates[0]!.getTime();
    const last = dates.at(-1)!.getTime();
    const span = last - first;

    if (span <= 2 * DAY) {
        const step = span <= 12 * HOUR ? 2 * HOUR : 6 * HOUR;
        const start = Math.ceil(first / step) * step;
        const ticks: Date[] = [];
        for (let t = start; t <= last; t += step) ticks.push(new Date(t));
        return { ticks, format: "h A" };
    }

    const days = Math.ceil(span / DAY);
    const every = Math.max(1, Math.ceil(days / 8));
    const ticks: Date[] = [];
    for (let day = dayjs(first).add(1, "day").startOf("day"); day.valueOf() <= last; day = day.add(every, "day")) {
        ticks.push(day.toDate());
    }
    return { ticks, format: "D MMM" };
}

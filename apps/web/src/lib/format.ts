import dayjs from "dayjs";
import relativeTime from "dayjs/plugin/relativeTime";

dayjs.extend(relativeTime);

export function ageFromDob(dateOfBirth: string, now = dayjs()): number {
    return now.diff(dayjs(dateOfBirth), "year");
}

export const formatDate = (value: string) => dayjs(value).format("D MMM YYYY");
export const formatDateTime = (value: string) => dayjs(value).format("D MMM YYYY, h:mm A");
export const formatRelative = (value: string) => dayjs(value).fromNow();

export function capitalize(value: string): string {
    return value.charAt(0).toUpperCase() + value.slice(1);
}

export function initials(name: string): string {
    return name
        .split(/\s+/)
        .filter((part) => /^[A-Za-z]/.test(part) && !/^(dr|mr|mrs|ms)\.?$/i.test(part))
        .slice(0, 2)
        .map((part) => part[0]!.toUpperCase())
        .join("");
}

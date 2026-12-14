// Fork: itch.io games at 100% off, listed only (nothing is claimed). itch.io
// offers no list of them, so this reads the one the open-source ItchClaim
// project publishes: https://github.com/Smart123s/ItchClaim
export const ITCH_LIST_URL = "https://itchclaim.tmbpeter.com/api/active.json";
export const ITCH_LIMIT = 40;

export interface ItchGame {
    title: string;
    link: string;
    // Unix seconds.
    endsAt: number;
}

// Only real itch.io pages: the list comes from a third party.
function isItchLink(link: unknown): link is string {
    if (typeof link !== "string") return false;
    try {
        const url = new URL(link);
        return url.protocol === "https:" && url.hostname.endsWith(".itch.io");
    } catch {
        return false;
    }
}

// Claimable games with a sale running now, the most recently started first.
// Null when the answer isn't the expected list.
export function parseItchSales(data: unknown, now: number = Date.now()): ItchGame[] | null {
    if (!Array.isArray(data)) return null;
    const seconds = now / 1000;
    const found: (ItchGame & {startedAt: number})[] = [];
    for (const entry of data) {
        const {name, url, claimable, sales} = (entry ?? {}) as Record<string, unknown>;
        if (claimable !== true || typeof name !== "string" || !isItchLink(url) || !Array.isArray(sales)) continue;
        const sale = (sales as {start?: unknown, end?: unknown}[]).find((s) =>
            typeof s?.start === "number" && typeof s.end === "number" && s.start <= seconds && seconds < s.end);
        if (!sale) continue;
        found.push({title: name, link: url, startedAt: sale.start as number, endsAt: sale.end as number});
    }
    return found
        .sort((a, b) => b.startedAt - a.startedAt)
        .slice(0, ITCH_LIMIT)
        .map(({title, link, endsAt}) => ({title, link, endsAt}));
}

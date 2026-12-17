import {updateStorageItem} from "@/entrypoints/utils/storageQueue.ts";
import {FreeGame} from "@/entrypoints/types/freeGame.ts";
import {Platforms} from "@/entrypoints/enums/platforms.ts";

// Fork: everything the extension has claimed, newest first. Written by the
// background only (one writer, so two claim tabs can't overwrite each other).
export const CLAIMED_HISTORY_KEY = "claimedHistory";
export const MAX_CLAIMED_HISTORY = 2000;

export type ClaimedRecord = {
    title: string;
    platform: string;
    link: string;
    img: string;
    at: string;
};

export function readClaimedHistory(value: unknown): ClaimedRecord[] {
    if (!Array.isArray(value)) return [];
    return value.filter((r): r is ClaimedRecord =>
        !!r && typeof r.title === "string" && typeof r.platform === "string" && typeof r.at === "string");
}

export async function appendClaimed(record: Omit<ClaimedRecord, "at"> & {at?: string}): Promise<void> {
    const title = record.title.trim();
    if (!title) return;
    await updateStorageItem<ClaimedRecord[]>(CLAIMED_HISTORY_KEY, (stored) => {
        const history = readClaimedHistory(stored);
        // The same game on the same store is listed once.
        if (history.some((r) => r.platform === record.platform && r.title === title)) return history;
        return [{...record, title, at: record.at ?? new Date().toISOString()}, ...history].slice(0, MAX_CLAIMED_HISTORY);
    });
}

// The store a claim tab belongs to, from its address.
export function platformFromUrl(url: string | undefined): string {
    let host = "";
    try {
        host = new URL(url ?? "").hostname;
    } catch {
        return "Other";
    }
    if (host.endsWith("epicgames.com")) return Platforms.Epic;
    if (host.endsWith("steampowered.com")) return Platforms.Steam;
    if (host.endsWith("gog.com")) return Platforms.GOG;
    if (host.endsWith("indiegala.com")) return Platforms.IndieGala;
    if (host.includes("amazon.")) return Platforms.PrimeGaming;
    if (host.endsWith("legacygames.com")) return "Legacy Games";
    if (host.endsWith("microsoft.com")) return "Microsoft Store";
    return "Other";
}

function pathOf(link: string): string {
    try {
        const u = new URL(link);
        return `${u.hostname}${u.pathname}`.replace(/\/+$/, "");
    } catch {
        return link;
    }
}

// The listed game a claim tab was on, if any: its title and image are better
// than a page title.
export function findListedGame(url: string | undefined, lists: FreeGame[][]): FreeGame | undefined {
    if (!url) return undefined;
    const target = pathOf(url);
    for (const list of lists) {
        const hit = list.find((g) => g?.link && pathOf(g.link) === target);
        if (hit) return hit;
    }
    return undefined;
}

// A page title without the store's suffix: "Save 100% on X on Steam" -> "X".
export function cleanPageTitle(title: string): string {
    return title
        .replace(/^Save \d+% on /i, "")
        .replace(/ on Steam$/i, "")
        .replace(/\s*[|\-–—]\s*(Epic Games Store|GOG\.COM|IndieGala.*|Prime Gaming|Steam)$/i, "")
        .replace(/^Buy /i, "")
        .trim();
}

// Fork: the whole history as plain text, one game per line, for "Copy all".
export function claimedHistoryText(history: ClaimedRecord[]): string {
    return history
        .map((r) => {
            const when = new Date(r.at);
            const date = Number.isNaN(when.getTime()) ? r.at : when.toLocaleString("pt-BR", {dateStyle: "short", timeStyle: "short"});
            return [date, r.platform, r.title, r.link].filter(Boolean).join(" | ");
        })
        .join("\n");
}

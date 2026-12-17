import {parse} from 'node-html-parser';
import {FreeGame} from "@/entrypoints/types/freeGame.ts";
import {Platforms} from "@/entrypoints/enums/platforms.ts";
import {LoginState, readSteamLoginState} from "@/entrypoints/utils/loginState.ts";

// When a claim tab last tried each listed game, by link (see claimSteamGames).
export const STEAM_CLAIM_ATTEMPTS_KEY = "steamClaimAttempts";

export const STEAM_GAMES_URL =
    "https://store.steampowered.com/search/?sort_by=Price_ASC&maxprice=free&category1=998&specials=1&ndl=1";

// Fork: the read-only "what's popular / newest free to play" menu. Same result
// rows as above, only the ordering differs (Steam's top sellers filter, and
// newest release first).
export type SteamDiscoverKind = "top" | "new";
export const STEAM_DISCOVER_LIMIT = 50;
// A search page holds about 25 games, and owned ones are left out.
export const STEAM_DISCOVER_PAGES = 8;
export function steamDiscoverUrl(kind: SteamDiscoverKind, page: number = 1): string {
    const order = kind === "new" ? "&sort_by=Released_DESC" : "&filter=topsellers";
    return `https://store.steampowered.com/search/?maxprice=free&category1=998&ndl=1${order}&page=${page}`;
}

// Fork: Steam's own results endpoint (what its infinite scroll calls). Unlike
// /search/?page=N it honours the offset, and returns JSON with the rows as HTML.
export function steamDiscoverResultsUrl(kind: SteamDiscoverKind, start: number, count: number): string {
    const order = kind === "new" ? "&sort_by=Released_DESC" : "&filter=topsellers";
    return `https://store.steampowered.com/search/results/?query=&start=${start}&count=${count}&dynamic_data=&maxprice=free&category1=998&ndl=1${order}&infinite=1`;
}

// The endpoint's rows wrapped so parseSteamFreeGames reads them like a page.
export function parseSteamResultsJson(body: string): FreeGame[] | null {
    try {
        const data = JSON.parse(body) as { results_html?: unknown };
        if (typeof data.results_html !== "string") return null;
        return parseSteamFreeGames(`<div id="search_result_container">${data.results_html}</div>`);
    } catch {
        return null;
    }
}

// The service worker has no DOM, so the fetched page is read with the same
// header selectors steam.content.ts uses on a live one.
export function parseSteamLoginState(html: string): LoginState {
  return readSteamLoginState(parse(html));
}

// The search page's result list, present whether or not anything is free.
// Missing means the page changed (or isn't the search page at all).
export function hasSteamResultList(html: string): boolean {
  return parse(html).querySelector('div#search_result_container') !== null;
}

// A search result's link carries a navigation token (?snr=…) that encodes
// its position on the page; the link keys a game's claim attempts, so it's
// kept without the query.
function withoutQuery(link: string): string {
  const url = new URL(link);
  return `${url.origin}${url.pathname}`;
}

// Parses the free-games search page; null when the result container has no rows
// (the page layout changed or the search returned nothing).
export function parseSteamFreeGames(html: string): FreeGame[] | null {
  const root = parse(html);

  const resolveUrl = (u: string) =>
      u ? new URL(u, 'https://store.steampowered.com').toString() : '';

  const container = root.querySelector('div#search_result_container');
  const freeGameNodes = container
      ? container.querySelectorAll('a.search_result_row')
      : [];
  if (freeGameNodes.length === 0) return null;

  const gamesArr: FreeGame[] = [];

  for (const node of freeGameNodes) {
    const href = node.getAttribute('href') ?? '';
    const title = node.querySelector('span.title')?.text?.trim() ?? '';

    const imgEl = node.querySelector('img');
    const imgRaw =
        imgEl?.getAttribute('src')?.trim() ||
        imgEl?.getAttribute('data-src')?.trim() ||
        imgEl?.getAttribute('data-lazy')?.trim() ||
        '';

    if (href && title) {
      gamesArr.push({
        link: withoutQuery(resolveUrl(href)),
        img: imgRaw ? resolveUrl(imgRaw) : '',
        title,
        platform: Platforms.Steam,
      });
    }
    }

  return gamesArr;
}

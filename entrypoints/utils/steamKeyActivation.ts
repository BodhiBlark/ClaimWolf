// Steam's "Activate a Product" page (account/registerkey), confirmed live in
// Nov 2026: ?key= fills the key in, and the page's own RegisterProductKey()
// posts it once the subscriber agreement box is ticked. Success shows
// #receipt_form; a refusal shows a message in #error_display, one per
// purchase result code (texts from Steam's registerkey.js).

import type { PendingReasonKey } from "@/entrypoints/utils/pendingRedemptions.ts";

export const STEAM_ACTIVATION_PAGE = "https://store.steampowered.com/account/registerkey";

export function steamActivationUrl(key: string): string {
  return `${STEAM_ACTIVATION_PAGE}?key=${encodeURIComponent(key)}`;
}

// The page the extension submits and reads itself. Steam's refusal messages
// come from registerkey.js in the page's language, and ERROR_OUTCOMES knows
// them in English. Confirmed live (Nov 2026): ?l=english serves a store page
// in English over a Steam_Language cookie (schinese, tchinese, brazilian,
// spanish, latam, french, vietnamese) and sets no cookie of its own.
export function englishSteamActivationUrl(key: string): string {
  return `${steamActivationUrl(key)}&l=english`;
}

export type SteamKeyOutcome =
    | "activated"
    | "owned"
    | "invalid"
    | "used"
    | "rate-limited"
    | "region"
    | "needs-base-game"
    | "signed-out"
    | "failed";

export type SteamKeyResult = {
  outcome: SteamKeyOutcome;
  products: string[];
  message: string;
};

const ERROR_OUTCOMES: [RegExp, SteamKeyOutcome][] = [
  [/already owns/i, "owned"],
  [/already been activated by a different/i, "used"],
  [/not valid or is not a product code/i, "invalid"],
  [/too many recent activation attempts/i, "rate-limited"],
  [/not available for purchase in this country/i, "region"],
  [/requires ownership of another product/i, "needs-base-game"],
];

export function classifySteamKeyError(message: string): SteamKeyOutcome {
  return ERROR_OUTCOMES.find(([pattern]) => pattern.test(message))?.[1] ?? "failed";
}

function isShown(el: HTMLElement | null): el is HTMLElement {
  return el !== null && el.style.display !== "none";
}

// Null while Steam hasn't answered yet.
export function readSteamKeyResult(doc: Document): SteamKeyResult | null {
  const receipt = doc.getElementById("receipt_form");
  if (isShown(receipt)) {
    const products = Array.from(doc.querySelectorAll(".registerkey_lineitem"))
        .map((item) => (item.textContent ?? "").trim())
        .filter(Boolean);
    return { outcome: "activated", products, message: "" };
  }
  const error = doc.getElementById("error_display");
  const message = (error?.textContent ?? "").trim();
  if (isShown(error) && message) return { outcome: classifySteamKeyError(message), products: [], message };
  return null;
}

export type DoneSteamKeyOutcome = "activated" | "owned";
export type PendingSteamKeyOutcome = Exclude<SteamKeyOutcome, DoneSteamKeyOutcome>;

// Owned already: the game is on the account, which is all the key was for.
export function isSteamKeyDone(outcome: SteamKeyOutcome): outcome is DoneSteamKeyOutcome {
  return outcome === "activated" || outcome === "owned";
}

// Why a key is still pending, as a message key: the popup translates it
// when it shows the pending list.
const OUTCOME_REASON_KEYS: Record<PendingSteamKeyOutcome, PendingReasonKey> = {
  invalid: "pendingReasonSteamInvalid",
  used: "pendingReasonSteamUsed",
  "rate-limited": "pendingReasonSteamRateLimited",
  region: "pendingReasonSteamRegion",
  "needs-base-game": "pendingReasonSteamNeedsBaseGame",
  "signed-out": "pendingReasonSteamSignedOut",
  failed: "pendingReasonSteamFailed",
};

export function pendingReasonKey(outcome: PendingSteamKeyOutcome): PendingReasonKey {
  return OUTCOME_REASON_KEYS[outcome];
}

// Runs in the page's MAIN world via scripting.executeScript (Steam's button
// is a javascript: link, which a content script's click can't run), so it is
// serialised and must stay self-contained.
export function registerKeyInMainWorld(): boolean {
  const agree = document.getElementById("accept_ssa") as HTMLInputElement | null;
  const register = (window as unknown as { RegisterProductKey?: () => void }).RegisterProductKey;
  if (!agree || typeof register !== "function") return false;
  agree.checked = true;
  register();
  return true;
}

// The request the activation page's own RegisterProductKey() makes (seen in
// public reverse-engineering of Steam's store, not yet confirmed from this
// build's live tests): a form POST of the key and the session id. Sending it
// from the background keeps the key off the screen, with no tab. Anything
// unexpected returns null, and the caller falls back to the tab.
export const STEAM_REGISTER_KEY_API = "https://store.steampowered.com/account/ajaxregisterkey/";

// Steam's pages carry the session id as a page variable, not only in a cookie.
export function parseSteamSessionId(html: string): string | null {
  const match = html.match(/g_sessionID\s*=\s*"([^"]+)"/);
  return match ? match[1] : null;
}

const asRecord = (value: unknown): Record<string, unknown> =>
  typeof value === "object" && value !== null ? (value as Record<string, unknown>) : {};

// What the activation endpoint answers, checked at the boundary. Null when the
// shape isn't one this understands, so a changed answer falls back to the tab
// instead of being read as a result.
export function parseRegisterKeyResponse(data: unknown): SteamKeyResult | null {
  const raw = asRecord(data);
  const receipt = asRecord(raw.purchase_receipt_info);
  if (raw.success === 1) {
    const items = Array.isArray(receipt.line_items) ? receipt.line_items : [];
    const products = items
        .map((item) => asRecord(item).line_item_description)
        .filter((name): name is string => typeof name === "string" && name.trim() !== "")
        .map((name) => name.trim());
    return { outcome: "activated", products, message: "" };
  }
  const message = [receipt.ErrorString, receipt.error_string].find(
      (text): text is string => typeof text === "string" && text.trim() !== "",
  )?.trim();
  if (!message) return null;
  return { outcome: classifySteamKeyError(message), products: [], message };
}

// Registers a key without opening a tab. Null means "couldn't tell": the
// caller should use the tab, which is the path that has always worked.
export async function registerSteamKeyDirect(key: string, fetchImpl: typeof fetch): Promise<SteamKeyResult | null> {
  const page = await fetchImpl(englishSteamActivationUrl(key), { credentials: "include" });
  if (!page.ok) return null;
  // page.url is the address after any redirect; empty when unknown.
  if (page.url && new URL(page.url).pathname.startsWith("/login")) {
    return { outcome: "signed-out", products: [], message: "" };
  }
  const sessionId = parseSteamSessionId(await page.text());
  if (!sessionId) return null;

  const response = await fetchImpl(STEAM_REGISTER_KEY_API, {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8" },
    body: new URLSearchParams({ product_key: key, sessionid: sessionId }),
  });
  if (!response.ok) return null;
  return parseRegisterKeyResponse(await response.json().catch(() => null));
}

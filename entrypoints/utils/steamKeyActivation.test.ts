import {describe, expect, it} from "vitest";
import {
    parseRegisterKeyResponse,
    parseSteamSessionId,
    registerSteamKeyDirect,
    STEAM_REGISTER_KEY_API,
} from "@/entrypoints/utils/steamKeyActivation.ts";

describe("parseSteamSessionId", () => {
    it("reads the page's session id variable", () => {
        expect(parseSteamSessionId('<script>var g_sessionID = "abc123";</script>')).toBe("abc123");
    });
    it("is null when the page has none", () => {
        expect(parseSteamSessionId("<html>signed out</html>")).toBeNull();
    });
});

describe("parseRegisterKeyResponse", () => {
    it("reads a success with its product names", () => {
        const result = parseRegisterKeyResponse({
            success: 1,
            purchase_receipt_info: {line_items: [{line_item_description: " Game A "}]},
        });
        expect(result).toEqual({outcome: "activated", products: ["Game A"], message: ""});
    });

    it("classifies a refusal by its message", () => {
        const result = parseRegisterKeyResponse({
            success: 2,
            purchase_receipt_info: {ErrorString: "This Steam account already owns the product(s)"},
        });
        expect(result?.outcome).toBe("owned");
    });

    it("reads an unknown refusal as failed, with its message", () => {
        const result = parseRegisterKeyResponse({
            success: 2,
            purchase_receipt_info: {error_string: "Something new happened"},
        });
        expect(result).toEqual({outcome: "failed", products: [], message: "Something new happened"});
    });

    it("returns null for a shape it doesn't know, so the tab takes over", () => {
        expect(parseRegisterKeyResponse({success: 2})).toBeNull();
        expect(parseRegisterKeyResponse(null)).toBeNull();
        expect(parseRegisterKeyResponse("<html>")).toBeNull();
    });
});

describe("registerSteamKeyDirect", () => {
    const page = (html: string, url = "https://store.steampowered.com/account/registerkey?key=K") =>
        new Response(html, {status: 200, headers: {"Content-Type": "text/html"}}) as Response & {url: string};

    function fakeFetch(responses: Array<() => Response>) {
        const calls: Array<{url: string; init?: RequestInit}> = [];
        const fetchImpl = (async (input: RequestInfo | URL, init?: RequestInit) => {
            calls.push({url: String(input), init});
            const next = responses.shift();
            if (!next) throw new Error("unexpected request");
            return next();
        }) as typeof fetch;
        return {fetchImpl, calls};
    }

    // Response.url is read-only, so a redirect is simulated by defining it.
    const withUrl = (response: Response, url: string) => Object.defineProperty(response, "url", {value: url});

    it("posts the key and session id, and reads the answer", async () => {
        const {fetchImpl, calls} = fakeFetch([
            () => page('<script>g_sessionID = "sess";</script>'),
            () => new Response(JSON.stringify({success: 1, purchase_receipt_info: {line_items: []}}), {status: 200}),
        ]);
        const result = await registerSteamKeyDirect("KEY-1", fetchImpl);
        expect(result?.outcome).toBe("activated");
        expect(calls[1].url).toBe(STEAM_REGISTER_KEY_API);
        expect(calls[1].init?.method).toBe("POST");
        expect(String(calls[1].init?.body)).toBe("product_key=KEY-1&sessionid=sess");
    });

    it("reports signed-out when Steam sends the page to sign-in", async () => {
        const {fetchImpl, calls} = fakeFetch([
            () => withUrl(page("<html>sign in</html>"), "https://store.steampowered.com/login/?redir=x"),
        ]);
        expect(await registerSteamKeyDirect("KEY-2", fetchImpl)).toEqual({outcome: "signed-out", products: [], message: ""});
        expect(calls).toHaveLength(1);
    });

    it("returns null without a session id, so no key is posted", async () => {
        const {fetchImpl, calls} = fakeFetch([() => page("<html>changed</html>")]);
        expect(await registerSteamKeyDirect("KEY-3", fetchImpl)).toBeNull();
        expect(calls).toHaveLength(1);
    });
});

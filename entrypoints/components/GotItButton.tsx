import {useStorageValue} from "@/entrypoints/hooks/useStorage.ts";
import {CLAIMED_HISTORY_KEY, readClaimedHistory} from "@/entrypoints/utils/claimedHistory.ts";
import {t} from "@/entrypoints/utils/i18n.ts";

// Fork: free-to-play and itch.io games aren't claimed by the extension, so the
// user marks the ones they took and they join the history.
function GotItButton({title, platform, link, img}: {title: string; platform: string; link: string; img: string}) {
    const history = readClaimedHistory(useStorageValue<unknown>(CLAIMED_HISTORY_KEY));
    const done = history.some((r) => r.platform === platform && r.title === title);
    return (
        <div className="game-actions">
            <button type="button" className="btn btn-secondary game-action" disabled={done}
                    onClick={() => {
                        browser.runtime.sendMessage({target: "background", action: "addToHistory", data: {title, platform, link, img}})
                            .catch((e: unknown) => console.error("Adding to history failed:", e));
                    }}>
                {t(done ? "historyGotDone" : "historyGot")}
            </button>
        </div>
    );
}

export default GotItButton;

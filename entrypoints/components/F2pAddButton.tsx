import {useState} from "react";
import {useStorageValue} from "@/entrypoints/hooks/useStorage.ts";
import {CLAIMED_HISTORY_KEY, readClaimedHistory} from "@/entrypoints/utils/claimedHistory.ts";
import {t} from "@/entrypoints/utils/i18n.ts";

// Fork: asks the Steam client to install the game, which adds it to the account.
// The background waits for the account to list it, then writes the history.
function F2pAddButton({title, link, img}: {title: string; link: string; img: string}) {
    const history = readClaimedHistory(useStorageValue<unknown>(CLAIMED_HISTORY_KEY));
    const inHistory = history.some((r) => r.platform === "Steam (free-to-play)" && r.title === title);
    const [state, setState] = useState<"idle" | "adding" | "unconfirmed">("idle");

    function add() {
        setState("adding");
        browser.runtime.sendMessage({target: "background", action: "addSteamF2p", data: {title, link, img}})
            .then((answer: {status?: string} | undefined) => setState(answer?.status === "owned" ? "idle" : "unconfirmed"))
            .catch(() => setState("unconfirmed"));
    }

    const label = inHistory ? t("historyGotDone") : state === "adding" ? t("f2pAdding") : state === "unconfirmed" ? t("f2pNotConfirmed") : t("f2pAdd");
    return (
        <div className="game-actions">
            <button type="button" className="btn btn-secondary game-action" disabled={inHistory || state === "adding"} onClick={add}>
                {label}
            </button>
        </div>
    );
}

export default F2pAddButton;

import {useState} from "react";
import {FreeGame} from "@/entrypoints/types/freeGame.ts";
import {Platforms} from "@/entrypoints/enums/platforms.ts";
import GameCard from "@/entrypoints/components/GameCard.tsx";
import {setStorageItem, useStorageValue} from "@/entrypoints/hooks/useStorage.ts";
import {CLAIMED_HISTORY_KEY, claimedHistoryText, readClaimedHistory} from "@/entrypoints/utils/claimedHistory.ts";
import {formatLocale, t} from "@/entrypoints/utils/i18n.ts";

// Fork: the complete claim history as plain lines, with "Copy all" and "Clear".
function HistoryList() {
    const history = readClaimedHistory(useStorageValue<unknown>(CLAIMED_HISTORY_KEY));
    const [copied, setCopied] = useState(false);
    // Clearing asks for a second click, so one slip doesn't erase everything.
    const [confirmClear, setConfirmClear] = useState(false);

    async function copyAll() {
        const text = claimedHistoryText(history);
        try {
            await navigator.clipboard.writeText(text);
        } catch {
            const box = document.createElement("textarea");
            box.value = text;
            document.body.appendChild(box);
            box.select();
            document.execCommand("copy");
            box.remove();
        }
        setCopied(true);
        setTimeout(() => setCopied(false), 2500);
    }

    async function clearAll() {
        if (!confirmClear) {
            setConfirmClear(true);
            setTimeout(() => setConfirmClear(false), 4000);
            return;
        }
        await setStorageItem(CLAIMED_HISTORY_KEY, []);
        setConfirmClear(false);
    }

    if (history.length === 0) {
        return <div className="tab-content"><p className="hint">{t("historyEmpty")}</p></div>;
    }

    return (
        <div className="tab-content">
            <p className="hint">{t("claimedTotal", String(history.length))}</p>
            <footer className="app-footer" style={{marginBottom: 8}}>
                <a href="#" onClick={(e) => { e.preventDefault(); void copyAll(); }}>{copied ? t("claimedCopied") : t("claimedCopyAll")}</a>
                <a href="#" onClick={(e) => { e.preventDefault(); void clearAll(); }}>{confirmClear ? t("claimedClearConfirm") : t("claimedClear")}</a>
            </footer>
            <div className="game-list">
                {history.map((record) => {
                    const when = new Date(record.at).toLocaleString(formatLocale(), {dateStyle: "short", timeStyle: "short"});
                    const game: FreeGame = {
                        title: record.title,
                        platform: record.platform as Platforms,
                        link: record.link,
                        img: record.img,
                        description: t("claimedOn", when),
                    };
                    return <GameCard game={game} key={`${record.platform}|${record.title}|${record.at}`}/>;
                })}
            </div>
        </div>
    );
}

export default HistoryList;

import {useStorageValue} from "@/entrypoints/hooks/useStorage.ts";
import {FreeGame} from "@/entrypoints/types/freeGame.ts";
import {Platforms} from "@/entrypoints/enums/platforms.ts";
import GameCard from "@/entrypoints/components/GameCard.tsx";
import {CLAIMED_HISTORY_KEY, readClaimedHistory} from "@/entrypoints/utils/claimedHistory.ts";
import {formatLocale, t} from "@/entrypoints/utils/i18n.ts";

// Fork: every game the extension has claimed, newest first.
function ClaimedList() {
    const history = readClaimedHistory(useStorageValue<unknown>(CLAIMED_HISTORY_KEY));

    if (history.length === 0) {
        return <div className="tab-content"><p className="hint">{t("claimedEmpty")}</p></div>;
    }

    return (
        <div className="tab-content">
            <p className="hint">{t("claimedTotal", String(history.length))}</p>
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

export default ClaimedList;

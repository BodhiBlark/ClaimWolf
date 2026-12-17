import {useEffect, useState} from "react";
import {useStorageValue} from "@/entrypoints/hooks/useStorage.ts";
import {useOptionalAccess} from "@/entrypoints/hooks/useOptionalAccess.ts";
import type {ItchGame} from "@/entrypoints/utils/itchSales.ts";
import {formatLocale, t} from "@/entrypoints/utils/i18n.ts";
import GotItButton from "@/entrypoints/components/GotItButton.tsx";
import {CardImage} from "@/entrypoints/components/GameCard.tsx";

// Fork: itch.io's 100% off games on the Free Games tab. Each opens its page,
// where the user claims it.
function ItchList() {
    const flag = useStorageValue<boolean>("itchCheck") === true;
    const isOn = useOptionalAccess().isOn("itchCheck", flag);
    // Undefined while loading, null when the list couldn't be read.
    const [games, setGames] = useState<ItchGame[] | null | undefined>(undefined);

    useEffect(() => {
        if (!isOn) return;
        let isCurrent = true;
        setGames(undefined);
        browser.runtime.sendMessage({target: "background", action: "itchSales"})
            .then((result) => { if (isCurrent) setGames(Array.isArray(result) ? result as ItchGame[] : null); })
            .catch(() => { if (isCurrent) setGames(null); });
        return () => { isCurrent = false; };
    }, [isOn]);

    if (!isOn) return null;

    return (
        <section>
            <h2 className="section-heading">{t("itchSection")}</h2>
            {games === undefined && <p className="empty-state">{t("itchLoading")}</p>}
            {games === null && <p className="empty-state">{t("itchError")}</p>}
            {games?.length === 0 && <p className="empty-state">{t("itchEmpty")}</p>}
            {games && games.length > 0 && (
                <div className="game-list">
                    {games.map((game) => (
                        <div className="game-card" key={game.link}>
                            <a className="game-link" href={game.link} target="_blank" rel="noopener noreferrer">
                                <CardImage key={game.img} img={game.img ?? ""}/>
                                <div className="game-body">
                                    <p className="game-title">{game.title}</p>
                                    <p className="game-meta">
                                        itch.io · {t("itchUntil", new Date(game.endsAt * 1000).toLocaleDateString(formatLocale()))}
                                    </p>
                                </div>
                            </a>
                            <GotItButton title={game.title} platform="itch.io" link={game.link} img={game.img ?? ""}/>
                        </div>
                    ))}
                </div>
            )}
        </section>
    );
}

export default ItchList;

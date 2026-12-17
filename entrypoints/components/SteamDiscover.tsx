import {useEffect, useRef, useState} from "react";
import {CardImage} from "@/entrypoints/components/GameCard.tsx";
import GotItButton from "@/entrypoints/components/GotItButton.tsx";
import {t} from "@/entrypoints/utils/i18n.ts";
import type {FreeGame} from "@/entrypoints/types/freeGame.ts";
import type {SteamDiscoverKind} from "@/entrypoints/utils/steamGames.ts";

// Fork: a read-only list of Steam's free-to-play games, popular or newest.
// Nothing is claimed here: each game opens its Steam page in a new tab.
type Status = "idle" | "loading" | "done" | "error";

function SteamDiscover() {
    const [kind, setKind] = useState<SteamDiscoverKind | null>(null);
    const [games, setGames] = useState<FreeGame[]>([]);
    const [status, setStatus] = useState<Status>("idle");
    // Only the latest request may update the list: a slow earlier one is ignored.
    const latest = useRef(0);

    async function load(next: SteamDiscoverKind) {
        const request = ++latest.current;
        setKind(next);
        setStatus("loading");
        setGames([]);
        try {
            const result = await browser.runtime.sendMessage({
                target: "background", action: "steamDiscover", data: {kind: next},
            }) as FreeGame[] | null;
            if (request !== latest.current) return;
            if (!Array.isArray(result)) {
                setStatus("error");
                return;
            }
            setGames(result);
            setStatus("done");
        } catch (error: unknown) {
            console.error("[discover] couldn't load the list:", error);
            if (request !== latest.current) return;
            setStatus("error");
        }
    }

    // The tab opens with the popular list already loading.
    useEffect(() => {
        load("top");
    }, []);

    return (
        <div className="tab-content">
            <div className="filter-bar">
                <button type="button" className={`chip${kind === "top" ? " active" : ""}`}
                        aria-pressed={kind === "top"} onClick={() => load("top")}>
                    {t("steamDiscoverTop")}
                </button>
                <button type="button" className={`chip${kind === "new" ? " active" : ""}`}
                        aria-pressed={kind === "new"} onClick={() => load("new")}>
                    {t("steamDiscoverNew")}
                </button>
            </div>
            {status === "loading" && <p className="empty-state">{t("steamDiscoverLoading")}</p>}
            {status === "error" && <p className="empty-state">{t("steamDiscoverError")}</p>}
            {status === "done" && games.length === 0 && <p className="empty-state">{t("steamDiscoverEmpty")}</p>}
            {status === "done" && games.length > 0 && (
                <div className="game-list f2p-list">
                    {games.map((game) => (
                        <div className="game-card" key={game.link}>
                            <a className="game-link" href={game.link} target="_blank" rel="noopener noreferrer">
                                <CardImage key={game.img} img={game.img}/>
                                <div className="game-body">
                                    <p className="game-title">{game.title}</p>
                                    <p className="game-meta">Steam · Free-to-play</p>
                                </div>
                            </a>
                            <GotItButton title={game.title} platform="Steam (free-to-play)" link={game.link} img={game.img}/>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}

export default SteamDiscover;

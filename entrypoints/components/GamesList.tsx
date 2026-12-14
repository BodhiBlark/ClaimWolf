import GameCard from "@/entrypoints/components/GameCard.tsx";
import {ManualClaimBtn} from "@/entrypoints/components/ManualClaimBtn.tsx";
import PendingRedemptions from "@/entrypoints/components/PendingRedemptions.tsx";
import {useStorage, useStorageValue} from "@/entrypoints/hooks/useStorage.ts";
import {FreeGame} from "@/entrypoints/types/freeGame.ts";
import PlatformFilter, {ALL_PLATFORMS} from "@/entrypoints/components/PlatformFilter.tsx";
import {Platforms} from "@/entrypoints/enums/platforms.ts";
import {useCardClaims} from "@/entrypoints/hooks/useCardClaims.ts";
import {NewGames} from "@/entrypoints/hooks/useNewGames.ts";
import {useOptionalAccess} from "@/entrypoints/hooks/useOptionalAccess.ts";
import ItchList from "@/entrypoints/components/ItchList.tsx";
import LastCheckLine from "@/entrypoints/components/LastCheckLine.tsx";
import {withoutEnded} from "@/entrypoints/utils/gameDates.ts";
import {t} from "@/entrypoints/utils/i18n.ts";
import {canOpenFromCard, isListOnly, LIST_ONLY_KEY} from "@/entrypoints/utils/listOnly.ts";

interface GamesListProps {
    // From useCurrentGames, which the popup reads once for both tabs.
    freeGames: FreeGame[];
    newGames: NewGames;
}

function GamesList({freeGames, newGames}: GamesListProps) {
    const futureGames = withoutEnded(useStorageValue<FreeGame[]>("futureGames") ?? []);
    const [showFutureGames, setShowFutureGames] = useStorage<boolean>("showFutureGames", true);
    // Defaults to every platform so existing users see no change until they
    // actually touch the filter.
    const [visiblePlatforms, setVisiblePlatforms] = useStorage<Platforms[]>("visiblePlatforms", ALL_PLATFORMS);
    const isVisible = (game: FreeGame) => visiblePlatforms.includes(game.platform);
    const filteredGames = freeGames.filter(isVisible);
    const filteredFutureGames = futureGames.filter(isVisible);
    const [itchFlag, setItchFlag] = useStorage<boolean>("itchCheck", false);
    const access = useOptionalAccess();
    const isItchOn = access.isOn("itchCheck", itchFlag);
    const [showItch, setShowItch] = useStorage<boolean>("itchVisible", true);
    const canClaim = useCardClaims();

    // Always offered: while itch.io is off, the chip turns it on (and asks for
    // access to the list, which needs to happen inside the click).
    function toggleItch() {
        if (isItchOn) {
            setShowItch(!showItch);
            return;
        }
        setShowItch(true);
        access.setWithAccess("itchCheck", true, setItchFlag);
    }
    const listOnly = isListOnly(useStorageValue<boolean>(LIST_ONLY_KEY));
    const canOpen = (game: FreeGame) => canOpenFromCard(game, listOnly);
    // A card's Claim waits while a run is going: the background ignores it then.
    const isClaiming = useStorageValue<boolean>("isClaiming") === true;

    return (
        <div className="tab-content">
            <LastCheckLine newCount={newGames.count}/>
            <PendingRedemptions/>
            <div className="filter-bar">
                <PlatformFilter visiblePlatforms={visiblePlatforms} onChange={setVisiblePlatforms}
                                extra={{label: "itch.io", isActive: isItchOn && showItch, onToggle: toggleItch}}/>
            </div>

            {freeGames.length === 0 && futureGames.length === 0 ? (
                <div className="empty-state">
                    <p>{t("gamesEmpty")}</p>
                    <ManualClaimBtn/>
                </div>
            ) : (
                <>
                    {filteredGames.length === 0 && filteredFutureGames.length === 0 && !(isItchOn && showItch) && (
                        <p className="empty-state">{t("gamesFilterEmpty")}</p>
                    )}
                    {filteredGames.length > 0 && <GameList games={filteredGames} isNew={newGames.isNew} canOpen={canOpen} canClaim={canClaim} isRunning={isClaiming}/>}
                    {filteredFutureGames.length > 0 && (
                        <section className="upcoming-section">
                            <h2 className="section-heading">{t("comingNextTitle", String(filteredFutureGames.length))}</h2>
                            <button type="button" className="link-button" aria-expanded={showFutureGames}
                                    onClick={() => setShowFutureGames(!showFutureGames)}>
                                {t(showFutureGames ? "comingNextHide" : "comingNextShow")}
                            </button>
                            {showFutureGames && <GameList games={filteredFutureGames} isNew={newGames.isNew} canOpen={canOpen} canClaim={canClaim} isRunning={isClaiming}/>}
                        </section>
                    )}
                </>
            )}
            {showItch && <ItchList/>}
        </div>
    );
}

interface GameListProps {
    games: FreeGame[];
    isNew: (game: FreeGame) => boolean;
    canOpen: (game: FreeGame) => boolean;
    canClaim: (game: FreeGame) => boolean;
    isRunning: boolean;
}

function GameList({games, isNew, canOpen, canClaim, isRunning}: GameListProps) {
    return (
        <div className="game-list">
            {games.map((game) => (
                <GameCard game={game} isNew={isNew(game)} canOpen={canOpen(game)} canClaim={canClaim(game)} isRunning={isRunning}
                          key={`${game.platform}|${game.store ?? ''}|${game.link}|${game.title}`}/>
            ))}
        </div>
    );
}

export default GamesList;

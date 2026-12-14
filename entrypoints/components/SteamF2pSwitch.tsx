import {useStorage} from "@/entrypoints/hooks/useStorage.ts";
import {STEAM_F2P_KEY, STEAM_F2P_PER_RUN} from "@/entrypoints/utils/steamGames.ts";
import {t} from "@/entrypoints/utils/i18n.ts";

// Fork: also claim Steam's always-free (free-to-play) games.
function SteamF2pSwitch() {
    const [enabled, setEnabled] = useStorage<boolean>(STEAM_F2P_KEY, false);

    return (
        <div className="list-only">
            <label className="setting-label" title={t("steamF2pHint", String(STEAM_F2P_PER_RUN))}>
                <input type="checkbox" role="switch" className="switch" checked={enabled}
                       aria-describedby="steam-f2p-hint" onChange={e => setEnabled(e.target.checked)}/>
                {t("steamF2pSwitch")}
            </label>
            <p className="hint switch-hint" id="steam-f2p-hint">{t("steamF2pHint", String(STEAM_F2P_PER_RUN))}</p>
        </div>
    );
}

export default SteamF2pSwitch;

import {useStorageValue} from "@/entrypoints/hooks/useStorage.ts";
import {claimedCountLabel, runStatusLabel} from "@/entrypoints/utils/popupText.ts";
import Icon from "@/entrypoints/components/Icon.tsx";
import {t} from "@/entrypoints/utils/i18n.ts";
import {isListOnly, LIST_ONLY_KEY} from "@/entrypoints/utils/listOnly.ts";
import {CLAIM_PROGRESS_KEY, readClaimProgress} from "@/entrypoints/utils/claimProgress.ts";

interface PopupHeaderProps {
    // False until the popup's first storage read is back: the count stays
    // blank until then, rather than opening on "0 games claimed".
    isReady: boolean;
    // Off while a review or donation card shows: one ask at a time.
    showSponsor: boolean;
}

function PopupHeader({isReady, showSponsor}: PopupHeaderProps) {
    // Read-only and live: claim tabs count up while the popup is open. Unset
    // until the first claim.
    const counter = useStorageValue<number>("counter") ?? 0;
    // Shared with background.ts: also true during an alarm-triggered run.
    const isClaiming = useStorageValue<boolean>("isClaiming") === true;
    // A list-only run claims nothing: "Checking…", as its button says.
    const listOnly = isListOnly(useStorageValue<boolean>(LIST_ONLY_KEY));
    const progress = readClaimProgress(useStorageValue<unknown>(CLAIM_PROGRESS_KEY));

    return (
        <header className="app-header">
            <img className="app-logo" src="/icon/48.png" alt=""/>
            <div className="app-title">
                <h1>ClaimWolf</h1>
                <p style={{fontSize: "11px", letterSpacing: "0.12em", textTransform: "uppercase", opacity: 0.75, margin: "0 0 2px"}}>Discover. Claim. Play.</p>
                <p>
                    {isReady && claimedCountLabel(counter)}
                    {isClaiming && <span className="app-claiming"> · {runStatusLabel(listOnly, progress)}</span>}
                </p>
            </div>
        </header>
    );
}

export default PopupHeader;

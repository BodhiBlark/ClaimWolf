import Checkbox from "@/entrypoints/components/Checkbox.tsx";
import {useStorage} from "@/entrypoints/hooks/useStorage.ts";
import {useOptionalAccess} from "@/entrypoints/hooks/useOptionalAccess.ts";
import {accessHosts} from "@/entrypoints/utils/optionalAccess.ts";
import {t} from "@/entrypoints/utils/i18n.ts";

// Fork: off by default; only lists, so there is no sign-in status to show.
function ItchSettings() {
    const [itchCheck, setItchCheck] = useStorage<boolean>("itchCheck", false);
    const access = useOptionalAccess();

    return (
        <div className="platform-group" title={t("itchHint")}>
            <Checkbox name="itch.io" id="itch" checked={access.isOn("itchCheck", itchCheck)}
                      onChange={e => access.setWithAccess("itchCheck", e.target.checked, setItchCheck)}
                      trailing={<span className="hint">{t("itchListOnly")}</span>}/>
            {access.failedToggle && (
                <p className="hint hint-warn" role="alert">
                    {t("accessRequestFailed", accessHosts(access.failedToggle).join(", "))}
                </p>
            )}
        </div>
    );
}

export default ItchSettings;

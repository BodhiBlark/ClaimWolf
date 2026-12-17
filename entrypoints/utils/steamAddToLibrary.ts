// Fork: a free-to-play game's page has an "Add to Library" button (seen live,
// Dec 17 2026: "Adicionar à biblioteca" next to "Jogar"). This clicks it in the
// page's MAIN world, as the user would. It is serialised by executeScript, so it
// must stay self-contained (no references to module scope).
//
// Gives back what it did, as text for the activity log: whether a button was
// found and clicked, and when none was, the page's buttons so the log shows what
// the page offers.
export async function clickAddToLibraryInMainWorld(): Promise<{ clicked: boolean; confirmed: boolean; refused: boolean; elapsedMs: number; info: string }> {
  const wanted = /(adicionar|add|a[ñn]adir|ajouter|hinzuf[üu]gen|aggiungi|dodaj|添加|新增).{0,25}(biblioteca|library|bibliothèque|bibliothek|libreria|bibliotek|库|庫|conta|account|cuenta|compte|konto)|(biblioteca|library|bibliothèque|bibliothek).{0,25}(hinzuf|add)/i;
  const clickable = "a, button, input[type=button], input[type=submit], [role=button], .btn_green_steamui, .btn_blue_steamui, .btn_addtocart";

  const find = (): Element | null => {
    // By address or handler first: the same call Steam's own buttons make.
    const byCall = document.querySelector(
      'a[href*="addfreelicense" i], a[href*="AddFreeLicense" i], [onclick*="AddFreeLicense" i], [onclick*="addfreelicense" i]',
    );
    if (byCall) return byCall;
    // Then by the label, on the smallest element that carries it.
    const labelled = [...document.querySelectorAll("a, button, span, div, input")].filter((el) => {
      const text = ((el as HTMLInputElement).value || el.textContent || "").trim();
      if (!text || text.length > 60 || !wanted.test(text)) return false;
      return ![...el.children].some((child) => wanted.test((child.textContent || "").trim()));
    });
    return labelled[0] ?? null;
  };

  // The page's own scripts (the button's handler) are ready once parsing is done;
  // waiting for every image to load, as "complete" does, only costs time.
  for (let i = 0; i < 40 && document.readyState === "loading"; i++) await new Promise((resolve) => setTimeout(resolve, 50));

  let target: Element | null = null;
  for (let i = 0; i < 100 && !target; i++) {
    target = find();
    if (!target) await new Promise((resolve) => setTimeout(resolve, 100));
  }

  if (!target) {
    const seen = [...document.querySelectorAll(clickable)]
      .map((el) => ((el as HTMLInputElement).value || el.textContent || "").trim().replace(/\s+/g, " "))
      .filter((text) => text && text.length < 40)
      .slice(0, 12);
    return { clicked: false, confirmed: false, refused: false, elapsedMs: 0, info: `no add-to-library button; buttons: ${seen.join(" | ")}` };
  }

  const control = (target.closest(clickable) ?? target) as HTMLElement;
  const html = control.outerHTML.replace(/\s+/g, " ").slice(0, 220);
  control.scrollIntoView({ block: "center" });
  // Records the requests the click sends (address and method only), for the
  // activity log: they show how the button adds the game.
  const sent: string[] = [];
  const realFetch = window.fetch;
  window.fetch = function (this: unknown, input: RequestInfo | URL, init?: RequestInit) {
    try { sent.push(`${init?.method ?? "GET"} ${String(input instanceof Request ? input.url : input).slice(0, 120)}`); } catch { /* logging only */ }
    return realFetch.call(window, input, init);
  } as typeof window.fetch;
  const realOpen = XMLHttpRequest.prototype.open;
  XMLHttpRequest.prototype.open = function (this: XMLHttpRequest, method: string, url: string | URL, ...rest: unknown[]) {
    try { sent.push(`${method} ${String(url).slice(0, 120)}`); } catch { /* logging only */ }
    return (realOpen as (...args: unknown[]) => void).call(this, method, url, ...rest);
  } as typeof XMLHttpRequest.prototype.open;
  const clickedAt = Date.now();
  control.click();

  // Steam answers with a dialog: "<game> was added to your account and is in your
  // Library". Its appearance is the confirmation.
  const added = /(adicionado|added|a[ñn]adido|ajout[ée]|hinzugef[üu]gt|aggiunto|dodan|已添加|已新增).{0,30}(conta|account|cuenta|compte|konto|account|帐户|帳戶)|(conta|account|cuenta|compte|konto).{0,30}(adicionado|added|a[ñn]adido|ajout[ée]|hinzugef[üu]gt|aggiunto)/i;
  // Steam's refusal dialog: "There was a problem adding this product to your account. Try again later." in the page's language.
  const refusedText = /(houve um problema|there was a problem|hubo un problema|un probl[èe]me|ein problem|c'[èe] stato un problema|出现问题|遇到问题|出現問題|遇到問題|tente novamente|try again later|intente(lo)? (de nuevo|más tarde)|réessayez|versuchen sie es später|riprova|spróbuj ponownie|poskusite znova|thử lại)/i;
  for (let i = 0; i < 80; i++) {
    await new Promise((resolve) => setTimeout(resolve, 100));
    const dialogs = [...document.querySelectorAll(".newmodal, .newmodal_content, .modal_box, [role=dialog], [class*=modal]")];
    const texts = dialogs.map((el) => (el.textContent || "").replace(/\s+/g, " "));
    if (texts.some((text) => added.test(text))) {
      return { clicked: true, confirmed: true, refused: false, elapsedMs: Date.now() - clickedAt, info: `added (dialog shown); requests: ${sent.join(" ; ") || "none seen"}; clicked ${html}` };
    }
    if (texts.some((text) => refusedText.test(text))) {
      return { clicked: true, confirmed: false, refused: true, elapsedMs: Date.now() - clickedAt, info: `Steam refused (error dialog); requests: ${sent.join(" ; ") || "none seen"}; clicked ${html}` };
    }
  }
  return { clicked: true, confirmed: false, refused: false, elapsedMs: Date.now() - clickedAt, info: `clicked, no confirmation dialog; requests: ${sent.join(" ; ") || "none seen"}; ${html}` };
}

// Runs in the page's MAIN world after the click: what the page shows now.
// "hasButton": an add-to-library button is still on it. "owned": the page says
// the game is on the account. Self-contained, as above.
export function readAddToLibraryState(): { hasButton: boolean; owned: boolean } {
  const wanted = /(adicionar|add|a[ñn]adir|ajouter|hinzuf[üu]gen|aggiungi|dodaj|添加|新增).{0,25}(biblioteca|library|bibliothèque|bibliothek|libreria|bibliotek|库|庫|conta|account|cuenta|compte|konto)/i;
  const hasButton = !![...document.querySelectorAll("a, button, span, div, input")].some((el) => {
    const text = ((el as HTMLInputElement).value || el.textContent || "").trim();
    if (!text || text.length > 60 || !wanted.test(text)) return false;
    return ![...el.children].some((child) => wanted.test((child.textContent || "").trim()));
  });
  const owned = !!document.querySelector(".game_area_already_owned, .already_in_library");
  return { hasButton, owned };
}

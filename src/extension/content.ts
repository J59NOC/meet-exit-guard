(() => {
  "use strict";

  const CONTROL = 'button, [role="button"], [role="menuitem"]';
  const SURFACE = '[role="dialog"], [role="alertdialog"], [role="menu"]';
  const END_LABELS = [
    /^(?:通話|会議|ミーティング|ビデオ通話|ビデオ会議)を終了(?:して全員を(?:退出|退室)させる)?$/u,
    /^全員(?:の|を)?(?:通話|会議|ミーティング)?を?終了$/u,
    /^end (?:the )?(?:call|meeting)(?: for (?:everyone|all))?$/i,
    /^end for (?:everyone|all)$/i,
  ];
  const LEAVE_LABELS = [
    /^(?:終了せずに)?自分だけ(?:退出|退室)(?:する)?$/u,
    /^(?:通話から退出|会議から退出|ミーティングから退出|退出|退室)$/u,
    /^(?:just leave|leave (?:the )?(?:call|meeting)|leave without ending (?:the )?(?:call|meeting))$/i,
  ];
  interface PendingConfirmation {
    button: HTMLElement;
    host: HTMLDivElement;
    close: (restore?: boolean) => void;
  }
  let pending: PendingConfirmation | null = null;
  let replayTarget: HTMLElement | null = null;
  let scheduled = false;

  function actionOf(button: Element): "end" | "leave" | null {
    // Prefer the accessible label over incidental icon/tooltip text.
    const label = (button.getAttribute("aria-label") || button.textContent || "")
      .replace(/\s+/gu, " ").trim();
    if (END_LABELS.some((pattern) => pattern.test(label))) return "end";
    if (LEAVE_LABELS.some((pattern) => pattern.test(label))) return "leave";
    return null;
  }

  function visible(element: Element): boolean {
    if (!element.isConnected || element.closest('[hidden], [aria-hidden="true"], [inert]')) return false;
    const style = getComputedStyle(element);
    return style.display !== "none" && style.visibility !== "hidden" && element.getClientRects().length > 0;
  }

  function enabled(button: Element): boolean {
    return !button.matches(':disabled, [disabled], [aria-disabled="true"]');
  }

  function scan() {
    scheduled = false;
    for (const surface of document.querySelectorAll(SURFACE)) {
      const buttons = [...surface.querySelectorAll<HTMLElement>(CONTROL)]
        .filter((button) => button.closest(SURFACE) === surface);
      const end = buttons.find((button) => actionOf(button) === "end");
      const leave = buttons.find((button) => actionOf(button) === "leave");
      if (!end || !leave) continue;
      if (end.dataset.meetGuardAction !== "end") end.dataset.meetGuardAction = "end";
      if (leave.dataset.meetGuardAction !== "leave") leave.dataset.meetGuardAction = "leave";
      // Move the existing node so Google's listeners and the natural tab order survive.
      // Avoid moving across different containers with unknown layout semantics.
      const parent = end.parentElement;
      if (parent && parent === leave.parentElement && parent !== surface) {
        if (!parent.hasAttribute("data-meet-guard-actions")) parent.setAttribute("data-meet-guard-actions", "");
        if (leave.compareDocumentPosition(end) & Node.DOCUMENT_POSITION_FOLLOWING) {
          parent.insertBefore(end, leave);
        }
      }
    }
    if (pending && (!visible(pending.button) || !enabled(pending.button) || actionOf(pending.button) !== "end")) {
      pending.close();
    }
  }

  function scheduleScan() {
    if (scheduled) return;
    scheduled = true;
    requestAnimationFrame(scan);
  }

  function confirmEnd(button: HTMLElement): void {
    if (pending || !visible(button) || !enabled(button)) return;
    const japanese = /[ぁ-んァ-ヶ一-龯]/u.test(button.getAttribute("aria-label") || button.textContent || "");
    const copy = japanese ? {
      title: "全員の会議を終了しますか？",
      text: "実行すると、あなた以外の参加者も全員退出します。自分だけ退出したい場合は、キャンセルして青い退出ボタンを押してください。",
      check: "全員が退出することを確認しました",
      cancel: "キャンセル",
      end: "全員の会議を終了する",
    } : {
      title: "End the meeting for everyone?",
      text: "Everyone, including the other participants, will leave. To leave on your own, cancel and use the blue leave button.",
      check: "I understand that everyone will leave",
      cancel: "Cancel",
      end: "End for everyone",
    };
    const previousFocus = button;
    const host = document.createElement("div");
    host.dataset.meetGuardConfirm = "";
    // A shadow root keeps Meet's generic styles and button discovery out of this UI.
    const root = host.attachShadow({ mode: "open" });
    const style = document.createElement("style");
    style.textContent = `
      :host { all: initial; }
      dialog { box-sizing: border-box; width: min(480px, calc(100vw - 32px)); max-height: calc(100dvh - 32px); overflow: auto; margin: auto; padding: 28px; border: 0; border-radius: 16px; background: #fff; color: #202124; box-shadow: 0 12px 48px #0006; font: 16px/1.65 system-ui, sans-serif; }
      dialog::backdrop { background: #0009; }
      h2 { margin: 0 0 12px; font-size: 22px; line-height: 1.4; }
      p { margin: 0 0 24px; }
      label { display: flex; align-items: flex-start; gap: 10px; padding: 14px; border-radius: 8px; background: #fce8e6; font-weight: 600; }
      input { flex-shrink: 0; width: 20px; height: 20px; margin-top: 3px; accent-color: #a50e0e; }
      .actions { display: flex; justify-content: space-between; flex-wrap: wrap; gap: 16px; margin-top: 28px; }
      button { min-height: 44px; padding: 10px 16px; border: 2px solid #185abc; border-radius: 8px; background: #185abc; color: white; font: 700 14px/1.5 system-ui, sans-serif; cursor: pointer; }
      .end { background: #a50e0e; border-color: #a50e0e; }
      .end:disabled { background: #f1f3f4; border-color: #dadce0; color: #5f6368; cursor: default; }
      :focus-visible { outline: 3px solid #174ea6; outline-offset: 3px; }
      @media (max-width: 420px) { dialog { padding: 20px; } .actions { flex-direction: column; } }
    `;
    const dialog = document.createElement("dialog");
    dialog.setAttribute("aria-labelledby", "title");
    dialog.setAttribute("aria-describedby", "explanation");
    const title = document.createElement("h2");
    title.id = "title";
    title.textContent = copy.title;
    const explanation = document.createElement("p");
    explanation.id = "explanation";
    explanation.textContent = copy.text;
    const label = document.createElement("label");
    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    label.append(checkbox, document.createTextNode(copy.check));
    const actions = document.createElement("div");
    actions.className = "actions";
    const cancel = document.createElement("button");
    cancel.type = "button";
    cancel.textContent = copy.cancel;
    cancel.autofocus = true;
    const confirm = document.createElement("button");
    confirm.type = "button";
    confirm.className = "end";
    confirm.textContent = copy.end;
    confirm.disabled = true;
    actions.append(cancel, confirm);
    dialog.append(title, explanation, label, actions);
    root.append(style, dialog);

    function close(restore = true) {
      if (pending?.host !== host) return;
      pending = null;
      dialog.close();
      host.remove();
      if (restore && previousFocus instanceof HTMLElement && visible(previousFocus)) {
        previousFocus.focus({ preventScroll: true });
      }
    }
    checkbox.addEventListener("change", () => { confirm.disabled = !checkbox.checked; });
    cancel.addEventListener("click", () => close());
    dialog.addEventListener("keydown", (event) => {
      // Keep focus in the extra confirmation, including across a disabled end button.
      event.stopPropagation();
      if (event.key !== "Tab") return;
      event.preventDefault();
      const controls = [checkbox, cancel, confirm].filter((control) => !control.disabled);
      const index = controls.findIndex((control) => control === root.activeElement);
      const next = (index + (event.shiftKey ? -1 : 1) + controls.length) % controls.length;
      controls[next].focus();
    });
    // Do not let Meet's bubbling focus trap or delegated actions consume our controls.
    for (const type of ["click", "keyup", "focusin", "focusout"]) {
      host.addEventListener(type, (event) => event.stopPropagation());
    }
    dialog.addEventListener("cancel", (event) => { event.preventDefault(); close(); });
    confirm.addEventListener("click", () => {
      // Never approve a replacement button or one Google has since disabled.
      if (!checkbox.checked || !visible(button) || !enabled(button) || actionOf(button) !== "end") {
        close();
        return;
      }
      close(false);
      // Only this one synchronous click gets through; future attempts are guarded again.
      replayTarget = button;
      try { button.click(); } finally { replayTarget = null; }
    });
    pending = { button, host, close };
    document.documentElement.append(host);
    dialog.showModal();
    cancel.focus({ preventScroll: true });
  }

  function intercept(event: Event): void {
    const path = event.composedPath();
    if (path.some((node) => node instanceof Element && node.hasAttribute("data-meet-guard-confirm"))) return;
    const button = path.find((node): node is HTMLElement => node instanceof HTMLElement && node.matches(CONTROL));
    if (!button || actionOf(button) !== "end" || !button.closest(SURFACE)) return;
    if (event.type === "click" && replayTarget === button) { replayTarget = null; return; }
    if (event instanceof KeyboardEvent && !["Enter", " "].includes(event.key)) return;
    // Capture at window before Meet's delegated handlers, including mouse/touch precursors.
    event.preventDefault();
    event.stopImmediatePropagation();
    if (!enabled(button)) return;
    if (event.type === "click" || event.type === "touchend" || (event instanceof KeyboardEvent && event.type === "keydown" && !event.repeat)) confirmEnd(button);
  }

  for (const type of ["click", "dblclick", "pointerdown", "pointerup", "mousedown", "mouseup", "touchstart", "touchend", "keydown", "keyup"]) {
    window.addEventListener(type, intercept, { capture: true, passive: false });
  }
  const observer = new MutationObserver(scheduleScan);
  observer.observe(document, {
    subtree: true, childList: true, attributes: true, characterData: true,
    attributeFilter: ["aria-label", "aria-disabled", "disabled", "hidden", "aria-hidden", "class", "style", "inert"],
  });
  scheduleScan();
})();

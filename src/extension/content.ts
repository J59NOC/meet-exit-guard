import { createConfirmation, cycleFocus } from "./confirmation.js";
import { confirmationCopy } from "./confirmation-copy.js";
import { actionOf, Control, enabled, Surface, visible } from "./labels.js";

interface PendingConfirmation {
  button: HTMLElement;
  host: HTMLDivElement;
  close: (restore?: boolean) => void;
}

let pending: PendingConfirmation | null = null;
let replayTarget: HTMLElement | null = null;
let scheduled = false;

const protectSurface = (surface: Element): void => {
  const buttons = [...surface.querySelectorAll<HTMLElement>(Control)].filter(
    (button) => button.closest(Surface) === surface,
  );
  const end = buttons.find((button) => actionOf(button) === "end");
  const leave = buttons.find((button) => actionOf(button) === "leave");
  if (!(end && leave)) {
    return;
  }
  if (end.dataset.meetGuardAction !== "end") {
    end.dataset.meetGuardAction = "end";
  }
  if (leave.dataset.meetGuardAction !== "leave") {
    leave.dataset.meetGuardAction = "leave";
  }
  // Move the existing node so Google's listeners and the natural tab order survive.
  // Avoid moving across different containers with unknown layout semantics.
  const parent = end.parentElement;
  if (!parent || parent !== leave.parentElement || parent === surface) {
    return;
  }
  if (!parent.hasAttribute("data-meet-guard-actions")) {
    parent.setAttribute("data-meet-guard-actions", "");
  }
  if (leave.compareDocumentPosition(end) & Node.DOCUMENT_POSITION_FOLLOWING) {
    parent.insertBefore(end, leave);
  }
};

const scan = (): void => {
  scheduled = false;
  for (const surface of document.querySelectorAll(Surface)) {
    protectSurface(surface);
  }
  if (
    pending &&
    (!(visible(pending.button) && enabled(pending.button)) || actionOf(pending.button) !== "end")
  ) {
    pending.close();
  }
};

const scheduleScan = (): void => {
  if (scheduled) {
    return;
  }
  scheduled = true;
  requestAnimationFrame(scan);
};

const confirmEnd = (button: HTMLElement): void => {
  if (pending || !visible(button) || !enabled(button)) {
    return;
  }
  const { host, root, dialog, checkbox, cancel, confirm } = createConfirmation(
    confirmationCopy(button),
  );

  const close = (restore = true): void => {
    if (pending?.host !== host) {
      return;
    }
    pending = null;
    dialog.close();
    host.remove();
    if (restore && visible(button)) {
      button.focus({ preventScroll: true });
    }
  };
  checkbox.addEventListener("change", () => {
    confirm.disabled = !checkbox.checked;
  });
  cancel.addEventListener("click", () => close());
  dialog.addEventListener("keydown", (event) => {
    // Keep focus in the extra confirmation, including across a disabled end button.
    event.stopPropagation();
    if (event.key !== "Tab") {
      return;
    }
    event.preventDefault();
    const controls: HTMLElement[] = [checkbox, cancel, confirm].filter(
      (control) => !control.disabled,
    );
    cycleFocus(root, controls, event.shiftKey);
  });
  // Do not let Meet's bubbling focus trap or delegated actions consume our controls.
  for (const type of ["click", "keyup", "focusin", "focusout"]) {
    host.addEventListener(type, (event) => event.stopPropagation());
  }
  dialog.addEventListener("cancel", (event) => {
    event.preventDefault();
    close();
  });
  confirm.addEventListener("click", () => {
    // Never approve a replacement button or one Google has since disabled.
    if (!(checkbox.checked && visible(button) && enabled(button)) || actionOf(button) !== "end") {
      close();
      return;
    }
    close(false);
    // Only this one synchronous click gets through; future attempts are guarded again.
    replayTarget = button;
    try {
      button.click();
    } finally {
      replayTarget = null;
    }
  });
  pending = { button, host, close };
  document.documentElement.append(host);
  dialog.showModal();
  cancel.focus({ preventScroll: true });
};

const intercept = (event: Event): void => {
  const path = event.composedPath();
  if (
    path.some((node) => node instanceof Element && node.hasAttribute("data-meet-guard-confirm"))
  ) {
    return;
  }
  const button = path.find(
    (node): node is HTMLElement => node instanceof HTMLElement && node.matches(Control),
  );
  if (!button || actionOf(button) !== "end" || !button.closest(Surface)) {
    return;
  }
  if (event.type === "click" && replayTarget === button) {
    replayTarget = null;
    return;
  }
  if (event instanceof KeyboardEvent && !["Enter", " "].includes(event.key)) {
    return;
  }
  // Capture at window before Meet's delegated handlers, including mouse/touch precursors.
  event.preventDefault();
  event.stopImmediatePropagation();
  if (!enabled(button)) {
    return;
  }
  if (opensConfirmation(event)) {
    confirmEnd(button);
  }
};

const opensConfirmation = (event: Event): boolean =>
  event.type === "click" ||
  event.type === "touchend" ||
  (event instanceof KeyboardEvent && event.type === "keydown" && !event.repeat);

for (const type of [
  "click",
  "dblclick",
  "pointerdown",
  "pointerup",
  "mousedown",
  "mouseup",
  "touchstart",
  "touchend",
  "keydown",
  "keyup",
]) {
  globalThis.addEventListener(type, intercept, { capture: true, passive: false });
}
const observer = new MutationObserver(scheduleScan);
observer.observe(document, {
  subtree: true,
  childList: true,
  attributes: true,
  characterData: true,
  attributeFilter: [
    "aria-label",
    "aria-disabled",
    "disabled",
    "hidden",
    "aria-hidden",
    "class",
    "style",
    "inert",
  ],
});
scheduleScan();

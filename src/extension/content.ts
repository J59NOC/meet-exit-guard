import { type ConfirmationControls, createConfirmation, cycleFocus } from "./confirmation.js";
import { confirmationCopy } from "./confirmation-copy.js";
import { actionOf, Control, isEnabled, isVisible, Surface } from "./labels.js";
import { themeOf } from "./theme.js";

interface PendingConfirmation {
  button: HTMLElement;
  host: HTMLDivElement;
  close: (shouldRestoreFocus?: boolean) => void;
}

let pending: PendingConfirmation | undefined;
let replayTarget: HTMLElement | undefined;
let isScanScheduled = false;

const markAction = (button: HTMLElement, action: "end" | "leave"): void => {
  if (button.getAttribute("data-meet-guard-action") !== action) {
    button.setAttribute("data-meet-guard-action", action);
  }
  const theme = themeOf(button);
  if (button.getAttribute("data-meet-guard-theme") !== theme) {
    button.setAttribute("data-meet-guard-theme", theme);
  }
};

const placeEndFirst = (surface: Element, end: HTMLElement, leave: HTMLElement): void => {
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

const protectSurface = (surface: Element): void => {
  const buttons = [...surface.querySelectorAll<HTMLElement>(Control)].filter(
    (button) => button.closest(Surface) === surface,
  );
  const end = buttons.find((button) => actionOf(button) === "end");
  const leave = buttons.find((button) => actionOf(button) === "leave");
  if (!(end && leave)) {
    return;
  }
  markAction(end, "end");
  markAction(leave, "leave");
  placeEndFirst(surface, end, leave);
};

const scan = (): void => {
  isScanScheduled = false;
  for (const surface of document.querySelectorAll(Surface)) {
    protectSurface(surface);
  }
  if (
    pending &&
    (!(isVisible(pending.button) && isEnabled(pending.button)) ||
      actionOf(pending.button) !== "end")
  ) {
    pending.close();
  }
};

const scheduleScan = (): void => {
  if (isScanScheduled) {
    return;
  }
  isScanScheduled = true;
  requestAnimationFrame(scan);
};

const replayEnd = (button: HTMLElement): void => {
  // Only this one synchronous click gets through; future attempts are guarded again.
  replayTarget = button;
  try {
    button.click();
  } finally {
    replayTarget = undefined;
  }
};

const bindControls = (
  button: HTMLElement,
  { host, root, dialog, checkbox, cancel, confirm }: ConfirmationControls,
  close: PendingConfirmation["close"],
): void => {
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
    if (
      !(checkbox.checked && isVisible(button) && isEnabled(button)) ||
      actionOf(button) !== "end"
    ) {
      close();
      return;
    }
    close(false);
    replayEnd(button);
  });
};

const confirmEnd = (button: HTMLElement): void => {
  if (pending || !isVisible(button) || !isEnabled(button)) {
    return;
  }
  const controls = createConfirmation(confirmationCopy(button), themeOf(button));
  const { host, dialog, cancel } = controls;
  const close = (shouldRestoreFocus = true): void => {
    if (pending?.host !== host) {
      return;
    }
    pending = undefined;
    dialog.close();
    host.remove();
    if (shouldRestoreFocus && isVisible(button)) {
      button.focus({ preventScroll: true });
    }
  };
  bindControls(button, controls, close);
  pending = { button, host, close };
  document.documentElement.append(host);
  dialog.showModal();
  cancel.focus({ preventScroll: true });
};

const findEndButton = (event: Event): HTMLElement | undefined => {
  const path = event.composedPath();
  if (
    path.some((node) => node instanceof Element && node.hasAttribute("data-meet-guard-confirm"))
  ) {
    return undefined;
  }
  const button = path.find(
    (node): node is HTMLElement => node instanceof HTMLElement && node.matches(Control),
  );
  if (!button || actionOf(button) !== "end" || !button.closest(Surface)) {
    return undefined;
  }
  return button;
};

// Keys other than Enter and Space do not activate the button, so they pass through.
const isNonActivationKey = (event: Event): boolean =>
  event instanceof KeyboardEvent && !["Enter", " "].includes(event.key);

const shouldOpenConfirmation = (event: Event): boolean =>
  event.type === "click" ||
  event.type === "touchend" ||
  (event instanceof KeyboardEvent && event.type === "keydown" && !event.repeat);

const intercept = (event: Event): void => {
  const button = findEndButton(event);
  if (!button || isNonActivationKey(event)) {
    return;
  }
  if (event.type === "click" && replayTarget === button) {
    replayTarget = undefined;
    return;
  }
  // Capture at window before Meet's delegated handlers, including mouse/touch precursors.
  event.preventDefault();
  event.stopImmediatePropagation();
  if (isEnabled(button) && shouldOpenConfirmation(event)) {
    confirmEnd(button);
  }
};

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
// "Browser default" in Meet can restyle the dialog through a media query, without a DOM change.
globalThis.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", scheduleScan);
scheduleScan();

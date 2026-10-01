import type { ConfirmationCopy } from "./confirmation-copy.js";

interface ConfirmationControls {
  host: HTMLDivElement;
  root: ShadowRoot;
  dialog: HTMLDialogElement;
  checkbox: HTMLInputElement;
  cancel: HTMLButtonElement;
  confirm: HTMLButtonElement;
}

export const createConfirmation = (copy: ConfirmationCopy): ConfirmationControls => {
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
  return { host, root, dialog, checkbox, cancel, confirm };
};

export const cycleFocus = (root: ShadowRoot, controls: HTMLElement[], backward: boolean): void => {
  let index = -1;
  if (root.activeElement instanceof HTMLElement) {
    index = controls.indexOf(root.activeElement);
  }
  let direction = 1;
  if (backward) {
    direction = -1;
  }
  const next = (index + direction + controls.length) % controls.length;
  controls[next]?.focus();
};

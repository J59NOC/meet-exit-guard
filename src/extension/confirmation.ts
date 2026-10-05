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
    dialog {
      box-sizing: border-box;
      inline-size: min(512px, calc(100vw - 24px));
      max-inline-size: 512px;
      max-block-size: min(calc(100dvh - 24px), calc(100vh - 24px));
      overflow-y: auto;
      overflow-x: hidden;
      margin: auto;
      padding: clamp(16px, 4vw, 24px);
      padding-block-end: max(clamp(16px, 4vw, 24px), env(safe-area-inset-bottom, 0px));
      padding-inline: max(clamp(16px, 4vw, 24px), env(safe-area-inset-left, 0px));
      border: 0;
      border-radius: clamp(16px, 4.5vw, 28px);
      background: rgb(255 255 255);
      color: rgb(31 31 31);
      box-shadow: 0 4px 8px 3px rgb(0 0 0 / 0.15), 0 1px 3px 0 rgb(0 0 0 / 0.3);
      font: 14px/20px "Google Sans", "Google Sans Text", Roboto, "Segoe UI", system-ui, -apple-system, sans-serif;
    }
    dialog::backdrop {
      background: rgb(0 0 0 / 0.32);
      backdrop-filter: blur(2px);
    }
    h2 {
      margin-block: 0 clamp(10px, 2.5vw, 16px);
      font-size: clamp(18px, 4.5vw, 24px);
      font-weight: 500;
      line-height: 1.33;
      letter-spacing: 0;
      color: rgb(31 31 31);
      overflow-wrap: break-word;
    }
    p {
      margin-block: 0 clamp(14px, 3.5vw, 20px);
      font-size: clamp(13px, 3.2vw, 14px);
      line-height: 20px;
      color: rgb(68 71 70);
      overflow-wrap: break-word;
    }
    label {
      display: flex;
      align-items: flex-start;
      gap: 12px;
      padding: clamp(12px, 3vw, 16px);
      border-radius: clamp(8px, 2.5vw, 12px);
      background: rgb(252 232 230);
      border: 1px solid rgb(242 184 181);
      color: rgb(65 14 11);
      font-size: clamp(13px, 3.2vw, 14px);
      font-weight: 500;
      line-height: 20px;
      cursor: pointer;
      user-select: none;
      overflow-wrap: break-word;
    }
    input {
      flex-shrink: 0;
      inline-size: 18px;
      block-size: 18px;
      margin-block-start: 1px;
      margin-inline: 0;
      accent-color: rgb(179 38 30);
      cursor: pointer;
    }
    .actions {
      display: flex;
      justify-content: space-between;
      align-items: center;
      flex-wrap: wrap;
      gap: 12px;
      margin-block-start: clamp(16px, 4vw, 24px);
    }
    button {
      box-sizing: border-box;
      min-block-size: 40px;
      padding: 10px 24px;
      border-radius: 100px;
      background: rgb(11 87 208);
      color: rgb(255 255 255);
      border: 1px solid rgb(11 87 208);
      font: 500 14px/20px "Google Sans", "Google Sans Text", Roboto, "Segoe UI", system-ui, -apple-system, sans-serif;
      letter-spacing: 0.1px;
      cursor: pointer;
      text-align: center;
      /* M3 Standard default spatial (Web): https://m3.material.io/styles/motion/overview/specs */
      transition: background-color 150ms cubic-bezier(0.2, 0, 0, 1),
                  box-shadow 150ms cubic-bezier(0.2, 0, 0, 1),
                  border-color 150ms cubic-bezier(0.2, 0, 0, 1),
                  border-radius 500ms cubic-bezier(0.27, 1.06, 0.18, 1),
                  color 150ms cubic-bezier(0.2, 0, 0, 1);
    }
    button:active:not(:disabled) {
      border-radius: 8px;
    }
    button:hover {
      background: rgb(8 66 160);
      border-color: rgb(8 66 160);
      box-shadow: 0 1px 2px 0 rgb(0 0 0 / 0.3), 0 1px 3px 1px rgb(0 0 0 / 0.15);
    }
    button:active {
      background: rgb(6 46 111);
      border-color: rgb(6 46 111);
    }
    .end {
      background: rgb(179 38 30);
      border-color: rgb(179 38 30);
    }
    .end:hover:not(:disabled) {
      background: rgb(140 29 24);
      border-color: rgb(140 29 24);
      box-shadow: 0 1px 2px 0 rgb(0 0 0 / 0.3), 0 1px 3px 1px rgb(0 0 0 / 0.15);
    }
    .end:active:not(:disabled) {
      background: rgb(115 23 19);
      border-color: rgb(115 23 19);
    }
    .end:disabled {
      background: rgb(31 31 31 / 0.12);
      border-color: transparent;
      color: rgb(31 31 31 / 0.38);
      cursor: not-allowed;
      box-shadow: none;
    }
    :focus-visible {
      outline: 2px solid rgb(11 87 208);
      outline-offset: 2px;
    }
    .end:focus-visible {
      outline: 2px solid rgb(179 38 30);
      outline-offset: 2px;
    }
    @media (prefers-reduced-motion: reduce) {
      button {
        transition: none;
      }
    }
    @media (max-width: 520px) {
      .actions {
        flex-direction: column;
        align-items: stretch;
        gap: 10px;
      }
      button {
        inline-size: 100%;
        min-block-size: 48px;
        padding: 12px 16px;
      }
    }
    @media (max-width: 360px) {
      dialog {
        padding: 16px 12px;
      }
      label {
        padding: 10px;
        gap: 8px;
      }
      button {
        font-size: 13.5px;
      }
    }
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

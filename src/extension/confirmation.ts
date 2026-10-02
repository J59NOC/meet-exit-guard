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
      width: min(512px, calc(100vw - 32px));
      max-height: calc(100dvh - 32px);
      overflow: auto;
      margin: auto;
      padding: 24px;
      border: 0;
      border-radius: 28px;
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
      margin: 0 0 16px;
      font-size: 24px;
      font-weight: 500;
      line-height: 32px;
      letter-spacing: 0;
      color: rgb(31 31 31);
    }
    p {
      margin: 0 0 20px;
      font-size: 14px;
      line-height: 20px;
      color: rgb(68 71 70);
    }
    label {
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 16px;
      border-radius: 12px;
      background: rgb(252 232 230);
      border: 1px solid rgb(242 184 181);
      color: rgb(65 14 11);
      font-size: 14px;
      font-weight: 500;
      line-height: 20px;
      cursor: pointer;
      user-select: none;
    }
    input {
      flex-shrink: 0;
      width: 18px;
      height: 18px;
      margin: 0;
      accent-color: rgb(179 38 30);
      cursor: pointer;
    }
    .actions {
      display: flex;
      justify-content: space-between;
      align-items: center;
      flex-wrap: wrap;
      gap: 12px;
      margin-top: 24px;
    }
    button {
      box-sizing: border-box;
      min-height: 40px;
      padding: 10px 24px;
      border-radius: 100px;
      background: rgb(11 87 208);
      color: rgb(255 255 255);
      border: 1px solid rgb(11 87 208);
      font: 500 14px/20px "Google Sans", "Google Sans Text", Roboto, "Segoe UI", system-ui, -apple-system, sans-serif;
      letter-spacing: 0.1px;
      cursor: pointer;
      transition: background-color 150ms cubic-bezier(0.2, 0, 0, 1),
                  box-shadow 150ms cubic-bezier(0.2, 0, 0, 1),
                  border-color 150ms cubic-bezier(0.2, 0, 0, 1),
                  color 150ms cubic-bezier(0.2, 0, 0, 1);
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
    @media (max-width: 440px) {
      dialog {
        padding: 20px;
        border-radius: 20px;
      }
      .actions {
        flex-direction: column;
        align-items: stretch;
      }
      button {
        width: 100%;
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

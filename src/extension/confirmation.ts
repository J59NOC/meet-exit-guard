import type { ConfirmationCopy } from "./confirmation-copy.js";
import type { Theme } from "./theme.js";

interface ConfirmationControls {
  host: HTMLDivElement;
  root: ShadowRoot;
  dialog: HTMLDialogElement;
  checkbox: HTMLInputElement;
  cancel: HTMLButtonElement;
  confirm: HTMLButtonElement;
}

const ConfirmationStyles = `
    :host {
      all: initial;
      color-scheme: light;
      --surface: rgb(255 255 255);
      --on-surface: rgb(31 31 31);
      --on-surface-variant: rgb(68 71 70);
      --primary: rgb(11 87 208);
      --primary-hover: rgb(8 66 160);
      --primary-active: rgb(6 46 111);
      --on-primary: rgb(255 255 255);
      --error: rgb(179 38 30);
      --error-hover: rgb(140 29 24);
      --error-active: rgb(115 23 19);
      --on-error: rgb(255 255 255);
      --warning-surface: rgb(252 232 230);
      --warning-border: rgb(242 184 181);
      --on-warning: rgb(65 14 11);
      --disabled-surface: rgb(31 31 31 / 0.12);
      --disabled-text: rgb(31 31 31 / 0.38);
    }
    :host([data-meet-guard-theme="dark"]) {
      color-scheme: dark;
      --surface: rgb(40 40 40);
      --on-surface: rgb(227 227 227);
      --on-surface-variant: rgb(196 199 197);
      --primary: rgb(168 199 250);
      --primary-hover: rgb(211 227 253);
      --primary-active: rgb(236 243 254);
      --on-primary: rgb(6 46 111);
      --error: rgb(242 184 181);
      --error-hover: rgb(249 222 220);
      --error-active: rgb(252 238 238);
      --on-error: rgb(96 20 16);
      --warning-surface: rgb(242 184 181 / 0.12);
      --warning-border: rgb(242 184 181 / 0.32);
      --on-warning: rgb(249 222 220);
      --disabled-surface: rgb(227 227 227 / 0.12);
      --disabled-text: rgb(227 227 227 / 0.38);
    }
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
      background: var(--surface);
      color: var(--on-surface);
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
      color: var(--on-surface);
      overflow-wrap: break-word;
    }
    p {
      margin-block: 0 clamp(14px, 3.5vw, 20px);
      font-size: clamp(13px, 3.2vw, 14px);
      line-height: 20px;
      color: var(--on-surface-variant);
      overflow-wrap: break-word;
    }
    label {
      display: flex;
      align-items: flex-start;
      gap: 12px;
      padding: clamp(12px, 3vw, 16px);
      border-radius: clamp(8px, 2.5vw, 12px);
      background: var(--warning-surface);
      border: 1px solid var(--warning-border);
      color: var(--on-warning);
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
      accent-color: var(--error);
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
      background: var(--primary);
      color: var(--on-primary);
      border: 1px solid var(--primary);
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
      background: var(--primary-hover);
      border-color: var(--primary-hover);
      box-shadow: 0 1px 2px 0 rgb(0 0 0 / 0.3), 0 1px 3px 1px rgb(0 0 0 / 0.15);
    }
    button:active {
      background: var(--primary-active);
      border-color: var(--primary-active);
    }
    .end {
      background: var(--error);
      border-color: var(--error);
      color: var(--on-error);
    }
    .end:hover:not(:disabled) {
      background: var(--error-hover);
      border-color: var(--error-hover);
      box-shadow: 0 1px 2px 0 rgb(0 0 0 / 0.3), 0 1px 3px 1px rgb(0 0 0 / 0.15);
    }
    .end:active:not(:disabled) {
      background: var(--error-active);
      border-color: var(--error-active);
    }
    .end:disabled {
      background: var(--disabled-surface);
      border-color: transparent;
      color: var(--disabled-text);
      cursor: not-allowed;
      box-shadow: none;
    }
    :focus-visible {
      outline: 2px solid var(--primary);
      outline-offset: 2px;
    }
    .end:focus-visible {
      outline: 2px solid var(--error);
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

const createElement = <Tag extends keyof HTMLElementTagNameMap>(
  tag: Tag,
  attributes: Readonly<Record<string, string>>,
  ...children: (Node | string)[]
): HTMLElementTagNameMap[Tag] => {
  const element = document.createElement(tag);
  for (const [name, value] of Object.entries(attributes)) {
    element.setAttribute(name, value);
  }
  element.append(...children);
  return element;
};

export const createConfirmation = (copy: ConfirmationCopy, theme: Theme): ConfirmationControls => {
  const host = createElement("div", {
    "data-meet-guard-confirm": "",
    "data-meet-guard-theme": theme,
  });
  // A shadow root keeps Meet's generic styles and button discovery out of this UI.
  const root = host.attachShadow({ mode: "open" });
  const checkbox = createElement("input", { type: "checkbox" });
  const cancel = createElement("button", { type: "button", autofocus: "" }, copy.cancel);
  const confirm = createElement("button", { type: "button", class: "end", disabled: "" }, copy.end);
  const dialog = createElement(
    "dialog",
    { "aria-labelledby": "title", "aria-describedby": "explanation" },
    createElement("h2", { id: "title" }, copy.title),
    createElement("p", { id: "explanation" }, copy.text),
    createElement("label", {}, checkbox, copy.check),
    createElement("div", { class: "actions" }, cancel, confirm),
  );
  root.append(createElement("style", {}, ConfirmationStyles), dialog);
  return { host, root, dialog, checkbox, cancel, confirm };
};

export const cycleFocus = (
  root: ShadowRoot,
  controls: HTMLElement[],
  isBackward: boolean,
): void => {
  let index = -1;
  if (root.activeElement instanceof HTMLElement) {
    index = controls.indexOf(root.activeElement);
  }
  let direction = 1;
  if (isBackward) {
    direction = -1;
  }
  const next = (index + direction + controls.length) % controls.length;
  controls[next]?.focus();
};

export type { ConfirmationControls };

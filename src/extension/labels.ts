const Control = 'button, [role="button"], [role="menuitem"]';
const Surface = '[role="dialog"], [role="alertdialog"], [role="menu"]';
const EndLabels: RegExp[] = [
  /^(?:通話|会議|ミーティング|ビデオ通話|ビデオ会議)を終了(?:して全員を(?:退出|退室)させる)?$/u,
  /^全員(?:の|を)?(?:通話|会議|ミーティング)?を?終了$/u,
  /^end (?:the )?(?:call|meeting)(?: for (?:everyone|all))?$/iu,
  /^end for (?:everyone|all)$/iu,
];
const LeaveLabels: RegExp[] = [
  /^(?:終了せずに)?自分だけ(?:退出|退室)(?:する)?$/u,
  /^(?:通話から退出|会議から退出|ミーティングから退出|退出|退室)$/u,
  /^(?:just leave|leave (?:the )?(?:call|meeting)|leave without ending (?:the )?(?:call|meeting))$/iu,
];

const JapaneseLabel: RegExp = /[ぁ-んァ-ヶ一-龯]/u;

const actionOf = (button: Element): "end" | "leave" | undefined => {
  // Prefer the accessible label over incidental icon/tooltip text.
  const label = (button.getAttribute("aria-label") || button.textContent || "")
    .replace(/\s+/gu, " ")
    .trim();
  if (EndLabels.some((pattern) => pattern.test(label))) {
    return "end";
  }
  if (LeaveLabels.some((pattern) => pattern.test(label))) {
    return "leave";
  }
  return undefined;
};

const isVisible = (element: Element): boolean => {
  if (!element.isConnected || element.closest('[hidden], [aria-hidden="true"], [inert]')) {
    return false;
  }
  const style = getComputedStyle(element);
  return (
    style.display !== "none" && style.visibility !== "hidden" && element.getClientRects().length > 0
  );
};

const isEnabled = (button: Element): boolean =>
  !button.matches(':disabled, [disabled], [aria-disabled="true"]');

export { actionOf, Control, isEnabled, isVisible, JapaneseLabel, Surface };

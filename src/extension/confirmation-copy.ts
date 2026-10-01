import { JapaneseLabel } from "./labels.js";

export interface ConfirmationCopy {
  title: string;
  text: string;
  check: string;
  cancel: string;
  end: string;
}

export const confirmationCopy = (button: HTMLElement): ConfirmationCopy => {
  if (JapaneseLabel.test(button.getAttribute("aria-label") || button.textContent || "")) {
    return {
      title: "全員の会議を終了しますか？",
      text: "実行すると、あなた以外の参加者も全員退出します。自分だけ退出したい場合は、キャンセルして青い退出ボタンを押してください。",
      check: "全員が退出することを確認しました",
      cancel: "キャンセル",
      end: "全員の会議を終了する",
    };
  }
  return {
    title: "End the meeting for everyone?",
    text: "Everyone, including the other participants, will leave. To leave on your own, cancel and use the blue leave button.",
    check: "I understand that everyone will leave",
    cancel: "Cancel",
    end: "End for everyone",
  };
};

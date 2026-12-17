const result: HTMLOutputElement | null = document.querySelector("#result");
const end: HTMLButtonElement | null = document.querySelector('[data-demo="end"]');
const leave: HTMLButtonElement | null = document.querySelector('[data-demo="leave"]');
const recording: HTMLInputElement | null = document.querySelector("#recording");
const dark: HTMLInputElement | null = document.querySelector("#dark");
const stage: HTMLElement | null = document.querySelector(".stage");
const title: HTMLElement | null = document.querySelector("#demo-title");
const text: HTMLElement | null = document.querySelector("#demo-text");
const reset: HTMLButtonElement | null = document.querySelector("#reset");
if (!(result && end && leave && recording && dark && stage && title && text && reset)) {
  throw new Error("Required demo controls are missing.");
}

leave.addEventListener("click", () => {
  result.textContent = "自分だけ退出しました（デモ）。他の参加者の会議は続きます。";
});
end.addEventListener("click", () => {
  result.textContent = "追加確認を通過し、全員の会議を終了しました（デモ）。";
});
recording.addEventListener("change", () => {
  end.disabled = recording.checked;
  if (end.disabled) {
    title.textContent = "まだこのビデオ通話を終了することはできません";
    text.textContent =
      "会議は録画中です。全員を退出させるには、まず進行中のキャプチャを停止してください。";
  } else {
    title.textContent = "この通話を終了しますか？";
    text.textContent = "自分だけ退出するか、通話を終了して全員を退出させるかを選択してください。";
  }
});
dark.addEventListener("change", () => {
  stage.classList.toggle("dark", dark.checked);
});

reset.addEventListener("click", () => {
  result.textContent = "ボタンを押して動作を確認できます。";
});

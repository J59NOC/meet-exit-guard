"use strict";
const result = document.querySelector<HTMLOutputElement>("#result")!;
const end = document.querySelector<HTMLButtonElement>('[data-demo="end"]')!;
const recording = document.querySelector<HTMLInputElement>("#recording")!;
document.querySelector<HTMLButtonElement>('[data-demo="leave"]')!.addEventListener("click", () => {
  result.textContent = "自分だけ退出しました（デモ）。他の参加者の会議は続きます。";
});
end.addEventListener("click", () => { result.textContent = "追加確認を通過し、全員の会議を終了しました（デモ）。"; });
recording.addEventListener("change", () => {
  end.disabled = recording.checked;
  document.getElementById("demo-title")!.textContent = end.disabled ? "まだこのビデオ通話を終了することはできません" : "この通話を終了しますか？";
  document.getElementById("demo-text")!.textContent = end.disabled ? "会議は録画中です。全員を退出させるには、まず進行中のキャプチャを停止してください。" : "自分だけ退出するか、通話を終了して全員を退出させるかを選択してください。";
});
document.getElementById("reset")!.addEventListener("click", () => { result.textContent = "ボタンを押して動作を確認できます。"; });

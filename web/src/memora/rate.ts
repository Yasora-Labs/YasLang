export const rate = () => Number(localStorage.getItem("yasmemora.rate")) || 1;
export function setRate(value: number) {
  localStorage.setItem("yasmemora.rate", String(value));
  window.dispatchEvent(new Event("yasmemora:rate"));
}

/** Whether the Persian line under an answer is shown. Kept on this device. */
export const persian = () => localStorage.getItem("yasmemora.fa") !== "off";
export function setPersian(show: boolean) {
  localStorage.setItem("yasmemora.fa", show ? "on" : "off");
  window.dispatchEvent(new Event("yasmemora:fa"));
}

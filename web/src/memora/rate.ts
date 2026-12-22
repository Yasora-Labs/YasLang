export const rate = () => Number(localStorage.getItem("yasmemora.rate")) || 1;
export function setRate(value: number) {
  localStorage.setItem("yasmemora.rate", String(value));
  window.dispatchEvent(new Event("yasmemora:rate"));
}

export const rate = () => Number(localStorage.getItem("yasmemora.rate")) || 1;
export function setRate(value: number) {
  localStorage.setItem("yasmemora.rate", String(value));
  window.dispatchEvent(new Event("yasmemora:rate"));
}

/**
 * What stands behind a card, kept on this device: the other language with Persian ("both"), without
 * Persian ("other"), or Persian in its place ("fa"). Older installs stored "on" and "off".
 */
export type Back = "both" | "other" | "fa";
export const backLanguage = (): Back => {
  const v = localStorage.getItem("yasmemora.fa");
  return v === "off" || v === "other" ? "other" : v === "fa" ? "fa" : "both";
};
export function setBackLanguage(value: Back) {
  localStorage.setItem("yasmemora.fa", value);
  window.dispatchEvent(new Event("yasmemora:fa"));
}

const isEnabled = () =>
  import.meta.env.DEV &&
  localStorage.getItem("eval-final-form-io-debug") === "1";

export function logEvalFinalFormIo(phase: string, payload: unknown) {
  if (!isEnabled()) return;
  // eslint-disable-next-line no-console -- intentional dev trace
  console.log(`[eval-final-form-io] ${phase}`, payload);
}

export const previewEvalFinalFormText = (value: unknown, max = 200) => {
  const text = String(value ?? "").trim();
  if (text.length <= max) return text;
  return `${text.slice(0, max)}…`;
};
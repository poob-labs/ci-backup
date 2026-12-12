// The one line each run prints (spec A9): the mode, then why. Pure. It is
// always one line, at most LINE_MAX characters, whatever it's given.

export const LINE_MAX = 200;

export function line(mode, why) {
  const flat = (text) => String(text ?? "").replace(/\s+/g, " ").trim();
  const text = `${flat(mode) || "error"}: ${flat(why) || "no reason given"}`;
  return text.length > LINE_MAX ? `${text.slice(0, LINE_MAX - 1)}…` : text;
}

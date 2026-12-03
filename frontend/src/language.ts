const languageNames = new Intl.DisplayNames(["en"], { type: "language" });

export function languageName(code: string) {
  try {
    return languageNames.of(code) ?? code;
  } catch {
    return code; // not a valid language code, so show it as it came
  }
}

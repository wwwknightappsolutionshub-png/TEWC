export type FormActionOutcome =
  | { ok: true; message: string }
  | { ok: false; message: string };

export function isNextRedirectError(error: unknown): boolean {
  if (typeof error !== "object" || error === null || !("digest" in error)) return false;
  const digest = String((error as { digest: unknown }).digest);
  return digest.startsWith("NEXT_REDIRECT") || digest.includes("NEXT_REDIRECT");
}

export function interpretActionResult(
  result: unknown,
  defaultSuccess: string,
): FormActionOutcome {
  if (result && typeof result === "object") {
    if ("error" in result && result.error) {
      return { ok: false, message: String(result.error) };
    }
    if ("ok" in result && (result as { ok: boolean }).ok === false && "error" in result) {
      return { ok: false, message: String((result as { error: unknown }).error) };
    }
    if ("ok" in result && (result as { ok: boolean }).ok === true) {
      const msg =
        "message" in result && typeof (result as { message: unknown }).message === "string"
          ? (result as { message: string }).message
          : defaultSuccess;
      return { ok: true, message: msg || defaultSuccess };
    }
    if ("message" in result && typeof (result as { message: unknown }).message === "string") {
      const msg = (result as { message: string }).message;
      if ("ok" in result && (result as { ok: boolean }).ok === false) {
        return { ok: false, message: msg };
      }
    }
  }
  return { ok: true, message: defaultSuccess };
}

export async function runFormAction(
  action: (formData: FormData) => Promise<unknown>,
  formData: FormData,
  defaultSuccess: string,
): Promise<FormActionOutcome> {
  try {
    const result = await action(formData);
    return interpretActionResult(result, defaultSuccess);
  } catch (error) {
    if (isNextRedirectError(error)) throw error;
    const message =
      error instanceof Error && error.message ? error.message : "Something went wrong. Try again.";
    return { ok: false, message };
  }
}
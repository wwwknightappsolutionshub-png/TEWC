export type ActionOk = { ok: true };
export type ActionErr = { error: string };
export type ActionResult = ActionOk | ActionErr;

export function actionDenied(message = "You don't have permission to do that."): ActionErr {
  return { error: message };
}

export function actionOk(): ActionOk {
  return { ok: true };
}
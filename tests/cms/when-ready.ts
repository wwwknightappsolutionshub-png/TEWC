import { it, type TestContext } from "vitest";

/** Run `fn` only when `ready()` is true after `beforeAll`; otherwise mark skipped. */
export function whenReady(ready: () => boolean, name: string, fn: () => Promise<void> | void) {
  it(name, async (ctx: TestContext) => {
    if (!ready()) ctx.skip();
    await fn();
  });
}
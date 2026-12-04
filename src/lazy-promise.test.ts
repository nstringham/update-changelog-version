import { describe, expect, it, vi } from "vitest";
import { LazyPromise } from "./lazy-promise.js";

describe("LazyPromise", () => {
  it("should not start work until it is consumed", async () => {
    const work = vi.fn(async () => "result");
    const lazyPromise = new LazyPromise(work);

    expect(work).not.toHaveBeenCalled();

    await expect(lazyPromise.then()).resolves.toBe("result");
    expect(work).toHaveBeenCalledOnce();
  });

  it("should only start work once when consumed repeatedly", async () => {
    const work = vi.fn(async () => "result");
    const lazyPromise = new LazyPromise(work);

    await expect(Promise.all([lazyPromise, lazyPromise])).resolves.toEqual(["result", "result"]);
    expect(work).toHaveBeenCalledOnce();
  });

  it("should fulfill with the work result", async () => {
    const lazyPromise = new LazyPromise(async () => "result");

    await expect(Promise.resolve(lazyPromise)).resolves.toBe("result");
  });

  it("should reject with the work error", async () => {
    const error = new Error("failed");
    const lazyPromise = new LazyPromise(async () => {
      throw error;
    });

    await expect(Promise.resolve(lazyPromise)).rejects.toBe(error);
  });
});

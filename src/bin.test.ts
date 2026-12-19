import { describe, it, expect, afterEach, vi } from "vitest";
import { displayError } from "./bin.js";

describe("displayError", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("should display non errors as unknown", () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    displayError("not an error");
    expect(error).toHaveBeenCalledExactlyOnceWith(expect.stringContaining("Unknown error: "));
  });

  it("should display error message", () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    displayError(new Error("test error"));
    expect(error).toHaveBeenCalledExactlyOnceWith(expect.stringContaining("test error"));
  });

  it("should display error cause", () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    const cause = new Error("cause error");
    const mainError = new Error("main error", { cause });
    displayError(mainError);
    expect(error).toHaveBeenCalledWith(expect.stringContaining("main error"));
    expect(error).toHaveBeenCalledWith(expect.stringContaining("cause error"));
  });
});

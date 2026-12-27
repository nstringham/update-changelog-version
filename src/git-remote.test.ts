import { describe, it, vi, expect } from "vitest";
import { getOriginRemoteUrl } from "./git-remote.js";
import { runCommand } from "./run-command.js";
import { GitUrl } from "./git-url.js";

vi.mock(import("./run-command.js"), () => ({
  runCommand: vi.fn(),
}));

describe("getOriginRemoteUrl", () => {
  it("should get remote.origin.url from the git config", async () => {
    vi.mocked(runCommand).mockResolvedValue("https://github.com/user/repo.git");

    expect(await getOriginRemoteUrl("cwd")).toStrictEqual(new GitUrl("https://github.com/user/repo.git"));

    expect(vi.mocked(runCommand)).toHaveBeenCalledExactlyOnceWith("git config --get remote.origin.url", "cwd");
  });

  it("should throw an error if no remote is configured", async () => {
    vi.mocked(runCommand).mockResolvedValue("");

    await expect(getOriginRemoteUrl("cwd")).rejects.toThrow();
  });

  it("should throw an error if the remote URL is invalid", async () => {
    vi.mocked(runCommand).mockResolvedValue("invalid-url");

    await expect(getOriginRemoteUrl("cwd")).rejects.toThrow();
  });
});

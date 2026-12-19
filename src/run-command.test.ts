import { describe, it, expect } from "vitest";
import { runCommand } from "./run-command.js";

/**
 * Run node with an inline script.
 * @param script a nodejs script (should only use single quotes for compatibility with both cmd.exe and sh)
 * @returns the command to run to execute the script using the same runtime as the test runner
 */
function node(script: string) {
  // Quoting execPath handles spaces (e.g. "C:\Program Files").
  return `"${process.execPath}" -e "${script}"`;
}

describe("runCommand", () => {
  it("should run an echo command", async () => {
    expect(await runCommand("echo hello", import.meta.dirname)).toBe("hello");
  });

  it("should return an empty string when the command prints nothing", async () => {
    expect(await runCommand("exit 0", import.meta.dirname)).toBe("");
  });

  it("should throw a 'Command failed' error for a non-zero exit code", async () => {
    await expect(runCommand("exit 1", import.meta.dirname)).rejects.toThrow("Command failed");
  });

  it("should throw a 'Command failed' error if the command does not exist", async () => {
    await expect(runCommand("this-command-does-not-exist-7f3a", import.meta.dirname)).rejects.toThrow("Command failed");
  });

  it("should trim surrounding whitespace, including Windows line endings", async () => {
    expect(await runCommand(node(String.raw`process.stdout.write('  hello\r\n\r\n')`), import.meta.dirname)).toBe(
      "hello",
    );
  });

  it("should not include stderr in the result", async () => {
    expect(await runCommand(node("console.error('warning'); console.log('ok')"), import.meta.dirname)).toBe("ok");
  });

  it("should give the command an empty stdin", async () => {
    const script =
      "let n = 0; process.stdin.on('data', function (c) { n += c.length; }); " +
      "process.stdin.on('end', function () { console.log('eof ' + n); })";
    expect(await runCommand(node(script), import.meta.dirname)).toBe("eof 0");
  });

  it("should run the command in the given cwd", async () => {
    expect(await runCommand(node("console.log(require('path').basename(process.cwd()))"), import.meta.dirname)).toBe(
      "src",
    );
  });

  it("should disable color output", async () => {
    expect(await runCommand(node("console.log(process.stdout.isTTY)"), import.meta.dirname)).toBe("undefined");
    expect(await runCommand(node("console.log(process.stderr.isTTY)"), import.meta.dirname)).toBe("undefined");
    expect(await runCommand(node("console.log(process.env.NO_COLOR)"), import.meta.dirname)).toBe("1");
    expect(await runCommand(node("console.log(process.env.FORCE_COLOR)"), import.meta.dirname)).toBe("0");
  });
});

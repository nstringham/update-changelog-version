import { exec } from "node:child_process";
import { promisify } from "node:util";

const execAsync = promisify(exec);

/**
 * Run a shell command and return the result
 * @remarks The command will be run on cmd.exe on Windows and sh on Unix so avoid using % $ and \` <br />
 * Only pass fixed strings - never build the command from user input.
 * @param command The shell command to run
 * @param cwd The working directory to run the command in
 * @returns The result of the command
 * @throws If the command fails
 */
export async function runCommand(command: string, cwd: string): Promise<string> {
  const promise = execAsync(command, {
    cwd,
    encoding: "utf8",
    windowsHide: true,
    env: { ...process.env, NO_COLOR: "1", FORCE_COLOR: "0" },
  });
  // Close stdin straight away so commands don't wait for user input
  promise.child.stdin?.end();
  const { stdout } = await promise;
  return stdout.trim();
}

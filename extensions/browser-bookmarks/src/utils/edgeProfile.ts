import { stat } from "node:fs/promises";
import { spawn } from "node:child_process";
import { join } from "node:path";

export function edgeArguments(profile: string, url: string, newWindow: boolean) {
  if (!/^(Default|Profile [0-9]+)$/.test(profile)) throw new Error("Invalid Edge profile");
  const target = new URL(url);
  if (!["http:", "https:", "file:", "edge:"].includes(target.protocol)) throw new Error("Unsupported bookmark URL");
  return [`--profile-directory=${profile}`, ...(newWindow ? ["--new-window"] : []), target.href];
}

export async function openEdgeProfile(
  appPath: string,
  userDataPath: string,
  profile: string,
  url: string,
  newWindow: boolean,
) {
  const executable = join(appPath, "Contents", "MacOS", "Microsoft Edge");
  const args = edgeArguments(profile, url, newWindow);
  // Edge would create a new profile if the cached directory disappeared.
  const directory = await stat(join(userDataPath, profile));
  if (!directory.isDirectory()) throw new Error("Edge profile unavailable");
  await new Promise<void>((resolve, reject) => {
    const child = spawn(executable, args, { detached: true, stdio: "ignore" });
    child.once("error", reject);
    child.once("spawn", () => {
      child.unref();
      resolve();
    });
  });
}

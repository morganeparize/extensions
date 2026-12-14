import {
  closeMainWindow,
  environment,
  showHUD,
  updateCommandMetadata,
} from "@raycast/api";
import { execFile } from "node:child_process";
import { chmod } from "node:fs/promises";
import { join } from "node:path";
import { promisify } from "node:util";

async function runHelper(options: string[]) {
  const binary = join(environment.assetsPath, "airpods");
  // Raycast copies assets without the executable bit.
  await chmod(binary, 0o755);
  const { stdout } = await promisify(execFile)(binary, options, {
    timeout: 10000,
  });
  return stdout.trim();
}

let pendingRead: Promise<string> | undefined;

export function currentMode() {
  // Clear the previous toggle command's persistent subtitle.
  void updateCommandMetadata({ subtitle: null }).catch(console.error);
  pendingRead ??= runHelper(["--current"]).finally(() => {
    pendingRead = undefined;
  });
  return pendingRead;
}

export async function activateMode(mode: string, preview = true) {
  await pendingRead?.catch(() => undefined);
  await closeMainWindow({ clearRootSearch: true });
  await switchMode([mode], preview);
}

export async function switchMode(options: string[], preview: boolean) {
  try {
    const mode = await runHelper(options);
    if (options.length === 0) await updateCommandMetadata({ subtitle: mode });
    if (preview) await showHUD(mode);
  } catch (error) {
    const message =
      (error as { stderr?: string }).stderr?.trim() || "AirPods control failed";
    await showHUD(message);
  }
}

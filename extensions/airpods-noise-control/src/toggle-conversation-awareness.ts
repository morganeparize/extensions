import { closeMainWindow, getPreferenceValues } from "@raycast/api";
import { switchMode } from "./local";

export default async function main() {
  const prefs = getPreferenceValues<Preferences.ToggleConversationAwareness>();
  await closeMainWindow();
  await switchMode([], prefs.showHudCA);
}

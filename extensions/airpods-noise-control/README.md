# AirPods Noise Control (Local)

Local macOS 27 build of chrahe’s Raycast extension. The commands use a Swift Accessibility helper. The upstream AppleScript is retained for reference and is not executed.

## Install

With Raycast, Node 26 and Xcode command line tools installed, run `npm ci`, then `npm run dev` from this directory. Stop the watcher after Raycast registers the commands. Run `npm run dev` again after changing Swift sources. The helper is compiled for the current Mac.

Show Sound in the menu bar, allow Raycast in Accessibility settings, and select the AirPods as the audio output. Run **Choisir le mode des AirPods** and select Transparency, Adaptive or Noise Cancellation. The checkmark reads the active mode on open. Selecting the current mode leaves it unchanged. Search for **Transparence**, **Adaptatif**, or **Réduction du bruit** in Raycast to activate that mode directly. **Toggle AirPods Conversation Awareness** requires a device that exposes the corresponding controls.

## Behavior

The helper finds the active output and its disclosure triangle by accessibility identifier in the Sound menu. It matches the section and requested controls against Control Center’s installed translations and confirms selection before reporting success. macOS updates can change these identifiers or resources.

Run `npm run build` for the native and Raycast builds. The upstream `npm test` suite covers OS version detection only. Verify the local commands in Raycast with a connected pair and check all three modes in the Sound menu.

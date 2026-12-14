import {
  Action,
  ActionPanel,
  Icon,
  List,
  Color,
  getPreferenceValues,
} from "@raycast/api";
import { usePromise } from "@raycast/utils";
import { activateMode, currentMode } from "./local";

const modes = [
  { title: "Transparence", key: "Transparency", icon: Icon.Person },
  { title: "Adaptatif", key: "Adaptive", icon: Icon.Stars },
  { title: "Réduction du bruit", key: "Noise Cancellation", icon: Icon.Shield },
];

export default function AirPodsModes() {
  const { showHudNC } = getPreferenceValues<Preferences.Index>();
  const { data: active, isLoading } = usePromise(currentMode);
  return (
    <List
      isLoading={isLoading}
      navigationTitle="Mode d’écoute des AirPods"
      searchBarPlaceholder="Rechercher un mode d’écoute…"
    >
      {modes.map(({ title, key, icon }) => (
        <List.Item
          key={key}
          title={title}
          icon={icon}
          keywords={[key]}
          accessories={
            active === key
              ? [
                  {
                    icon: { source: Icon.Checkmark, tintColor: Color.Green },
                    tooltip: "Mode actif",
                  },
                ]
              : []
          }
          actions={
            <ActionPanel>
              <Action
                title="Activer"
                onAction={() => activateMode(key, showHudNC)}
              />
            </ActionPanel>
          }
        />
      ))}
    </List>
  );
}

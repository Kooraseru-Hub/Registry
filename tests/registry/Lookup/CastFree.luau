--!strict

const Registry = require("@game/ReplicatedStorage/Registry")

--- Checks the real constructor, singleton keys and broad dictionaries.
local function run(): boolean
	const entries = {
		Count = 42,
		Enabled = false,
		Settings = { Limit = 12 },
	}
	const registry: Registry.Registry<"Count" | "Enabled" | "Settings"> = Registry.Register(entries)

	const count, countOk = registry:Get("Count")
	const enabled, enabledOk = registry:Get("Enabled")
	const settings, settingsOk = registry:Get("Settings")

	entries.Count = 43
	const changed, changedOk = registry:Get("Count")

	const dynamic: { [string]: number } = { Count = 1 }
	const dictionary: Registry.Registry<string> = Registry.Register(dynamic)
	const value, valueOk = dictionary:Get("Count")
	const missing, missingOk = dictionary:Get("Missing")

	return countOk and count == 42 and enabledOk and enabled == false
		and settingsOk and settings == entries.Settings
		and changedOk and changed == 43 and valueOk and value == 1
		and not missingOk and type(missing) == "string"
end

return run

--!strict

const Registry = require("@game/ReplicatedStorage/Registry")

--- Checks ordinary value inference, union keys, and preservation of module lookup behavior.
local function run(): boolean
	const entries = {
		Count = 42,
		Enabled = false,
		Settings = { Limit = 12 },
		Callback = function(value: number): number
			return value + 1
		end,
		Module = script.Parent.Fixtures.Scalar,
	}
	const registry = Registry.Register(entries)

	const count: number | string, countOk = registry:Get("Count")
	const enabled: boolean | string, enabledOk = registry:Get("Enabled")
	const settings: { Limit: number } | string, settingsOk = registry:Get("Settings")
	const callback: ((number) -> number) | string, callbackOk = registry:Get("Callback")
	const moduleValue: unknown, moduleOk = registry:Get("Module")

	const key: "Count" | "Enabled" = if enabled == false then "Count" else "Enabled"
	const dynamic: number | boolean | string, dynamicOk = registry:Get(key)
	const dictionary: { [string]: number? } = { First = 7 }
	const broad = Registry.Register(dictionary)
	const first: number | string | nil, firstOk = broad:Get("First")
	dictionary.First = nil
	const missing: number | string | nil, missingOk = broad:Get("First")

	-- Negative analysis checks (uncomment individually):
	-- local wrong: boolean = registry:Get("Count")
	-- registry:Get("Missing")

	return countOk and count == 42 and enabledOk and enabled == false
		and settingsOk and type(settings) == "table" and settings.Limit == 12
		and callbackOk and type(callback) == "function" and callback(2) == 3
		and moduleOk and moduleValue == 1 and dynamicOk and dynamic == 42
		and firstOk and first == 7 and not missingOk and type(missing) == "string"
end

return table.freeze({ Run = run })

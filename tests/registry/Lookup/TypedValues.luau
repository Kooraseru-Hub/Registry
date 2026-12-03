--!strict

--- Preserves directly registered values while keeping potentially lazy module exports unknown.
type function resolveValue(Value)
	const pending = { Value }

	while #pending > 0 do
		const candidate = table.remove(pending)
		if not candidate then
			break
		end
		if candidate:is("union") then
			for _, component in candidate:components() do
				table.insert(pending, component)
			end
		elseif not (candidate:is("number") or candidate:is("string") or candidate:is("boolean")
			or candidate:is("singleton") or candidate:is("nil") or candidate:is("table")
			or candidate:is("function") or candidate:is("thread") or candidate:is("buffer")
			or candidate:is("never")) then
			return types.unknown
		end
	end

	return types.unionof(Value, types.string)
end

type Resolved<Value> = resolveValue<Value>

type TypedRegistry<Entries> = {
	read Get: <Path>(self: unknown, path: Path & keyof<Entries>) -> (Resolved<index<Entries, Path>>, boolean),
}

type Entries = {
	Count: number,
	Enabled: boolean,
	Settings: { Limit: number },
	Callback: (number) -> number,
	Module: ModuleScript,
}

--- Verifies the proposed call-site contract independently of its implementation.
local function probe(registry: TypedRegistry<Entries>, key: "Count" | "Enabled"): boolean
	const count: number | string, countOk = registry:Get("Count")
	const enabled: boolean | string, enabledOk = registry:Get("Enabled")
	const settings: { Limit: number } | string, settingsOk = registry:Get("Settings")
	const callback: ((number) -> number) | string, callbackOk = registry:Get("Callback")
	const moduleValue, moduleOk = registry:Get("Module")
	const dynamic: number | boolean | string, dynamicOk = registry:Get(key)

	-- Uncomment individually for negative analysis tests.
	-- local wrong: boolean = registry:Get("Count")
	-- registry:Get("Missing")

	return countOk and count == 42 and enabledOk and enabled == false
		and settingsOk and type(settings) == "table" and settings.Limit == 12
		and callbackOk and type(callback) == "function" and callback(2) == 3
		and moduleOk and moduleValue == 1 and dynamicOk and dynamic == 42
end

return probe

-- source/Registry.luau
--!strict

--- ModuleScript exports and caller-supplied values remain opaque until narrowed.
type function opaqueValue()
	return types.unknown
end

type DynamicValue = opaqueValue<>

const loadModule: (ModuleScript) -> DynamicValue = require

export type Resolvable<Entries> = keyof<Entries>

export type Registry<Path> = {
	read Get: (self: Registry<Path>, path: Path) -> (DynamicValue, boolean),
}

--- Registers values and ModuleScripts under typed paths. ModuleScripts load on lookup.
local function register<Entries>(entries: Entries): Registry<Resolvable<Entries>>
	if type(entries) ~= "table" then
		error("Registry entries must be a table", 2)
	end
	const modules: { read [string]: DynamicValue } = entries

	const loaded: { [string]: { module: ModuleScript, value: DynamicValue } } = {}

	--- Get the current registration, loading and caching a ModuleScript export when needed.
	local function get(_: Registry<Resolvable<Entries>>, path: Resolvable<Entries>): (DynamicValue, boolean)
		if type(path) ~= "string" then
			return `Unknown Registry path: {path}`, false
		end
		const key: string = path
		const value = modules[key]
		if value == nil then
			loaded[key] = nil
			return `Unknown Registry path: {path}`, false
		end
		const cached = loaded[key]
		if cached and cached.module == value then
			return cached.value, true
		end
		if cached then
			loaded[key] = nil
		end
		-- Protect the module load and cache the export only if the registration still points to this module.
		if typeof(value) == "Instance" and value:IsA("ModuleScript") then
			const success, result = xpcall(loadModule, function(reason: DynamicValue): string
				return debug.traceback(`Registry failed to load "{path}" ({value:GetFullName()}): {reason}`, 2)
			end, value)
			if success and modules[key] == value then
				loaded[key] = { module = value, value = result }
			end
			return result, success
		end
		return value, true
	end

	return table.freeze({ Get = get })
end

return table.freeze({ Register = register })

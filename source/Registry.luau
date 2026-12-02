-- source/Registry.luau
--!strict

const loadModule: (ModuleScript) -> unknown = require

export type Resolvable<Entries> = keyof<Entries>

export type Registry<Path> = {
	read Get: (self: Registry<Path>, path: Path) -> (unknown, boolean),
}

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

export type Resolved<Value> = resolveValue<Value>

export type TypedRegistry<Entries> = {
	read Get: <Path>(self: unknown, path: Path & Resolvable<Entries>) -> (Resolved<index<Entries, Path>>, boolean),
}

--- Registers values and ModuleScripts under typed paths. ModuleScripts load on lookup.
local function register<Entries>(entries: Entries): TypedRegistry<Entries>
	const modules = (entries :: unknown) :: { [string]: unknown }

	const loaded: { [string]: { module: ModuleScript, value: unknown } } = {}

	--- Get the current registration, loading and caching a ModuleScript export when needed.
	local function get(_: Registry<Resolvable<Entries>>, path: Resolvable<Entries>): (unknown, boolean)
		const key = (path :: unknown) :: string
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
			const success, result = xpcall(loadModule, function(reason: unknown): string
				return debug.traceback(`Registry failed to load "{path}" ({value:GetFullName()}): {reason}`, 2)
			end, value)
			if success and modules[key] == value then
				loaded[key] = { module = value, value = result }
			end
			return result, success
		end
		return value, true
	end

	return (table.freeze({ Get = get }) :: unknown) :: TypedRegistry<Entries>
end

return table.freeze({ Register = register })

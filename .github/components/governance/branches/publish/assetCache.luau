-- .github/components/governance/branches/publish/assetCache.luau
--!strict

const Hash = require("@formats/hash")
const Json = require("@formats/json")
const SvgAssets = require("@components/governance/branches/build/svgAssets")

const AssetCache = {}

--- Reuse a local SVG only if its declared source, bytes and sanitizer agree.
function AssetCache.Source(url: string, previousUrl: Json.Value, data: string?, digest: Json.Value): string?
	if previousUrl ~= url or not data or type(digest) ~= "string" or Hash.sha256(data) ~= digest then
		return nil
	end
	const ok, sanitized = pcall(SvgAssets.Sanitize, data)
	if not ok or sanitized ~= data then
		return nil
	end

	return data
end

--- Reuse an upload only when the generated PNG matches its published blob.
function AssetCache.Upload(blob: string, previous: Json.Value, url: Json.Value): string?
	if blob ~= previous or type(url) ~= "string" or not url:match("^upload://[%w]+%.png$") then
		return nil
	end

	return url
end

--- Separate new public badge bytes from private composer uploads at the legacy zoom.
--- Retain a previously published zoom for verified existing assets.
function AssetCache.PublicBadgeZoom(base: number, previous: Json.Value, accessible: boolean): number
	if type(previous) == "number" and (previous == base or previous == base + 1) then
		return if accessible then previous else base + 1
	end
	return base + 1
end

return table.freeze(AssetCache)

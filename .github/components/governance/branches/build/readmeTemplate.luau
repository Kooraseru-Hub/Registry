-- .github/components/governance/branches/build/readmeTemplate.luau
--!strict

const Fs = require("@std/fs")
const Json = require("@formats/json")
const Process = require("@lute/process")

const ReadmeTemplate = {}

--- Resolve organization styling and consumer-owned badge content once for this render.
function ReadmeTemplate.Badges(): { [string]: unknown }
	const result = Process.run({ "node", ".github/components/quality/reporting/badges.cjs" }, { timeout = 90 })
	assert(result.ok, "Badge styling resolution failed: " .. result.stderr)
	return Json.record(Json.decode(result.stdout))
end

--- Load the canonical asset inventory, including GitHub-only live image overrides.
function ReadmeTemplate.Github(): { [string]: string }
	const config = Json.record(Json.decode(Fs.readFileToString("config/branches/images.json")))
	const assets = Json.record(ReadmeTemplate.Badges().github)
	const images: { [string]: string } = {}

	for name, url in assets do
		assert(type(url) == "string", "Invalid README image URL")
		images[name] = url
	end

	for name, url in Json.record(config.github) do
		assert(type(url) == "string", "Invalid README image override")
		images[name] = url
	end

	return images
end

--- Read the PNG IHDR dimensions and derive the nearest proportional display width.
function ReadmeTemplate.PngWidth(path: string, height: number): number
	const file = Fs.open(path, "r")
	const header = buffer.create(33)
	const count = Fs.readIntoBuffer(file, header, 0, 33)
	Fs.close(file)
	assert(count == 33 and buffer.readstring(header, 0, 8) == "\137PNG\r\n\26\n", "Invalid PNG signature or truncated header")
	assert(buffer.readstring(header, 8, 8) == "\0\0\0\13IHDR", "Invalid PNG IHDR")
	-- PNG stores unsigned dimensions in network byte order; buffer reads are little-endian.
	const width = bit32.byteswap(buffer.readu32(header, 16))
	const intrinsicHeight = bit32.byteswap(buffer.readu32(header, 20))
	assert(width > 0 and width <= 2147483647 and intrinsicHeight > 0 and intrinsicHeight <= 2147483647, "Invalid PNG dimensions")
	assert(height > 0 and height % 1 == 0, "Invalid badge display height")

	return math.max(1, math.round(width * height / intrinsicHeight))
end

--- Render named images; DevForum requires both proportional width and target height.
function ReadmeTemplate.Images<T>(source: string, images: { [string]: T }, height: number?, missing: string?, widths: { [string]: number }?): string
	return (source:gsub("<img%s+[^>]+>", function(tag: string): string
		const name = tag:match('src="{{readme%.image%.([%w%-]+)}}"')
		if not name then
			return tag
		end
		const url = images[name]
		if name == missing and url == nil then
			return assert(tag:match('alt="([^"]+)"'), "Missing image alternative")
		end
		assert(type(url) == "string", "Missing README image: " .. name)

		-- Require native uploads for the forum and HTTPS references for GitHub.
		if height then
			assert(url:match("^upload://[%w]+%.png$"), "Invalid uploaded image")
		else
			assert(url:match("^https://") and not url:find('[<>"%c]'), "Invalid GitHub image")
		end

		-- Escape URL attributes and calculate the display dimensions.
		const escaped = url:gsub("&", "&amp;")
		local dimensions = ""

		-- Apply the explicit display dimensions only to badges, not the banner.
		if height and name ~= "banner" then
			const width = assert(assert(widths, "Missing DevForum PNG dimensions")[name], "Missing DevForum PNG width: " .. name)
			assert(width > 0 and width % 1 == 0, "Invalid badge display width")
			dimensions = string.format('width="%d" height="%d" ', width, height)
		end

		-- Construct the final escaped image attribute substitution.
		const replacement = dimensions .. 'src="' .. escaped .. '"'

		return (tag:gsub('src="{{readme%.image%.[%w%-]+}}"', function(): string
			return replacement
		end))
	end))
end

return table.freeze(ReadmeTemplate)

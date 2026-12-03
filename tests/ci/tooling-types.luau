--!strict

const Json = require("@formats/json")
const ConflictPolicy = require("@components/distribution/releases/build/conflictPolicy")
const ReleaseAssets = require("@components/distribution/releases/build/releaseAssets")

const decoded = Json.record(Json.decode('{"assets":["first","second"]}'))
const assets = Json.strings(decoded.assets, "invalid assets")
assert(#assets == 2 and assets[1] == "first" and assets[2] == "second")
assert(#Json.strings({}, "invalid assets") == 0)
assert(not pcall(Json.strings, "bad", "invalid assets"))
assert(not pcall(Json.strings, { key = "value" }, "invalid assets"))
assert(not pcall(Json.strings, { "first", false }, "invalid assets"))
assert(not pcall(Json.strings, { [1] = "first", [3] = "third" }, "invalid assets"))
assert(ConflictPolicy.Parse(nil, "fixture") == "replace")
assert(ConflictPolicy.Parse("skip", "fixture") == "skip")
assert(ConflictPolicy.Parse("fail", "fixture") == "fail")
assert(ConflictPolicy.Parse("replace", "fixture") == "replace")
assert(not pcall(ConflictPolicy.Parse, 42, "fixture"))
assert(not pcall(ConflictPolicy.Parse, "invalid", "fixture"))
assert(#ReleaseAssets.Stage({}, "unused", "") == 0)

print("Tooling type contracts passed")

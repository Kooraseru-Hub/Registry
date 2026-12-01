-- .github/components/governance/branches/publish/run.luau
--!strict

const Process = require("@lute/process")
const Fs = require("@std/fs")
const ForumPublisher = require("./forumPublisher")
const SvgAssets = require("@components/governance/branches/build/svgAssets")

const directory = "build/github/branches/main"
const mode = Process.env.DEVFORUM_MODE or "draft"
const key = Process.env.DEVFORUM_UPLOAD_KEY or ""
const client = Process.env.DEVFORUM_UPLOAD_CLIENT or ""
const branch = Process.env.CI_DEFAULT_BRANCH
const approved = Process.env.DEVFORUM_APPROVAL
assert(mode == "draft" or mode == "post" or mode == "sync", "Invalid DevForum mode")

-- Synchronize protected source pushes or explicitly requested successful benchmark runs.
-- Other manual delivery still requires approval.
if mode ~= "draft" then
	const event = if mode == "sync" and Process.env.CI_BENCHMARK_SYNC ~= "true" then "push" else "workflow_dispatch"

	if Process.env.GITHUB_ACTIONS ~= "true" or Process.env.GITHUB_EVENT_NAME ~= event
		or Process.env.ACT == "true" or not branch or Process.env.GITHUB_REF ~= `refs/heads/{branch}`
		or key == "" or client == "" then
		error("Forum delivery requires a protected default-branch event", 0)
	end

	if mode == "post" then
		assert(approved and #approved == 64 and approved:match("^%x+$"), "Manual forum delivery requires exact draft approval")
	end
else
	assert(key == "" and client == "", "Draft must not receive forum credentials")
end

-- The workflow fetches the previous generated main commit into FETCH_HEAD.
if Fs.exists(`{directory}/state/benchmarks/latest.json`) then
	SvgAssets.StageCharts(`{directory}/benchmarks`, `{directory}/benchmarks/devforum`)
end

ForumPublisher.Run(directory, true, key, client, mode, approved)

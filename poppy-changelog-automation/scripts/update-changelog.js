#!/usr/bin/env node
/**
 * Poppy changelog automation.
 *
 * 1. Reads the App Store version + release notes via the public iTunes Lookup API.
 * 2. If the version is new, categorizes the notes into Feature / Improvement / Fix / Backend.
 *    - Uses the Anthropic API when ANTHROPIC_API_KEY is set (best quality).
 *    - Falls back to a keyword heuristic when no key is present.
 * 3. Writes the new entry into data/changelog.json (newest first).
 * 4. Posts an announcement to the Discord webhook.
 *
 * No npm dependencies. Requires Node 18+ (built-in fetch).
 *
 * Env vars:
 *   APP_ID                 App Store numeric id        (default 6751168744 = Poppy)
 *   COUNTRY                Storefront                  (default "us")
 *   CHANGELOG_PATH         Path to changelog.json      (default ./data/changelog.json)
 *   DISCORD_WEBHOOK_URL    Discord incoming webhook     (optional — skips Discord if unset)
 *   ANTHROPIC_API_KEY      Enables LLM categorization   (optional)
 *   ANTHROPIC_MODEL        Model id                    (default claude-haiku-4-5-20251001)
 *   DRY_RUN                "true" = don't write/post, just print
 */

const fs = require("fs")
const path = require("path")

const APP_ID = process.env.APP_ID || "6751168744"
const COUNTRY = process.env.COUNTRY || "us"
const CHANGELOG_PATH =
    process.env.CHANGELOG_PATH ||
    path.join(__dirname, "..", "data", "changelog.json")
const DISCORD_WEBHOOK_URL = process.env.DISCORD_WEBHOOK_URL || ""
const ANTHROPIC_API_KEY = process.env.ANTHROPIC_API_KEY || ""
const ANTHROPIC_MODEL =
    process.env.ANTHROPIC_MODEL || "claude-haiku-4-5-20251001"
const DRY_RUN = String(process.env.DRY_RUN || "").toLowerCase() === "true"
// ANNOUNCE_ONLY posts the newest entry already in changelog.json to Discord
// without touching the file. Used by the "draft & approve" flow after a PR merges.
const ANNOUNCE_ONLY =
    String(process.env.ANNOUNCE_ONLY || "").toLowerCase() === "true"

const VALID_TAGS = ["Feature", "Improvement", "Fix", "Backend"]
const TAG_EMOJI = {
    Feature: "✨",
    Improvement: "⚡",
    Fix: "🐛",
    Backend: "🔧",
}

function log(...args) {
    console.log("[changelog]", ...args)
}

function setOutput(key, value) {
    // Expose results to GitHub Actions when running there.
    if (process.env.GITHUB_OUTPUT) {
        fs.appendFileSync(process.env.GITHUB_OUTPUT, `${key}=${value}\n`)
    }
}

function formatDate(iso) {
    const d = new Date(iso)
    return d.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
        timeZone: "UTC",
    })
}

async function fetchAppInfo() {
    const url = `https://itunes.apple.com/lookup?id=${APP_ID}&country=${COUNTRY}`
    const res = await fetch(url, { headers: { "User-Agent": "poppy-changelog-bot" } })
    if (!res.ok) throw new Error(`iTunes lookup failed: ${res.status}`)
    const data = await res.json()
    if (!data.results || data.results.length === 0) {
        throw new Error("No app found for that id/country")
    }
    const r = data.results[0]
    return {
        version: r.version,
        date: formatDate(r.currentVersionReleaseDate),
        releaseNotes: r.releaseNotes || "",
        trackName: r.trackName,
        appUrl: r.trackViewUrl,
        icon: r.artworkUrl100,
    }
}

/** Pull the bullet lines out of an App Store release-notes blob. */
function extractRawItems(notes) {
    return notes
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter((l) => /^[-•*]\s+/.test(l))
        .map((l) => l.replace(/^[-•*]\s+/, "").trim())
        .filter(Boolean)
}

function titleCase(str) {
    return str
        .toLowerCase()
        .replace(/\b\w/g, (c) => c.toUpperCase())
        .trim()
}

/** Keyword heuristic — used when no Anthropic key is provided. */
function heuristicCategorize(rawItems) {
    const classify = (text) => {
        const t = text.toLowerCase()
        if (/(backend|infrastructur|server|sync engine|optimi[sz]ation|under the hood)/.test(t))
            return "Backend"
        if (/(bug|crash|fix|fixes|broken|issue)/.test(t)) return "Fix"
        if (/(improv|snappier|faster|speed|better|polish|cleaner|smarter|refine|redesign|reliab|smoother|enhanc)/.test(t))
            return "Improvement"
        return "Feature"
    }
    return rawItems.map((raw) => {
        const colon = raw.indexOf(":")
        let title, description
        if (colon > 0 && colon < 48) {
            title = titleCase(raw.slice(0, colon))
            description = raw.slice(colon + 1).trim()
        } else {
            const firstSentence = raw.split(/(?<=[.!?])\s/)[0]
            title = titleCase(firstSentence.split(" ").slice(0, 5).join(" "))
            description = raw
        }
        if (description && !/[.!?]$/.test(description)) description += "."
        return { tag: classify(raw), title, description, image: "" }
    })
}

/** LLM categorization via the Anthropic Messages API. */
async function llmCategorize(notes) {
    const system =
        "You convert raw App Store release notes for the app \"Poppy\" into structured changelog entries. " +
        "Return ONLY valid JSON: an array of objects with keys tag, title, description. " +
        `tag must be exactly one of: ${VALID_TAGS.join(", ")}. ` +
        "Use Feature for brand-new capabilities, Improvement for refinements/speed/polish of existing things, " +
        "Fix for bug fixes and reliability, Backend for under-the-hood/infrastructure work. " +
        "title is 2-4 words, Title Case. description is one friendly, concise sentence in Poppy's voice. " +
        "Keep one entry per distinct change. Do not invent changes."

    const examples =
        'Example input:\n"- WHATSAPP: Link your WhatsApp account so Poppy can summarize messages\\n- NEW ONBOARDING: A better way to understand Poppy\\n- BUG FIXES: Various interface polishes for reliability"\n' +
        'Example output:\n[{"tag":"Feature","title":"WhatsApp support","description":"Link your WhatsApp account so Poppy can summarize the important messages you need to know."},' +
        '{"tag":"Improvement","title":"New onboarding","description":"A better way to understand how Poppy really helps you in your life."},' +
        '{"tag":"Fix","title":"UI and reliability fixes","description":"Various interface polishes to make Poppy even more reliable."}]'

    const res = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: {
            "content-type": "application/json",
            "x-api-key": ANTHROPIC_API_KEY,
            "anthropic-version": "2023-06-01",
        },
        body: JSON.stringify({
            model: ANTHROPIC_MODEL,
            max_tokens: 1500,
            system,
            messages: [
                {
                    role: "user",
                    content: `${examples}\n\nNow do the same for these release notes:\n"""${notes}"""\n\nReturn only the JSON array.`,
                },
            ],
        }),
    })
    if (!res.ok) {
        const body = await res.text()
        throw new Error(`Anthropic API error ${res.status}: ${body}`)
    }
    const data = await res.json()
    const text = (data.content || [])
        .map((c) => c.text || "")
        .join("")
        .trim()
    const jsonMatch = text.match(/\[[\s\S]*\]/)
    if (!jsonMatch) throw new Error("LLM did not return a JSON array")
    const parsed = JSON.parse(jsonMatch[0])
    return parsed
        .filter((it) => it && it.title && it.description)
        .map((it) => ({
            tag: VALID_TAGS.includes(it.tag) ? it.tag : "Feature",
            title: String(it.title).trim(),
            description: String(it.description).trim(),
            image: "",
        }))
}

async function categorize(notes) {
    const rawItems = extractRawItems(notes)
    if (ANTHROPIC_API_KEY) {
        try {
            const items = await llmCategorize(notes)
            if (items.length > 0) {
                log(`Categorized ${items.length} items via Anthropic (${ANTHROPIC_MODEL}).`)
                return items
            }
            log("LLM returned no items; falling back to heuristic.")
        } catch (e) {
            log("LLM categorization failed, falling back to heuristic:", e.message)
        }
    }
    const items = heuristicCategorize(rawItems)
    log(`Categorized ${items.length} items via heuristic.`)
    return items
}

async function postToDiscord(app, items) {
    if (!DISCORD_WEBHOOK_URL) {
        log("No DISCORD_WEBHOOK_URL set — skipping Discord post.")
        return
    }
    const description = items
        .map(
            (it) =>
                `${TAG_EMOJI[it.tag] || "•"} **${it.title}** — ${it.description}`
        )
        .join("\n")

    const payload = {
        username: "Poppy",
        avatar_url: app.icon,
        embeds: [
            {
                title: `Poppy v${app.version} is out`,
                url: app.appUrl,
                description,
                color: 0x702323,
                footer: { text: `Update your app on the App Store` },
                timestamp: new Date().toISOString(),
            },
        ],
    }

    if (DRY_RUN) {
        log("DRY_RUN — would post to Discord:", JSON.stringify(payload, null, 2))
        return
    }
    const res = await fetch(DISCORD_WEBHOOK_URL, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(payload),
    })
    if (!res.ok) {
        const body = await res.text()
        throw new Error(`Discord post failed ${res.status}: ${body}`)
    }
    log("Posted to Discord.")
}

async function main() {
    const app = await fetchAppInfo()
    log(`App Store reports v${app.version} (${app.date}).`)

    const store = JSON.parse(fs.readFileSync(CHANGELOG_PATH, "utf8"))
    if (!Array.isArray(store.versions)) store.versions = []

    // Approval flow: just announce the newest entry already in the file.
    if (ANNOUNCE_ONLY) {
        const latest = store.versions[0]
        if (!latest) {
            log("changelog.json is empty — nothing to announce.")
            return
        }
        log(`Announcing v${latest.version} to Discord.`)
        await postToDiscord(
            { ...app, version: latest.version },
            latest.items
        )
        return
    }

    if (store.versions.some((v) => v.version === app.version)) {
        log(`v${app.version} already in changelog — nothing to do.`)
        setOutput("updated", "false")
        return
    }

    const items = await categorize(app.releaseNotes)
    if (items.length === 0) {
        log("No items parsed from release notes — skipping.")
        setOutput("updated", "false")
        return
    }

    const entry = { version: app.version, date: app.date, items }
    store.versions.unshift(entry)

    if (DRY_RUN) {
        log("DRY_RUN — new entry that would be written:")
        console.log(JSON.stringify(entry, null, 2))
    } else {
        fs.writeFileSync(CHANGELOG_PATH, JSON.stringify(store, null, 2) + "\n")
        log(`Wrote v${app.version} to ${CHANGELOG_PATH}.`)
    }

    await postToDiscord(app, items)

    setOutput("updated", "true")
    setOutput("version", app.version)
    log("Done.")
}

if (require.main === module) {
    main().catch((err) => {
        console.error("[changelog] FATAL:", err)
        process.exit(1)
    })
}

module.exports = {
    main,
    extractRawItems,
    heuristicCategorize,
    formatDate,
    titleCase,
}

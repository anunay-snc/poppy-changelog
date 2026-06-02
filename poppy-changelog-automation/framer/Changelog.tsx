import React, { useState, useEffect } from "react"
import { addPropertyControls, ControlType } from "framer"

// ─────────────────────────────────────────────────────────────
//  Poppy Changelog — auto-updating version
//
//  Versions are no longer hardcoded. They load from a JSON file
//  that the GitHub Action keeps in sync with the App Store.
//  Set the URL in Framer's property panel (Data Source > URL).
//
//  The FALLBACK_VERSIONS below render instantly and are used if
//  the network request fails, so the component never shows blank.
// ─────────────────────────────────────────────────────────────

const FALLBACK_VERSIONS = [
    {
        version: "0.7.3",
        date: "May 27, 2025",
        items: [
            { tag: "Feature", title: "Apple Watch app", description: "Poppy now lives on your wrist with a brand-new Apple Watch app to quickly access briefings.", image: "" },
            { tag: "Feature", title: "Shared calendars", description: "You can now add events directly to your shared calendars.", image: "" },
            { tag: "Improvement", title: "Snappier reminders", description: "Reminders mark complete instantly, no waiting around.", image: "" },
            { tag: "Feature", title: "Walking routes", description: "See elevation along your walking routes in Maps.", image: "" },
            { tag: "Improvement", title: "Mac companion", description: "Polished design, and Poppy now reliably starts at login.", image: "" },
            { tag: "Improvement", title: "Improved briefings", description: "Poppy should be even more accurate with briefings and suggestions.", image: "" },
            { tag: "Fix", title: "Bug fixes", description: "Polishes to make Poppy even more reliable, directly addressing some of the bugs reported here.", image: "" },
        ],
    },
]

function Changelog(props) {
    const {
        dataUrl,
        accentColor,
        lineColor,
        bgColor,
        textColor,
        mutedColor,
        featureColor,
        fixColor,
        improvementColor,
        backendColor,
        titleFont,
        titleItalic,
        descriptionFont,
        descriptionItalic,
        descriptionBold,
        metaFont,
        showFilters,
        showLine,
        showVersion,
        showDate,
        showTag,
        entrySpacing,
        versionSpacing,
        titleSize,
        descriptionSize,
        metaSize,
        padding,
        filterAllLabel,
        filterFeatureLabel,
        filterFixLabel,
        filterImprovementLabel,
        filterBackendLabel,
        monoMeta,
        monoVersion,
        monoVersionBold,
        monoVersionItalic,
        coloredTags,
        showHeader,
        headerTitle,
        headerSubtitle,
        headerTitleSize,
        headerSubtitleSize,
    } = props

    const [filter, setFilter] = useState("All")
    const [versions, setVersions] = useState(FALLBACK_VERSIONS)

    // Load versions from the remote JSON. Cache-bust so new releases
    // appear without waiting on CDN caching.
    useEffect(() => {
        if (!dataUrl) return
        let cancelled = false
        const url = dataUrl + (dataUrl.includes("?") ? "&" : "?") + "t=" + Date.now()
        fetch(url)
            .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
            .then((data) => {
                const list = Array.isArray(data) ? data : data.versions
                if (!cancelled && Array.isArray(list) && list.length > 0) {
                    setVersions(list)
                }
            })
            .catch(() => {
                /* keep FALLBACK_VERSIONS on any error */
            })
        return () => {
            cancelled = true
        }
    }, [dataUrl])

    const tagColorMap = {
        All: accentColor,
        Feature: featureColor,
        Fix: fixColor,
        Improvement: improvementColor,
        Backend: backendColor,
    }

    function toRgba(color, alpha) {
        const rgbaMatch = color.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/)
        if (rgbaMatch) {
            return `rgba(${rgbaMatch[1]},${rgbaMatch[2]},${rgbaMatch[3]},${alpha})`
        }
        const hex = color.replace("#", "")
        const r = parseInt(hex.substring(0, 2), 16)
        const g = parseInt(hex.substring(2, 4), 16)
        const b = parseInt(hex.substring(4, 6), 16)
        return `rgba(${r},${g},${b},${alpha})`
    }

    const filters = [
        { key: "All", label: filterAllLabel },
        { key: "Feature", label: filterFeatureLabel },
        { key: "Fix", label: filterFixLabel },
        { key: "Improvement", label: filterImprovementLabel },
        { key: "Backend", label: filterBackendLabel },
    ]

    const monoFontFamily = "Reckless Standard M, monospace"
    const chipFont = monoMeta ? monoFontFamily : metaFont

    const resetStyle = {
        textAlign: "left",
        WebkitFontSmoothing: "antialiased",
        MozOsxFontSmoothing: "grayscale",
    }

    const filteredVersions = versions
        .map((v) => ({
            ...v,
            items:
                filter === "All"
                    ? v.items
                    : (v.items || []).filter((item) => item.tag === filter),
        }))
        .filter((v) => v.items && v.items.length > 0)

    return (
        <div
            style={{
                width: "100%",
                fontFamily: descriptionFont,
                color: textColor,
                background: bgColor,
                padding: padding,
                boxSizing: "border-box",
                textAlign: "left",
                WebkitFontSmoothing: "antialiased",
                MozOsxFontSmoothing: "grayscale",
                opacity: 1,
            }}
        >
            {/* ─── Header ─────────────────────────────── */}
            {showHeader && (
                <div style={{ marginBottom: 40, textAlign: "left" }}>
                    <h1
                        style={{
                            ...resetStyle,
                            fontSize: headerTitleSize,
                            fontFamily: titleFont,
                            fontWeight: 800,
                            color: textColor,
                            margin: "0 0 10px 0",
                            letterSpacing: "-0.035em",
                            lineHeight: 1.1,
                            opacity: 1,
                        }}
                    >
                        {headerTitle}
                    </h1>
                    {headerSubtitle && (
                        <p
                            style={{
                                ...resetStyle,
                                fontSize: descriptionSize,
                                fontFamily: descriptionFont,
                                fontWeight: 600,
                                color: mutedColor,
                                margin: 0,
                                lineHeight: 1.55,
                                letterSpacing: "-0.01em",
                                maxWidth: 480,
                                opacity: 1,
                            }}
                        >
                            {headerSubtitle}
                        </p>
                    )}
                </div>
            )}

            {/* ─── Filters ────────────────────────────── */}
            {showFilters && (
                <div
                    style={{
                        display: "flex",
                        gap: 6,
                        marginBottom: 40,
                        flexWrap: "wrap",
                        textAlign: "left",
                    }}
                >
                    {filters.map((f) => {
                        const isActive = filter === f.key
                        const chipColor = tagColorMap[f.key] || accentColor
                        const activeBg = coloredTags
                            ? toRgba(chipColor, 0.12)
                            : "rgba(0,0,0,0.10)"
                        const activeColor = coloredTags ? chipColor : textColor

                        return (
                            <button
                                key={f.key}
                                onClick={() => setFilter(f.key)}
                                style={{
                                    padding: "4px 14px",
                                    borderRadius: 100,
                                    border: "none",
                                    fontSize: metaSize,
                                    fontWeight: isActive ? 800 : 600,
                                    cursor: "pointer",
                                    fontFamily: chipFont,
                                    letterSpacing: "-0.01em",
                                    lineHeight: "1.5",
                                    background: isActive
                                        ? activeBg
                                        : "rgba(0,0,0,0.05)",
                                    color: isActive ? activeColor : mutedColor,
                                    outline: "none",
                                    textAlign: "center",
                                    WebkitFontSmoothing: "antialiased",
                                    opacity: 1,
                                }}
                            >
                                {f.label}
                            </button>
                        )
                    })}
                </div>
            )}

            {/* ─── Version Groups ──────────────────────── */}
            <div style={{ textAlign: "left" }}>
                {filteredVersions.map((versionGroup, vi) => {
                    const isLastVersion = vi === filteredVersions.length - 1

                    return (
                        <div
                            key={"version-" + vi}
                            style={{
                                position: "relative",
                                textAlign: "left",
                                paddingBottom: isLastVersion
                                    ? 0
                                    : versionSpacing,
                            }}
                        >
                            {(showVersion || showDate) && (
                                <div
                                    style={{
                                        display: "flex",
                                        alignItems: "center",
                                        justifyContent: "space-between",
                                        marginBottom: 20,
                                        gap: 8,
                                    }}
                                >
                                    {showVersion &&
                                        versionGroup.version &&
                                        versionGroup.version.trim() !== "" && (
                                            <span
                                                style={{
                                                    fontFamily: monoVersion
                                                        ? monoFontFamily
                                                        : metaFont,
                                                    fontSize: metaSize,
                                                    fontWeight: monoVersion
                                                        ? monoVersionBold
                                                            ? 700
                                                            : 400
                                                        : 500,
                                                    fontStyle:
                                                        monoVersion &&
                                                        monoVersionItalic
                                                            ? "italic"
                                                            : "normal",
                                                    color: textColor,
                                                    letterSpacing: monoVersion
                                                        ? "0.01em"
                                                        : "-0.02em",
                                                    WebkitFontSmoothing:
                                                        "antialiased",
                                                    display: "inline-block",
                                                    opacity: 1,
                                                }}
                                            >
                                                {monoVersion
                                                    ? `v${versionGroup.version}`
                                                    : `Version ${versionGroup.version}`}
                                            </span>
                                        )}

                                    {showDate && versionGroup.date && (
                                        <span
                                            style={{
                                                fontFamily: metaFont,
                                                fontSize: metaSize,
                                                fontWeight: 800,
                                                color: mutedColor,
                                                opacity: 0.45,
                                                letterSpacing: "-0.01em",
                                                WebkitFontSmoothing:
                                                    "antialiased",
                                                display: "inline-block",
                                                whiteSpace: "nowrap",
                                                flexShrink: 0,
                                            }}
                                        >
                                            {versionGroup.date}
                                        </span>
                                    )}
                                </div>
                            )}

                            {versionGroup.items.map((item, ii) => {
                                const tagColor =
                                    tagColorMap[item.tag] || accentColor
                                const tagBg = coloredTags
                                    ? toRgba(tagColor, 0.12)
                                    : "rgba(0,0,0,0.06)"
                                const isLastItem =
                                    ii === versionGroup.items.length - 1

                                return (
                                    <div
                                        key={"item-" + ii}
                                        style={{
                                            marginBottom: isLastItem
                                                ? 0
                                                : entrySpacing,
                                            textAlign: "left",
                                        }}
                                    >
                                        {showTag && item.tag && (
                                            <div style={{ marginBottom: 8 }}>
                                                <span
                                                    style={{
                                                        fontSize: metaSize,
                                                        fontFamily: monoMeta
                                                            ? monoFontFamily
                                                            : metaFont,
                                                        fontWeight: coloredTags
                                                            ? 800
                                                            : 600,
                                                        padding: "4px 14px",
                                                        borderRadius: 100,
                                                        lineHeight: "1.5",
                                                        border: "none",
                                                        background: tagBg,
                                                        color: coloredTags
                                                            ? tagColor
                                                            : mutedColor,
                                                        letterSpacing:
                                                            "-0.01em",
                                                        WebkitFontSmoothing:
                                                            "antialiased",
                                                        opacity: 1,
                                                        display: "inline-block",
                                                    }}
                                                >
                                                    {item.tag}
                                                </span>
                                            </div>
                                        )}

                                        {item.title && (
                                            <h3
                                                style={{
                                                    ...resetStyle,
                                                    fontSize: titleSize,
                                                    fontFamily: titleFont,
                                                    fontWeight: 800,
                                                    fontStyle: titleItalic
                                                        ? "italic"
                                                        : "normal",
                                                    color: textColor,
                                                    margin: "0 0 8px 0",
                                                    letterSpacing: "-0.03em",
                                                    lineHeight: 1.2,
                                                    opacity: 1,
                                                }}
                                            >
                                                {item.title}
                                            </h3>
                                        )}

                                        {item.description && (
                                            <p
                                                style={{
                                                    ...resetStyle,
                                                    fontSize: descriptionSize,
                                                    fontFamily: descriptionFont,
                                                    fontWeight: descriptionBold
                                                        ? 800
                                                        : 600,
                                                    fontStyle: descriptionItalic
                                                        ? "italic"
                                                        : "normal",
                                                    lineHeight: 1.6,
                                                    color: mutedColor,
                                                    margin: item.image
                                                        ? "0 0 16px 0"
                                                        : 0,
                                                    letterSpacing: "-0.01em",
                                                    maxWidth: 560,
                                                    opacity: 1,
                                                }}
                                            >
                                                {item.description}
                                            </p>
                                        )}

                                        {item.image && (
                                            <div
                                                style={{
                                                    marginTop: 14,
                                                    borderRadius: 12,
                                                    overflow: "hidden",
                                                    maxWidth: 560,
                                                    background:
                                                        "rgba(0,0,0,0.04)",
                                                }}
                                            >
                                                <img
                                                    src={item.image}
                                                    alt={item.title || ""}
                                                    style={{
                                                        width: "100%",
                                                        display: "block",
                                                        objectFit: "cover",
                                                    }}
                                                />
                                            </div>
                                        )}
                                    </div>
                                )
                            })}

                            {!isLastVersion && showLine && (
                                <div
                                    style={{
                                        position: "absolute",
                                        bottom: versionSpacing / 2,
                                        left: 0,
                                        right: 0,
                                        height: 1,
                                        background: lineColor,
                                        opacity: 1,
                                    }}
                                />
                            )}
                        </div>
                    )
                })}
            </div>
        </div>
    )
}

Changelog.defaultProps = {
    dataUrl:
        "https://raw.githubusercontent.com/YOUR_GITHUB_USER/poppy-changelog/main/data/changelog.json",
    accentColor: "#702323",
    lineColor: "rgba(0,0,0,0.08)",
    bgColor: "rgba(0,0,0,0)",
    textColor: "#1a1a1a",
    mutedColor: "#888888",
    featureColor: "#4A90D9",
    fixColor: "#702323",
    improvementColor: "#7C6AF5",
    backendColor: "#2A9D6E",
    titleFont: "Polymath Variable, system-ui, sans-serif",
    titleItalic: false,
    descriptionFont: "Polymath Variable, system-ui, sans-serif",
    descriptionItalic: false,
    descriptionBold: false,
    metaFont: "Polymath Variable, system-ui, sans-serif",
    coloredTags: true,
    showFilters: true,
    showLine: true,
    showVersion: true,
    showDate: true,
    showTag: true,
    entrySpacing: 28,
    versionSpacing: 56,
    titleSize: 18,
    descriptionSize: 16,
    metaSize: 14,
    padding: 24,
    filterAllLabel: "All",
    filterFeatureLabel: "Feature",
    filterFixLabel: "Fix",
    filterImprovementLabel: "Improvement",
    filterBackendLabel: "Backend",
    monoMeta: false,
    monoVersion: true,
    monoVersionBold: false,
    monoVersionItalic: false,
    showHeader: true,
    headerTitle: "What's new",
    headerSubtitle:
        "The latest from Poppy — new features, fixes, and what's happening under the hood.",
    headerTitleSize: 36,
    headerSubtitleSize: 16,
}

addPropertyControls(Changelog, {
    dataUrl: {
        type: ControlType.String,
        title: "Data Source",
        defaultValue:
            "https://raw.githubusercontent.com/YOUR_GITHUB_USER/poppy-changelog/main/data/changelog.json",
        description: "URL of the changelog JSON kept in sync by GitHub Actions.",
    },
    showHeader: {
        type: ControlType.Boolean,
        title: "Header",
        defaultValue: true,
        enabledTitle: "Show",
        disabledTitle: "Hide",
    },
    headerTitle: {
        type: ControlType.String,
        title: "Header Title",
        defaultValue: "What's new",
        hidden: (props) => !props.showHeader,
    },
    headerSubtitle: {
        type: ControlType.String,
        title: "Header Subtitle",
        defaultValue:
            "The latest from Poppy — new features, fixes, and what's happening under the hood.",
        displayTextArea: true,
        hidden: (props) => !props.showHeader,
    },
    headerTitleSize: {
        type: ControlType.Number,
        title: "Header Title Size",
        defaultValue: 36,
        min: 20,
        max: 72,
        step: 2,
        hidden: (props) => !props.showHeader,
    },
    headerSubtitleSize: {
        type: ControlType.Number,
        title: "Header Body Size",
        defaultValue: 16,
        min: 11,
        max: 24,
        step: 1,
        hidden: (props) => !props.showHeader,
    },
    showFilters: {
        type: ControlType.Boolean,
        title: "Filters",
        defaultValue: true,
        enabledTitle: "Show",
        disabledTitle: "Hide",
    },
    showLine: {
        type: ControlType.Boolean,
        title: "Separators",
        defaultValue: true,
        enabledTitle: "Show",
        disabledTitle: "Hide",
    },
    showTag: {
        type: ControlType.Boolean,
        title: "Tag Badge",
        defaultValue: true,
        enabledTitle: "Show",
        disabledTitle: "Hide",
    },
    showVersion: {
        type: ControlType.Boolean,
        title: "Version",
        defaultValue: true,
        enabledTitle: "Show",
        disabledTitle: "Hide",
    },
    showDate: {
        type: ControlType.Boolean,
        title: "Date",
        defaultValue: true,
        enabledTitle: "Show",
        disabledTitle: "Hide",
    },
    coloredTags: {
        type: ControlType.Boolean,
        title: "Colored Tags",
        defaultValue: true,
        enabledTitle: "Yes",
        disabledTitle: "No",
    },
    titleFont: {
        type: ControlType.String,
        title: "Title Font",
        defaultValue: "Polymath Variable, system-ui, sans-serif",
    },
    titleSize: {
        type: ControlType.Number,
        title: "Title Size",
        defaultValue: 18,
        min: 14,
        max: 48,
        step: 1,
    },
    titleItalic: {
        type: ControlType.Boolean,
        title: "Title Italic",
        defaultValue: false,
        enabledTitle: "Yes",
        disabledTitle: "No",
    },
    descriptionFont: {
        type: ControlType.String,
        title: "Body Font",
        defaultValue: "Polymath Variable, system-ui, sans-serif",
    },
    descriptionSize: {
        type: ControlType.Number,
        title: "Body Size",
        defaultValue: 16,
        min: 11,
        max: 24,
        step: 1,
    },
    descriptionBold: {
        type: ControlType.Boolean,
        title: "Body Bold",
        defaultValue: false,
        enabledTitle: "600",
        disabledTitle: "400",
    },
    descriptionItalic: {
        type: ControlType.Boolean,
        title: "Body Italic",
        defaultValue: false,
        enabledTitle: "Yes",
        disabledTitle: "No",
    },
    metaFont: {
        type: ControlType.String,
        title: "Meta Font",
        defaultValue: "Polymath Variable, system-ui, sans-serif",
    },
    metaSize: {
        type: ControlType.Number,
        title: "Meta Size",
        defaultValue: 14,
        min: 11,
        max: 20,
        step: 1,
    },
    monoVersion: {
        type: ControlType.Boolean,
        title: "Mono Version",
        defaultValue: true,
        enabledTitle: "Reckless",
        disabledTitle: "Off",
    },
    monoVersionBold: {
        type: ControlType.Boolean,
        title: "Mono Bold",
        defaultValue: false,
        enabledTitle: "700",
        disabledTitle: "400",
        hidden: (props) => !props.monoVersion,
    },
    monoVersionItalic: {
        type: ControlType.Boolean,
        title: "Mono Italic",
        defaultValue: false,
        enabledTitle: "Yes",
        disabledTitle: "No",
        hidden: (props) => !props.monoVersion,
    },
    monoMeta: {
        type: ControlType.Boolean,
        title: "Mono Tags",
        defaultValue: false,
        enabledTitle: "Reckless",
        disabledTitle: "Off",
    },
    padding: {
        type: ControlType.Number,
        title: "Padding",
        defaultValue: 24,
        min: 0,
        max: 80,
        step: 4,
    },
    versionSpacing: {
        type: ControlType.Number,
        title: "Version Gap",
        defaultValue: 56,
        min: 24,
        max: 120,
        step: 4,
    },
    entrySpacing: {
        type: ControlType.Number,
        title: "Item Gap",
        defaultValue: 28,
        min: 8,
        max: 64,
        step: 4,
    },
    textColor: {
        type: ControlType.Color,
        title: "Text",
        defaultValue: "#1a1a1a",
    },
    mutedColor: {
        type: ControlType.Color,
        title: "Muted",
        defaultValue: "#888888",
    },
    accentColor: {
        type: ControlType.Color,
        title: "Accent",
        defaultValue: "#702323",
    },
    lineColor: {
        type: ControlType.Color,
        title: "Line",
        defaultValue: "rgba(0,0,0,0.08)",
    },
    bgColor: {
        type: ControlType.Color,
        title: "Background",
        defaultValue: "rgba(0,0,0,0)",
    },
    featureColor: {
        type: ControlType.Color,
        title: "Feature",
        defaultValue: "#4A90D9",
    },
    fixColor: {
        type: ControlType.Color,
        title: "Fix",
        defaultValue: "#702323",
    },
    improvementColor: {
        type: ControlType.Color,
        title: "Improvement",
        defaultValue: "#7C6AF5",
    },
    backendColor: {
        type: ControlType.Color,
        title: "Backend",
        defaultValue: "#2A9D6E",
    },
    filterAllLabel: {
        type: ControlType.String,
        title: "Label: All",
        defaultValue: "All",
    },
    filterFeatureLabel: {
        type: ControlType.String,
        title: "Label: Feature",
        defaultValue: "Feature",
    },
    filterFixLabel: {
        type: ControlType.String,
        title: "Label: Fix",
        defaultValue: "Fix",
    },
    filterImprovementLabel: {
        type: ControlType.String,
        title: "Label: Improvement",
        defaultValue: "Improvement",
    },
    filterBackendLabel: {
        type: ControlType.String,
        title: "Label: Backend",
        defaultValue: "Backend",
    },
})

export default Changelog

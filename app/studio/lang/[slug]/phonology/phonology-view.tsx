"use client"

import { useState, useMemo, useCallback } from "react"
import { useTranslations } from "next-intl"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from "@/components/ui/popover"
import { toast } from "sonner"
import {
    AudioWaveform,
    Save,
    Info,
    Pencil,
    RotateCcw,
    Plus,
    X,
    Check,
    Delete,
} from "lucide-react"
import { updateLanguageMetadata } from "@/app/actions/language"
import { IPAKeyboard } from "@/components/ipa-keyboard"
import { useStudioAccess } from "@/components/studio-access"
import {
    IPA_CONSONANT_MAP,
    VOWEL_HEIGHTS,
    VOWEL_BACKNESS,
    IPA_VOWEL_MAP,
    getBaseIpa,
    getPhonemeKind,
    buildConsonantChart,
} from "@/lib/data/ipa-data"
import type { LanguageMetadata } from "@/lib/validations/language"

/** The metadata keys this editor owns (and the only ones it writes). */
export type PhonologyMetadata = Pick<LanguageMetadata, "syllableStructure" | "allophonyRules" | "phonologyOverride">

interface PhonologyViewProps {
    languageId: string
    /** Parsed once on the server (tolerant of legacy invalid fields). */
    metadata: PhonologyMetadata
    /** IPA values of the alphabet's script symbols, in alphabet order. */
    symbolIpas: string[]
}

export function PhonologyView({ languageId, metadata, symbolIpas }: PhonologyViewProps) {
    const t = useTranslations("studio.phonology")
    // Visitors without the phonology scope see the charts and rules read-only: no inventory
    // editing, reset or save (the server would refuse the metadata patch).
    const canEdit = useStudioAccess().canWrite("write:phonology")
    const [syllableStructure, setSyllableStructure] = useState(metadata.syllableStructure ?? "")
    const [allophonyRules, setAllophonyRules] = useState(metadata.allophonyRules ?? "")
    const [isSaving, setIsSaving] = useState(false)

    // Manual override state
    const savedOverride = metadata.phonologyOverride
    const [isEditing, setIsEditing] = useState(false)
    const [overrideEnabled, setOverrideEnabled] = useState(savedOverride?.enabled || false)
    const [customConsonants, setCustomConsonants] = useState<string[]>(savedOverride?.consonants || [])
    const [customVowels, setCustomVowels] = useState<string[]>(savedOverride?.vowels || [])
    const [addPopoverOpen, setAddPopoverOpen] = useState(false)
    const [addingTo, setAddingTo] = useState<"consonants" | "vowels">("consonants")

    // Extract IPA symbols from script symbols (auto-detect)
    const autoDetectedIPA = useMemo(() => {
        const ipas = new Set<string>()
        const allKnownIPA = [
            ...Object.keys(IPA_CONSONANT_MAP),
            ...Object.keys(IPA_VOWEL_MAP),
        ].sort((a, b) => b.length - a.length)

        symbolIpas.forEach((ipa) => {
            if (ipa) {
                const cleaned = ipa.replace(/[\/\[\]]/g, "").trim()
                if (IPA_CONSONANT_MAP[cleaned] || IPA_VOWEL_MAP[cleaned]) {
                    ipas.add(cleaned)
                } else {
                    let remaining = cleaned
                    while (remaining.length > 0) {
                        let matched = false
                        for (const key of allKnownIPA) {
                            if (remaining.startsWith(key)) {
                                ipas.add(key)
                                remaining = remaining.slice(key.length)
                                matched = true
                                break
                            }
                        }
                        if (!matched) {
                            remaining = remaining.slice(1)
                        }
                    }
                }
            }
        })
        return ipas
    }, [symbolIpas])

    // Determine effective phoneme sets based on override
    const ipaSymbols = useMemo(() => {
        if (overrideEnabled && (customConsonants.length > 0 || customVowels.length > 0)) {
            return new Set([...customConsonants, ...customVowels])
        }
        return autoDetectedIPA
    }, [overrideEnabled, customConsonants, customVowels, autoDetectedIPA])

    // Initialize custom sets from auto-detected when entering edit mode for the first time
    const handleStartEditing = useCallback(() => {
        if (!overrideEnabled) {
            // First time entering manual mode - seed from auto-detected
            const autoConsonants = Array.from(autoDetectedIPA).filter(s => IPA_CONSONANT_MAP[s])
            const autoVowels = Array.from(autoDetectedIPA).filter(s => IPA_VOWEL_MAP[s])
            setCustomConsonants(autoConsonants)
            setCustomVowels(autoVowels)
            setOverrideEnabled(true)
        }
        setIsEditing(true)
    }, [overrideEnabled, autoDetectedIPA])

    const handleResetToAuto = useCallback(() => {
        setOverrideEnabled(false)
        setCustomConsonants([])
        setCustomVowels([])
        setIsEditing(false)
    }, [])

    const handleRemovePhoneme = useCallback((ipa: string) => {
        const base = getBaseIpa(ipa)
        if (IPA_CONSONANT_MAP[ipa] || IPA_CONSONANT_MAP[base]) {
            setCustomConsonants(prev => prev.filter(s => s !== ipa))
        }
        if (IPA_VOWEL_MAP[ipa] || IPA_VOWEL_MAP[base]) {
            setCustomVowels(prev => prev.filter(s => s !== ipa))
        }
    }, [])

    const handleAddPhoneme = useCallback((symbol: string) => {
        // Strip chart wrappers and affricate tie bars; the full symbol
        // (diacritics included) is stored. getPhonemeKind tolerates diacritics
        // written as combining marks (ɑ̃) or modifier letters (tʰ, kʷ, aː).
        const cleaned = symbol
            .replace(/[\/\[\]]/g, "")
            .replace(/[͜͡]/g, "")
            .trim()
        const kind = getPhonemeKind(cleaned)
        if (kind === "consonant") {
            setCustomConsonants(prev => prev.includes(cleaned) ? prev : [...prev, cleaned])
        } else if (kind === "vowel") {
            setCustomVowels(prev => prev.includes(cleaned) ? prev : [...prev, cleaned])
        } else {
            toast.error(t("unrecognizedSymbol", { symbol: cleaned }))
        }
    }, [t])

    // Build consonant chart data (each cell may hold a base and its variants)
    const consonantChart = useMemo(() => buildConsonantChart(ipaSymbols), [ipaSymbols])

    // Build vowel chart data
    const vowelChart = useMemo(() => {
        const vowels: Array<{ ipa: string; height: string; backness: string; rounded: boolean }> = []

        ipaSymbols.forEach((ipa) => {
            const base = getBaseIpa(ipa)
            const info = IPA_VOWEL_MAP[ipa] ?? IPA_VOWEL_MAP[base]
            if (info) {
                vowels.push({ ipa, ...info })
            }
        })

        return vowels
    }, [ipaSymbols])

    const handleSave = async () => {
        setIsSaving(true)
        try {
            // Only the keys this editor owns, merged server-side: sending the whole snapshot from
            // page load put back older sound-change rules and settings saved elsewhere since.
            const result = await updateLanguageMetadata(languageId, {
                syllableStructure,
                allophonyRules,
                phonologyOverride: overrideEnabled
                    ? { enabled: true, consonants: customConsonants, vowels: customVowels }
                    : { enabled: false },
            })
            if (result && 'error' in result) {
                toast.error(result.error)
            } else {
                toast.success(t("saveSuccess"))
                setIsEditing(false)
            }
        } catch {
            toast.error(t("saveError"))
        } finally {
            setIsSaving(false)
        }
    }

    const consonantCount = Array.from(ipaSymbols).filter((s) => {
        const b = getBaseIpa(s)
        return IPA_CONSONANT_MAP[s] || IPA_CONSONANT_MAP[b]
    }).length
    const vowelCount = Array.from(ipaSymbols).filter((s) => {
        const b = getBaseIpa(s)
        return IPA_VOWEL_MAP[s] || IPA_VOWEL_MAP[b]
    }).length

    return (
        <div className="space-y-8">
            {/* Stats & Edit Controls */}
            <div className="flex items-center justify-between flex-wrap gap-4">
                <div className="flex gap-4 flex-wrap">
                    <Badge variant="outline" className="text-sm px-3 py-1.5 gap-2">
                        <AudioWaveform className="h-3.5 w-3.5" />
                        {t("consonants", { count: consonantCount })}
                    </Badge>
                    <Badge variant="outline" className="text-sm px-3 py-1.5 gap-2">
                        {t("vowels", { count: vowelCount })}
                    </Badge>
                    <Badge variant="outline" className="text-sm px-3 py-1.5 gap-2">
                        {t("totalPhonemes", { count: ipaSymbols.size })}
                    </Badge>
                    {overrideEnabled && (
                        <Badge variant="secondary" className="text-sm px-3 py-1.5 gap-2">
                            {t("manualOverride")}
                        </Badge>
                    )}
                </div>
                {canEdit && (
                    <div className="flex flex-col sm:flex-row flex-wrap gap-2 w-full sm:w-auto">
                        {!isEditing ? (
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={handleStartEditing}
                                className="gap-2 w-full sm:w-auto"
                            >
                                <Pencil className="h-3.5 w-3.5" />
                                {t("editInventory")}
                            </Button>
                        ) : (
                            <>
                                <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={handleResetToAuto}
                                    className="gap-2 text-muted-foreground w-full sm:w-auto"
                                >
                                    <RotateCcw className="h-3.5 w-3.5" />
                                    {t("resetToAuto")}
                                </Button>
                                <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => setIsEditing(false)}
                                    className="w-full sm:w-auto"
                                >
                                    {t("doneEditing")}
                                </Button>
                            </>
                        )}
                    </div>
                )}
            </div>

            {isEditing && (
                <Card className="border-dashed border-primary/30 bg-primary/5">
                    <CardContent className="py-4 text-sm text-muted-foreground flex items-start gap-2">
                        <Info className="h-4 w-4 mt-0.5 shrink-0" />
                        <span>{t("editingHint")}</span>
                    </CardContent>
                </Card>
            )}

            {ipaSymbols.size === 0 && (
                <Card className="border-dashed">
                    <CardContent className="py-8 text-center">
                        <Info className="h-8 w-8 text-muted-foreground/40 mx-auto mb-3" />
                        <p className="text-muted-foreground">{t("noIpaData")}</p>
                    </CardContent>
                </Card>
            )}

            {/* Consonant Chart */}
            {(consonantChart.manners.length > 0 || isEditing) && (
                <Card>
                    <CardHeader>
                        <CardTitle className="text-lg font-serif">{t("consonantInventory")}</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        {consonantChart.manners.length > 0 ? (
                            <div className="overflow-x-auto scroll-fade-x">
                                <table className="w-full text-sm border-collapse">
                                    <thead>
                                        <tr>
                                            <th className="text-left p-2 border-b border-border/60 text-xs text-muted-foreground font-medium">
                                                {t("manner")}
                                            </th>
                                            {consonantChart.places.map((place) => (
                                                <th
                                                    key={place}
                                                    colSpan={2}
                                                    className="p-2 border-b border-border/60 text-xs text-muted-foreground font-medium text-center"
                                                >
                                                    {place}
                                                </th>
                                            ))}
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {consonantChart.manners.map((manner) => (
                                            <tr key={manner} className="border-b border-border/20">
                                                <td className="p-2 text-xs text-muted-foreground font-medium whitespace-nowrap">
                                                    {manner}
                                                </td>
                                                {consonantChart.places.map((place) => {
                                                    const cell = consonantChart.chart[manner]?.[place]
                                                    const items = cell
                                                        ? [
                                                              ...cell.voiceless.map((ipa) => ({ ipa, voiced: false })),
                                                              ...cell.voiced.map((ipa) => ({ ipa, voiced: true })),
                                                          ]
                                                        : []
                                                    return (
                                                        <td
                                                            key={`${manner}-${place}`}
                                                            colSpan={2}
                                                            className="p-2 text-center"
                                                        >
                                                            <div className="flex flex-wrap justify-center gap-x-3 gap-y-1">
                                                                {items.length > 0 ? (
                                                                    items.map(({ ipa, voiced }) => (
                                                                        <span
                                                                            key={ipa}
                                                                            className="font-ipa text-base text-foreground inline-flex items-center gap-1 group"
                                                                        >
                                                                            <span
                                                                                className="cursor-default hover:text-primary transition-colors"
                                                                                title={`${place} ${voiced ? "voiced" : "voiceless"} ${manner.toLowerCase()}`}
                                                                            >
                                                                                {ipa}
                                                                            </span>
                                                                            {isEditing && (
                                                                                <button aria-label={t("remove")}
                                                                                    onClick={() => handleRemovePhoneme(ipa)}
                                                                                    className="hover-reveal flex h-7 w-7 items-center justify-center text-destructive hover:text-destructive/80"
                                                                                    title={t("remove")}
                                                                                >
                                                                                    <X className="h-3 w-3" />
                                                                                </button>
                                                                            )}
                                                                        </span>
                                                                    ))
                                                                ) : (
                                                                    <span className="text-muted-foreground/20">·</span>
                                                                )}
                                                            </div>
                                                        </td>
                                                    )
                                                })}
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        ) : (
                            <p className="text-sm text-muted-foreground text-center py-4">
                                {t("noConsonants")}
                            </p>
                        )}

                        {isEditing && (
                            <Popover
                                open={addPopoverOpen && addingTo === "consonants"}
                                onOpenChange={(open) => {
                                    setAddPopoverOpen(open)
                                    if (open) setAddingTo("consonants")
                                }}
                            >
                                <PopoverTrigger asChild>
                                    <Button variant="outline" size="sm" className="gap-2">
                                        <Plus className="h-3.5 w-3.5" />
                                        {t("addConsonant")}
                                    </Button>
                                </PopoverTrigger>
                                <PopoverContent
                                    align="start"
                                    sideOffset={8}
                                    className="w-auto p-0"
                                    onOpenAutoFocus={(e) => e.preventDefault()}
                                >
                                    <PhonemeComposer
                                        kind="consonants"
                                        onCommit={(symbol) => {
                                            handleAddPhoneme(symbol)
                                            setAddPopoverOpen(false)
                                        }}
                                    />
                                </PopoverContent>
                            </Popover>
                        )}
                    </CardContent>
                </Card>
            )}

            {/* Vowel Chart */}
            {(vowelChart.length > 0 || isEditing) && (
                <Card>
                    <CardHeader>
                        <CardTitle className="text-lg font-serif">{t("vowelInventory")}</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        {vowelChart.length > 0 ? (
                            <div className="overflow-x-auto scroll-fade-x">
                                <table className="w-full text-sm border-collapse">
                                    <thead>
                                        <tr>
                                            <th className="text-left p-2 border-b border-border/60 text-xs text-muted-foreground font-medium">
                                                {t("height")}
                                            </th>
                                            {VOWEL_BACKNESS.map((b) => (
                                                <th
                                                    key={b}
                                                    className="p-2 border-b border-border/60 text-xs text-muted-foreground font-medium text-center"
                                                >
                                                    {b}
                                                </th>
                                            ))}
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {VOWEL_HEIGHTS.map((height) => {
                                            const hasRow = vowelChart.some((v) => v.height === height)
                                            if (!hasRow) return null
                                            return (
                                                <tr key={height} className="border-b border-border/20">
                                                    <td className="p-2 text-xs text-muted-foreground font-medium">
                                                        {height}
                                                    </td>
                                                    {VOWEL_BACKNESS.map((backness) => {
                                                        const vowels = vowelChart
                                                            .filter((v) => v.height === height && v.backness === backness)
                                                            .sort((a, b) => Number(a.rounded) - Number(b.rounded)) // unrounded first, then rounded
                                                        return (
                                                            <td key={`${height}-${backness}`} className="p-2 text-center">
                                                                {vowels.length > 0 ? (
                                                                    <div className="flex justify-center gap-2">
                                                                        {vowels.map((v) => (
                                                                            <span
                                                                                key={v.ipa}
                                                                                className="font-ipa text-base inline-flex items-center gap-1 group"
                                                                            >
                                                                                <span
                                                                                    className="cursor-default hover:text-primary transition-colors"
                                                                                    title={`${v.height} ${v.backness.toLowerCase()} ${v.rounded ? "rounded" : "unrounded"} vowel`}
                                                                                >
                                                                                    {v.ipa}
                                                                                </span>
                                                                                {isEditing && (
                                                                                    <button aria-label={t("remove")}
                                                                                        onClick={() => handleRemovePhoneme(v.ipa)}
                                                                                        className="hover-reveal flex h-7 w-7 items-center justify-center text-destructive hover:text-destructive/80"
                                                                                        title={t("remove")}
                                                                                    >
                                                                                        <X className="h-3 w-3" />
                                                                                    </button>
                                                                                )}
                                                                            </span>
                                                                        ))}
                                                                    </div>
                                                                ) : (
                                                                    <span className="text-muted-foreground/20">·</span>
                                                                )}
                                                            </td>
                                                        )
                                                    })}
                                                </tr>
                                            )
                                        })}
                                    </tbody>
                                </table>
                            </div>
                        ) : (
                            <p className="text-sm text-muted-foreground text-center py-4">
                                {t("noVowels")}
                            </p>
                        )}

                        {isEditing && (
                            <Popover
                                open={addPopoverOpen && addingTo === "vowels"}
                                onOpenChange={(open) => {
                                    setAddPopoverOpen(open)
                                    if (open) setAddingTo("vowels")
                                }}
                            >
                                <PopoverTrigger asChild>
                                    <Button variant="outline" size="sm" className="gap-2">
                                        <Plus className="h-3.5 w-3.5" />
                                        {t("addVowel")}
                                    </Button>
                                </PopoverTrigger>
                                <PopoverContent
                                    align="start"
                                    sideOffset={8}
                                    className="w-auto p-0"
                                    onOpenAutoFocus={(e) => e.preventDefault()}
                                >
                                    <PhonemeComposer
                                        kind="vowels"
                                        onCommit={(symbol) => {
                                            handleAddPhoneme(symbol)
                                            setAddPopoverOpen(false)
                                        }}
                                    />
                                </PopoverContent>
                            </Popover>
                        )}
                    </CardContent>
                </Card>
            )}

            {/* Syllable Structure */}
            <Card>
                <CardHeader>
                    <CardTitle className="text-lg font-serif">{t("syllableStructure")}</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                    <div className="space-y-2">
                        <Label htmlFor="syllable" className="text-sm">
                            {t("syllableTemplate")}
                        </Label>
                        <Input
                            id="syllable"
                            value={syllableStructure}
                            onChange={(e) => setSyllableStructure(e.target.value)}
                            placeholder={t("syllablePlaceholder")}
                            readOnly={!canEdit}
                            className="font-mono"
                        />
                        <p className="text-xs text-muted-foreground">
                            {t("syllableHint")}
                        </p>
                    </div>
                </CardContent>
            </Card>

            {/* Allophony Rules */}
            <Card>
                <CardHeader>
                    <CardTitle className="text-lg font-serif">{t("phonologicalRules")}</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                    <div className="space-y-2">
                        <Label htmlFor="allophony" className="text-sm">
                            {t("allophony")}
                        </Label>
                        <Textarea
                            id="allophony"
                            value={allophonyRules}
                            onChange={(e) => setAllophonyRules(e.target.value)}
                            placeholder={`/t/ → [tʰ] / #_V  (aspiration word-initially before vowels)\n/s/ → [z] / V_V  (voicing between vowels)\n/n/ → [ŋ] / _k  (place assimilation before velars)`}
                            readOnly={!canEdit}
                            className="font-mono text-sm min-h-[120px]"
                            rows={5}
                        />
                        <p className="text-xs text-muted-foreground">
                            {t("allophonyHint")}
                        </p>
                    </div>
                </CardContent>
            </Card>

            {/* Save Button */}
            {canEdit && (
                <div className="flex justify-end">
                    <Button onClick={handleSave} disabled={isSaving} className="gap-2 w-full sm:w-auto">
                        <Save className="h-4 w-4" />
                        {isSaving ? t("savingPhonology") : t("savePhonology")}
                    </Button>
                </div>
            )}
        </div>
    )
}

// ─── Phoneme Composer ────────────────────────────────────────────────────────
// Wraps IPAKeyboard with a buffer so combining diacritics (e.g. nasalization ̃)
// can attach to a base (e.g. ɑ) and be committed together as a single phoneme
// like ɑ̃. Without this, each keyboard click commits immediately and combining
// marks have no base to attach to.

function PhonemeComposer({
    kind,
    onCommit,
}: {
    kind: "consonants" | "vowels"
    onCommit: (symbol: string) => void
}) {
    const t = useTranslations("studio.phonology")
    const [buffer, setBuffer] = useState("")

    const handleAppend = (symbol: string) => {
        // Appending — combining marks naturally attach to the previous base via
        // normal Unicode rendering. Strip the dotted-circle placeholder the
        // keyboard adds for visual hint to combining marks (it sends just the
        // mark, but be defensive in case that changes).
        const clean = symbol.replace(/◌/g, "")
        setBuffer((prev) => prev + clean)
    }

    const handleBackspace = () => {
        // Drop one code point (combining marks first, then the base char).
        // Using NFC-aware splitter to handle surrogates safely.
        setBuffer((prev) => {
            if (!prev) return prev
            const chars = Array.from(prev)
            chars.pop()
            return chars.join("")
        })
    }

    const handleCommit = () => {
        const trimmed = buffer.trim()
        if (!trimmed) return
        onCommit(trimmed)
        setBuffer("")
    }

    return (
        <div className="w-[400px] max-w-[95vw] flex flex-col">
            {/* Buffer / preview */}
            <div className="p-3 border-b flex items-center justify-between gap-2 bg-muted/30">
                <div className="flex-1 font-ipa text-2xl min-h-[2rem] truncate">
                    {buffer || (
                        <span className="text-muted-foreground text-base">
                            {kind === "vowels" ? t("composeHintVowel") : t("composeHintConsonant")}
                        </span>
                    )}
                </div>
                <div className="flex items-center gap-1 shrink-0">
                    <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        onClick={handleBackspace}
                        disabled={!buffer}
                        className="h-8 w-8"
                        aria-label={t("backspace")}
                    >
                        <Delete className="h-4 w-4" />
                    </Button>
                    <Button
                        type="button"
                        size="sm"
                        onClick={handleCommit}
                        disabled={!buffer.trim()}
                        className="gap-1.5"
                    >
                        <Check className="h-4 w-4" />
                        {t("addToInventory")}
                    </Button>
                </div>
            </div>

            <IPAKeyboard
                onSelect={handleAppend}
                onDelete={handleBackspace}
                currentValue=""
            />
        </div>
    )
}

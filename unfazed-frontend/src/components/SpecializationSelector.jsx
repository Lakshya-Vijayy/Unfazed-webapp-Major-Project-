
import { useEffect, useState } from "react";
import axiosInstance from "../api/axiosInstance";

function SpecializationSelector({
    value = [],
    onChange,
    disabled = false,
}) {
    const [predefined, setPredefined] = useState([]);
    const [customOptions, setCustomOptions] = useState([]);
    const [customInput, setCustomInput] = useState("");
    const [showOther, setShowOther] = useState(false);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        const fetchOptions = async () => {
            try {
                const response = await axiosInstance.get(
                    "/therapists/specialization-options"
                );

                setPredefined(response.data.data.predefined || []);
                setCustomOptions(response.data.data.custom || []);
            } catch (err) {
                console.error("Specialization options error:", err);
                setError("Unable to load specialization options.");
            } finally {
                setLoading(false);
            }
        };

        fetchOptions();
    }, []);

    const selectedTags = Array.isArray(value) ? value : [];

    const isSelected = (tag) =>
        selectedTags.some(
            (item) => item.toLowerCase() === tag.toLowerCase()
        );

    const toggleTag = (tag) => {
        if (disabled) return;

        if (isSelected(tag)) {
            onChange(
                selectedTags.filter(
                    (item) => item.toLowerCase() !== tag.toLowerCase()
                )
            );
        } else {
            onChange([...selectedTags, tag]);
        }

        setError("");
    };

    const addCustomTag = () => {
        const tag = customInput.trim();

        if (!tag) return;

        if (tag.length > 60) {
            setError("Custom specialization must be 60 characters or fewer.");
            return;
        }

        if (
            selectedTags.some(
                (item) => item.toLowerCase() === tag.toLowerCase()
            )
        ) {
            setError("This specialization is already selected.");
            return;
        }

        onChange([...selectedTags, tag]);
        setCustomInput("");
        setError("");
    };

    const removeTag = (tag) => {
        if (disabled) return;

        onChange(
            selectedTags.filter(
                (item) => item.toLowerCase() !== tag.toLowerCase()
            )
        );

        setError("");
    };

    const renderOption = (tag) => {
        const selected = isSelected(tag);

        return (
            <button
                key={tag}
                type="button"
                disabled={disabled}
                onClick={() => toggleTag(tag)}
                aria-pressed={selected}
                className={`inline-flex items-center gap-2 rounded-full border px-4 py-2.5 text-sm font-semibold transition-all duration-200 ${
                    selected
                        ? "border-[#FF7F24] bg-[#FF7F24] text-white shadow-md shadow-[#FF7F24]/20"
                        : "border-[#E8DCD2] bg-white text-[#444444] hover:border-[#FF7F24] hover:bg-[#FEF2E8] hover:text-[#E96B13]"
                } disabled:cursor-not-allowed disabled:opacity-50`}
            >
                <span className="text-base leading-none">
                    {selected ? "✓" : "+"}
                </span>

                {tag}
            </button>
        );
    };

    return (
        <div className="space-y-5">

            {/* Heading */}
            <div>
                <div className="mb-2 flex items-center justify-between gap-3">
                    <label className="block text-sm font-bold text-[#222222]">
                        Select Your Specializations
                        <span className="ml-1 text-[#FF7F24]">*</span>
                    </label>

                    <span className="rounded-full bg-[#FEF2E8] px-3 py-1 text-xs font-bold text-[#E96B13]">
                        {selectedTags.length} selected
                    </span>
                </div>

                <p className="text-xs leading-relaxed text-[#777777]">
                    Choose all areas in which you provide professional services.
                    You can select multiple specializations.
                </p>
            </div>

            {/* Loading */}
            {loading ? (
                <div className="flex items-center gap-3 rounded-xl border border-[#E8DCD2] bg-[#FEF2E8]/60 p-4">
                    <div className="h-5 w-5 animate-spin rounded-full border-2 border-[#E8DCD2] border-t-[#FF7F24]" />

                    <p className="text-sm font-medium text-[#666666]">
                        Loading specialization options...
                    </p>
                </div>
            ) : (
                <>
                    {/* Predefined Specializations */}
                    <div className="space-y-3">
                        <div className="flex items-center gap-2">
                            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#FEF2E8] text-sm">
                                ✦
                            </span>

                            <h3 className="text-sm font-bold text-[#222222]">
                                Available Specializations
                            </h3>
                        </div>

                        <div className="flex flex-wrap gap-2">
                            {predefined.length > 0 ? (
                                predefined.map(renderOption)
                            ) : (
                                <p className="text-sm text-[#777777]">
                                    No predefined specializations available.
                                </p>
                            )}
                        </div>
                    </div>

                    {/* Custom Options */}
                    {customOptions.length > 0 && (
                        <div className="space-y-3 rounded-2xl border border-[#E8DCD2] bg-[#FEF2E8]/50 p-4">
                            <div>
                                <h3 className="text-sm font-bold text-[#222222]">
                                    Community Specializations
                                </h3>

                                <p className="mt-1 text-xs text-[#777777]">
                                    Other specializations added by therapists.
                                </p>
                            </div>

                            <div className="flex flex-wrap gap-2">
                                {customOptions.map(renderOption)}
                            </div>
                        </div>
                    )}

                    {/* Add Custom Specialization */}
                    <div className="rounded-2xl border border-dashed border-[#E8DCD2] bg-white p-4">
                        <button
                            type="button"
                            disabled={disabled}
                            onClick={() => {
                                setShowOther((prev) => !prev);
                                setError("");
                            }}
                            aria-expanded={showOther}
                            className="flex w-full items-center justify-between gap-3 text-left"
                        >
                            <div>
                                <p className="text-sm font-bold text-[#222222] transition-colors hover:text-[#E96B13]">
                                    {showOther
                                        ? "Hide custom specialization"
                                        : "Can't find your specialization?"}
                                </p>

                                <p className="mt-1 text-xs text-[#777777]">
                                    Add your own specialization.
                                </p>
                            </div>

                            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#FEF2E8] text-lg font-bold text-[#FF7F24]">
                                {showOther ? "−" : "+"}
                            </span>
                        </button>

                        {showOther && (
                            <div className="mt-4 flex flex-col gap-2 sm:flex-row">
                                <input
                                    type="text"
                                    value={customInput}
                                    onChange={(event) => {
                                        setCustomInput(event.target.value);
                                        setError("");
                                    }}
                                    onKeyDown={(event) => {
                                        if (event.key === "Enter") {
                                            event.preventDefault();
                                            addCustomTag();
                                        }
                                    }}
                                    maxLength={60}
                                    disabled={disabled}
                                    placeholder="Enter your specialization"
                                    className="w-full flex-1 rounded-xl border-2 border-[#E8DCD2] bg-white p-3 text-sm text-[#111111] outline-none transition-all placeholder:text-[#999999] focus:border-[#5EADB4] focus:ring-2 focus:ring-[#5EADB4]/20 disabled:cursor-not-allowed disabled:bg-gray-100"
                                />

                                <button
                                    type="button"
                                    onClick={addCustomTag}
                                    disabled={disabled || !customInput.trim()}
                                    className="rounded-xl bg-[#111111] px-6 py-3 text-sm font-bold text-white transition-all hover:bg-[#FF7F24] disabled:cursor-not-allowed disabled:bg-gray-300"
                                >
                                    Add +
                                </button>
                            </div>
                        )}

                        {showOther && (
                            <p className="mt-2 text-xs text-[#888888]">
                                Maximum 60 characters.
                            </p>
                        )}
                    </div>

                    {/* Selected Specializations */}
                    {selectedTags.length > 0 && (
                        <div className="rounded-2xl border border-[#5EADB4]/40 bg-[#BCE2EA]/20 p-4">
                            <div className="mb-3 flex items-center justify-between gap-2">
                                <div>
                                    <h3 className="text-sm font-bold text-[#22666C]">
                                        Your Selected Specializations
                                    </h3>

                                    <p className="mt-1 text-xs text-[#557D80]">
                                        These will appear on your therapist profile.
                                    </p>
                                </div>

                                <span className="rounded-full bg-white px-3 py-1 text-xs font-bold text-[#22666C]">
                                    {selectedTags.length}
                                </span>
                            </div>

                            <div className="flex flex-wrap gap-2">
                                {selectedTags.map((tag) => (
                                    <span
                                        key={tag}
                                        className="inline-flex items-center gap-2 rounded-full border border-[#5EADB4]/40 bg-white px-3 py-2 text-sm font-semibold text-[#22666C]"
                                    >
                                        {tag}

                                        <button
                                            type="button"
                                            disabled={disabled}
                                            onClick={() => removeTag(tag)}
                                            className="flex h-5 w-5 items-center justify-center rounded-full text-base font-bold text-[#557D80] transition-colors hover:bg-red-50 hover:text-red-600 disabled:opacity-50"
                                            aria-label={`Remove ${tag}`}
                                        >
                                            ×
                                        </button>
                                    </span>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* Empty Selection */}
                    {selectedTags.length === 0 && (
                        <div className="flex items-start gap-2 rounded-xl border border-[#FAA21E]/30 bg-[#FAA21E]/10 p-3">
                            <span className="text-[#D88A12]">ⓘ</span>

                            <p className="text-xs font-medium text-[#91620F]">
                                Please select at least one specialization to continue.
                            </p>
                        </div>
                    )}
                </>
            )}

            {/* Error */}
            {error && (
                <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm font-medium text-red-600">
                    {error}
                </div>
            )}
        </div>
    );
}

export default SpecializationSelector;

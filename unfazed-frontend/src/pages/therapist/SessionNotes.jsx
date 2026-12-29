import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import axiosInstance from "../../api/axiosInstance";

function SessionNotes() {
    const { sessionId } = useParams();
    const navigate = useNavigate();

    const [notes, setNotes] = useState([]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [deletingId, setDeletingId] = useState(null);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    const [formData, setFormData] = useState({
        type: "private",
        content: "",
    });

    const [editingId, setEditingId] = useState(null);

    const [openSections, setOpenSections] = useState({
        form: true,
        notes: true,
    });

    const toggleSection = (section) => {
        setOpenSections((previous) => ({
            ...previous,
            [section]: !previous[section],
        }));
    };

    const fetchNotes = async () => {
        try {
            setError("");

            const response = await axiosInstance.get(
                `/notes/session/${sessionId}`
            );

            setNotes(response.data.data || []);
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to load clinical notes."
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchNotes();
    }, [sessionId]);

    const handleChange = (e) => {
        const { name, value } = e.target;

        setFormData((previous) => ({
            ...previous,
            [name]: value,
        }));
    };

    const resetForm = () => {
        setFormData({
            type: "private",
            content: "",
        });

        setEditingId(null);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (!formData.content.trim()) {
            setError("Please enter note content.");
            return;
        }

        try {
            setSaving(true);
            setError("");
            setSuccess("");

            if (editingId) {
                await axiosInstance.put(`/notes/${editingId}`, {
                    type: formData.type,
                    content: formData.content.trim(),
                });

                setSuccess("Clinical note updated successfully.");
            } else {
                await axiosInstance.post("/notes", {
                    sessionId,
                    type: formData.type,
                    content: formData.content.trim(),
                });

                setSuccess("Clinical note created successfully.");
            }

            resetForm();
            await fetchNotes();
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to save clinical note."
            );
        } finally {
            setSaving(false);
        }
    };

    const handleEdit = (note) => {
        setFormData({
            type: note.type,
            content: note.content,
        });

        setEditingId(note._id);
        setError("");
        setSuccess("");

        setOpenSections((previous) => ({
            ...previous,
            form: true,
        }));

        window.scrollTo({
            top: 0,
            behavior: "smooth",
        });
    };

    const handleDelete = async (noteId) => {
        const confirmed = window.confirm(
            "Are you sure you want to delete this clinical note?"
        );

        if (!confirmed) return;

        try {
            setDeletingId(noteId);
            setError("");
            setSuccess("");

            await axiosInstance.delete(`/notes/${noteId}`);

            setNotes((previous) =>
                previous.filter((note) => note._id !== noteId)
            );

            if (editingId === noteId) {
                resetForm();
            }

            setSuccess("Clinical note deleted successfully.");
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to delete clinical note."
            );
        } finally {
            setDeletingId(null);
        }
    };

    const formatDate = (date) => {
        return new Intl.DateTimeFormat("en-IN", {
            timeZone: "Asia/Kolkata",
            day: "2-digit",
            month: "short",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit",
            hour12: true,
        }).format(new Date(date));
    };

    if (loading) {
        return (
            <div className="min-h-screen bg-white flex items-center justify-center p-6">
                <div className="text-center">
                    <div className="w-10 h-10 border-4 border-[#FEF2E8] border-t-[#FF7F24] rounded-full animate-spin mx-auto mb-4" />

                    <p className="text-[#111111] font-medium">
                        Loading clinical notes...
                    </p>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-white text-[#111111] p-4 sm:p-6 md:p-8">
            <div className="max-w-5xl mx-auto space-y-7">

                {/* Header */}
                <div className="flex flex-wrap justify-between items-center gap-4">
                    <div>
                        <h1 className="text-2xl md:text-3xl font-bold text-[#111111]">
                            Clinical Notes
                        </h1>

                        <p className="text-gray-500 mt-2 text-sm">
                            Create and manage notes for this session.
                        </p>
                    </div>

                    <button
                        onClick={() => navigate("/therapist/dashboard")}
                        className="px-4 py-2.5 rounded-lg bg-[#FEF2E8] text-[#111111] border border-[#FAA21E]/30 hover:bg-[#111111] hover:text-white transition font-medium text-sm"
                    >
                        Back to Dashboard
                    </button>
                </div>

                {/* Alerts */}
                {error && (
                    <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">
                        {error}
                    </div>
                )}

                {success && (
                    <div className="p-4 rounded-xl bg-[#BCE2EA]/40 border border-[#5EADB4]/40 text-[#111111] text-sm">
                        {success}
                    </div>
                )}

                {/* Note Form Section */}
                <section className="bg-[#FEF2E8]/60 border border-[#FAA21E]/25 rounded-2xl overflow-hidden shadow-sm">

                    <button
                        type="button"
                        onClick={() => toggleSection("form")}
                        className="w-full flex justify-between items-center gap-4 p-5 md:p-6 text-left hover:bg-[#FEF2E8] transition"
                    >
                        <div>
                            <h2 className="text-lg md:text-xl font-bold text-[#111111]">
                                {editingId
                                    ? "Edit Clinical Note"
                                    : "Create Clinical Note"}
                            </h2>

                            <p className="text-sm text-gray-500 mt-1">
                                Add a private or shared clinical note.
                            </p>
                        </div>

                        <span className="w-9 h-9 shrink-0 rounded-full bg-[#FF7F24] text-white flex items-center justify-center text-2xl font-medium">
                            {openSections.form ? "−" : "+"}
                        </span>
                    </button>

                    {openSections.form && (
                        <div className="px-5 pb-6 md:px-6 border-t border-[#FAA21E]/20">
                            <form
                                onSubmit={handleSubmit}
                                className="space-y-5 pt-6"
                            >

                                <div>
                                    <label className="block text-sm font-semibold text-[#111111] mb-2">
                                        Note Visibility
                                    </label>

                                    <select
                                        name="type"
                                        value={formData.type}
                                        onChange={handleChange}
                                        className="w-full bg-white border border-[#5EADB4]/40 rounded-xl px-4 py-3 text-[#111111] focus:outline-none focus:ring-2 focus:ring-[#5EADB4] focus:border-[#5EADB4] transition"
                                    >
                                        <option value="private">
                                            Private — Only visible to therapist
                                        </option>

                                        <option value="shared">
                                            Shared — Visible to client
                                        </option>
                                    </select>

                                    <p className="text-xs text-gray-500 mt-2">
                                        Private notes are never displayed in the client portal.
                                    </p>
                                </div>

                                <div>
                                    <label className="block text-sm font-semibold text-[#111111] mb-2">
                                        Note Content
                                    </label>

                                    <textarea
                                        name="content"
                                        value={formData.content}
                                        onChange={handleChange}
                                        rows={7}
                                        placeholder="Write your clinical note here..."
                                        className="w-full bg-white border border-[#5EADB4]/40 rounded-xl px-4 py-3 text-[#111111] placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#5EADB4] focus:border-[#5EADB4] resize-y transition"
                                        required
                                    />
                                </div>

                                <div className="flex flex-wrap gap-3">
                                    <button
                                        type="submit"
                                        disabled={saving}
                                        style={{ color: "#FFFFFF" }}
                                        className="bg-[#FF7F24] hover:bg-[#111111] disabled:opacity-50 px-6 py-3 rounded-xl font-semibold transition"
                                    >
                                        {saving
                                            ? "Saving..."
                                            : editingId
                                                ? "Update Note"
                                                : "Save Note"}
                                    </button>

                                    {editingId && (
                                        <button
                                            type="button"
                                            onClick={resetForm}
                                            className="bg-white border border-[#5EADB4] text-[#111111] hover:bg-[#BCE2EA]/40 px-6 py-3 rounded-xl font-semibold transition"
                                        >
                                            Cancel Editing
                                        </button>
                                    )}
                                </div>
                            </form>
                        </div>
                    )}
                </section>

                {/* Existing Notes Section */}
                <section className="bg-[#FEF2E8]/60 border border-[#FAA21E]/25 rounded-2xl overflow-hidden shadow-sm">

                    <button
                        type="button"
                        onClick={() => toggleSection("notes")}
                        className="w-full flex justify-between items-center gap-4 p-5 md:p-6 text-left hover:bg-[#FEF2E8] transition"
                    >
                        <div>
                            <h2 className="text-lg md:text-xl font-bold text-[#111111]">
                                Existing Notes
                            </h2>

                            <p className="text-sm text-gray-500 mt-1">
                                {notes.length} notes recorded
                            </p>
                        </div>

                        <span className="w-9 h-9 shrink-0 rounded-full bg-[#FF7F24] text-white flex items-center justify-center text-2xl font-medium">
                            {openSections.notes ? "−" : "+"}
                        </span>
                    </button>

                    {openSections.notes && (
                        <div className="px-5 pb-6 md:px-6 border-t border-[#FAA21E]/20">

                            <div className="flex justify-end pt-5 mb-5">
                                <button
                                    onClick={fetchNotes}
                                    className="text-sm px-5 py-2.5 rounded-xl bg-white border border-[#5EADB4]/40 text-[#111111] hover:bg-[#BCE2EA]/40 font-semibold transition"
                                >
                                    Refresh
                                </button>
                            </div>

                            {notes.length === 0 ? (
                                <div className="bg-white border border-[#FAA21E]/20 rounded-xl p-8 text-center">
                                    <div className="w-12 h-12 rounded-full bg-[#FEF2E8] flex items-center justify-center mx-auto mb-3">
                                        <span className="text-2xl text-[#FF7F24]">
                                            +
                                        </span>
                                    </div>

                                    <p className="text-[#111111] font-semibold">
                                        No clinical notes yet.
                                    </p>

                                    <p className="text-sm text-gray-500 mt-2">
                                        Create the first note using the form above.
                                    </p>
                                </div>
                            ) : (
                                <div className="space-y-4">
                                    {notes.map((note) => (
                                        <div
                                            key={note._id}
                                            className="bg-white border border-[#FAA21E]/20 rounded-xl p-5 shadow-sm"
                                        >
                                            <div className="flex flex-wrap justify-between items-center gap-3">
                                                <span
                                                    className={`px-3 py-1.5 rounded-full text-xs font-bold border ${
                                                        note.type === "private"
                                                            ? "bg-[#FEF2E8] text-[#A65316] border-[#FAA21E]/40"
                                                            : "bg-[#BCE2EA]/40 text-[#23636A] border-[#5EADB4]/40"
                                                    }`}
                                                >
                                                    {note.type === "private"
                                                        ? "PRIVATE NOTE"
                                                        : "SHARED WITH CLIENT"}
                                                </span>

                                                <span className="text-xs text-gray-500">
                                                    {formatDate(note.updatedAt)}
                                                </span>
                                            </div>

                                            <p className="text-[#111111] whitespace-pre-wrap leading-relaxed mt-4 text-sm">
                                                {note.content}
                                            </p>

                                            <div className="flex flex-wrap gap-3 mt-5 pt-4 border-t border-[#FEF2E8]">
                                                <button
                                                    onClick={() => handleEdit(note)}
                                                    className="text-sm bg-[#BCE2EA]/50 hover:bg-[#5EADB4] text-[#111111] px-5 py-2.5 rounded-lg font-semibold transition"
                                                >
                                                    Edit
                                                </button>

                                                <button
                                                    onClick={() => handleDelete(note._id)}
                                                    disabled={deletingId === note._id}
                                                    className="text-sm bg-[#FEF2E8] hover:bg-[#111111] hover:text-white text-[#111111] border border-[#FAA21E]/40 disabled:opacity-50 px-5 py-2.5 rounded-lg font-semibold transition"
                                                >
                                                    {deletingId === note._id
                                                        ? "Deleting..."
                                                        : "Delete"}
                                                </button>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    )}
                </section>
            </div>
        </div>
    );
}

export default SessionNotes;

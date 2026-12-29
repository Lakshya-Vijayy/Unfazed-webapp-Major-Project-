import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import axiosInstance from "../../api/axiosInstance";

function Clients() {
    const navigate = useNavigate();

    const [clients, setClients] = useState([]);
    const [search, setSearch] = useState("");
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const [isExpanded, setIsExpanded] = useState(true);

    useEffect(() => {
        const fetchClients = async () => {
            try {
                const response = await axiosInstance.get("/clients");
                setClients(response.data.data || []);
            } catch (err) {
                setError(
                    err.response?.data?.message ||
                    "Unable to load clients."
                );
            } finally {
                setLoading(false);
            }
        };

        fetchClients();
    }, []);

    const handleViewProfile = (clientId) => {
        window.scrollTo({
            top: 0,
            left: 0,
            behavior: "instant",
        });

        navigate(`/therapist/clients/${clientId}`);
    };

    const filteredClients = clients.filter((client) => {
        const searchTerm = search.toLowerCase();

        return (
            client.name?.toLowerCase().includes(searchTerm) ||
            client.email?.toLowerCase().includes(searchTerm) ||
            client.phone?.includes(searchTerm)
        );
    });

    return (
        <section className="bg-white border border-[#F3DCCB] rounded-2xl p-5 sm:p-6 shadow-sm">

            {/* MAIN HEADER */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                    <h2 className="text-xl font-bold text-[#111111]">
                        My Clients
                    </h2>

                    <p className="text-[#777777] text-sm mt-1">
                        Manage your clients and view their profiles.
                    </p>
                </div>

                <div className="flex items-center gap-3">

                    {/* CLIENT COUNT */}
                    <div className="bg-[#FEF2E8] border border-[#F3DCCB] rounded-xl px-4 py-2">
                        <p className="text-xs text-[#777777]">
                            Total clients
                        </p>

                        <p className="text-xl font-bold text-[#FF7F24]">
                            {clients.length}
                        </p>
                    </div>

                    {/* MAIN + / - BUTTON */}
                    <button
                        type="button"
                        onClick={() => setIsExpanded((prev) => !prev)}
                        aria-expanded={isExpanded}
                        aria-label={
                            isExpanded
                                ? "Collapse clients section"
                                : "Expand clients section"
                        }
                        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#FF7F24] text-white text-2xl font-medium hover:bg-[#111111] transition-colors duration-200"
                    >
                        {isExpanded ? "−" : "+"}
                    </button>
                </div>
            </div>

            {/* COLLAPSIBLE CONTENT */}
            {isExpanded && (
                <div className="mt-6 space-y-6">

                    {/* SEARCH */}
                    <div>
                        <input
                            type="text"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Search by name, email or phone..."
                            className="w-full bg-white border border-[#E8D8CC] rounded-xl px-4 py-3 text-[#111111] placeholder-[#999999] outline-none focus:border-[#5EADB4] focus:ring-2 focus:ring-[#BCE2EA] transition"
                        />
                    </div>

                    {/* LOADING */}
                    {loading ? (
                        <p className="text-[#777777] text-center py-8">
                            Loading clients...
                        </p>
                    ) : error ? (
                        <p className="text-red-600 bg-red-50 border border-red-200 rounded-xl p-4">
                            {error}
                        </p>
                    ) : filteredClients.length === 0 ? (
                        <div className="bg-[#FEF2E8] border border-[#F3DCCB] rounded-xl p-8 text-center">
                            <p className="text-[#333333] font-medium">
                                No clients found.
                            </p>

                            <p className="text-[#888888] text-sm mt-1">
                                Try changing your search or check back when clients are added.
                            </p>
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-stretch">
                            {filteredClients.map((client) => (
                                <article
                                    key={client._id}
                                    className="bg-[#FEF2E8] border border-[#F3DCCB] rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                                >
                                    {/* CLIENT DETAILS */}
                                    <div className="min-w-0">
                                        <h3 className="text-[#111111] font-semibold text-lg">
                                            {client.name}
                                        </h3>

                                        <p className="text-[#777777] text-sm mt-1 break-all">
                                            {client.email || "No email provided"}
                                        </p>

                                        <p className="text-[#888888] text-sm mt-1">
                                            {client.phone || "No phone provided"}
                                        </p>

                                        <span className="inline-block mt-3 text-xs bg-[#EAF7F0] border border-[#B9E3CE] text-[#287D61] px-3 py-1 rounded-full capitalize font-semibold">
                                            {client.status}
                                        </span>
                                    </div>

                                    {/* VIEW PROFILE */}
                                    <button
                                        type="button"
                                        onClick={() => handleViewProfile(client._id)}
                                        className="shrink-0 text-center bg-[#FF7F24] hover:bg-[#111111] text-white font-semibold px-5 py-3 rounded-xl transition-colors duration-200"
                                        style={{ color: "#FFFFFF" }}
                                    >
                                        View Profile
                                    </button>
                                </article>
                            ))}
                        </div>
                    )}
                </div>
            )}
        </section>
    );
}

export default Clients;

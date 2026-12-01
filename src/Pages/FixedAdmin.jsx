import "./Admin.css";
import { useNavigate } from "react-router-dom";
import { useState, useEffect } from "react";

import * as XLSX from "xlsx";
import { saveAs } from "file-saver";

const BASE_URL = "https://batballvc-backend.onrender.com";

const getImage = (img) => {
    if (!img) return "/default.png";
    if (img.startsWith("http")) return img;
    return `${BASE_URL}/uploads/${img}`;
};


function FixedAdmin() {
    const navigate = useNavigate();

    const [players, setPlayers] = useState([]);
    const [leagues, setLeagues] = useState([]);
    const [activeLeague, setActiveLeague] = useState("");
    const [bannerFile, setBannerFile] = useState(null);
    // newly
    const [matchLeagueId, setMatchLeagueId] = useState("");
    const [teamA, setTeamA] = useState("");
    const [teamB, setTeamB] = useState("");
    // new
    const [teams, setTeams] = useState([]);
    // new

    // const createMatch = async () => {
    //     try {
    //         const res = await fetch(`${BASE_URL}/api/matches`, {
    //             method: "POST",
    //             headers: {
    //                 "Content-Type": "application/json",
    //             },
    //             body: JSON.stringify({
    //                 leagueId: matchLeagueId,
    //                 teamA,
    //                 teamB,
    //                 runs: 0,
    //                 wickets: 0,
    //                 overs: 0,
    //                 lastBall: "",
    //                 status: "LIVE",
    //             }),
    //         });

    //         const data = await res.json();

    //         alert("Match Created Successfully");

    //         console.log(data);

    //         setTeamA("");
    //         setTeamB("");

    //     } catch (err) {
    //         console.error(err);
    //         alert("Failed to create match");
    //     }
    // };
    // newly

    const [league, setLeague] = useState({
        name: "",
        city: "",
        fee: "",
        lastDate: "",
        slug: "",
    });

    useEffect(() => {
        fetchLeagues();
    }, []);
    // new
    useEffect(() => {

        if (!matchLeagueId) return;

        fetchTeams();

    }, [matchLeagueId]);
    // new

    const fetchLeagues = async () => {
        try {
            const res = await fetch(`${BASE_URL}/api/leagues`);
            const data = await res.json();
            setLeagues(data || []);
        } catch (err) {
            console.error("Fetch leagues error:", err);
        }
    };
    // new
    const fetchTeams = async () => {

        try {

            const res = await fetch(
                `${BASE_URL}/api/teams/${matchLeagueId}`
            );

            const data = await res.json();

            console.log("Teams:", data);

            setTeams(Array.isArray(data) ? data : []);

        } catch (err) {

            console.log(err);

            setTeams([]);
        }
    };
    // new

    // ✅ FIXED
    const fetchPlayers = async (leagueId) => {
        if (!leagueId) {
            console.error("❌ Invalid leagueId:", leagueId);
            return;
        }

        try {
            console.log("Fetching players for:", leagueId);

            const res = await fetch(`${BASE_URL}/api/players-all/${leagueId}`);

            if (!res.ok) {
                throw new Error("API failed");
            }

            const data = await res.json();

            setPlayers(Array.isArray(data) ? data : []);
        } catch (err) {
            console.error("Fetch players error:", err);
            setPlayers([]);
        }
    };

    const handleChange = (e) => {
        setLeague({
            ...league,
            [e.target.name]: e.target.value,
        });
    };

    const handleImageUpload = (e) => {
        setBannerFile(e.target.files[0]);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (!league.name) return alert("Enter league name");

        try {
            const formData = new FormData();

            formData.append("name", league.name);
            formData.append("village", league.city || "");
            formData.append("entryFee", league.fee || 0);
            formData.append("lastDate", league.lastDate || "");
            formData.append("slug", league.slug || "");

            if (bannerFile) {
                formData.append("banner", bannerFile);
            }

            const res = await fetch(`${BASE_URL}/api/create-league`, {
                method: "POST",
                body: formData,
            });

            const data = await res.json();

            if (!res.ok) {
                console.error("SERVER ERROR:", data);
                alert(data.msg || "Failed to create league ❌");
                return;
            }

            alert("League Created ✅");
            fetchLeagues();

            setLeague({
                name: "",
                city: "",
                fee: "",
                lastDate: "",
                slug: "",
            });

            setBannerFile(null);

        } catch (err) {
            console.error("CREATE ERROR:", err);
            alert("Error creating league ❌");
        }
    };

    const handleDeleteLeague = async (id) => {
        if (!window.confirm("Delete this league?")) return;

        try {
            await fetch(`${BASE_URL}/api/leagues/${id}`, {
                method: "DELETE",
            });

            fetchLeagues();
            setActiveLeague("");
        } catch (err) {
            console.error(err);
        }
    };

    const handleDeletePlayer = async (id) => {
        if (!window.confirm("Delete player?")) return;

        try {
            await fetch(`${BASE_URL}/api/players/${id}`, {
                method: "DELETE",
            });

            fetchPlayers(activeLeague);
        } catch (err) {
            console.error(err);
        }
    };

    const handleSelectLeague = (lg) => {
        setActiveLeague(lg._id);
        fetchPlayers(lg._id);
    };

    const handleLogout = () => {
        localStorage.removeItem("adminLoggedIn");
        navigate("/");
    };

    // ✅ FIXED EXPORT API
    const exportLeaguePlayers = async () => {

        if (!activeLeague) {
            alert("Select a league first");
            return;
        }

        try {

            const res = await fetch(
                `${BASE_URL}/api/players-all/${activeLeague}`
            );

            if (!res.ok) {
                alert("API error");
                return;
            }

            const data = await res.json();

            if (!Array.isArray(data) || data.length === 0) {
                alert("No players found");
                return;
            }

            // ✅ FORMAT DATA
            const formatted = data.map((p) => ({

                Name: p.name || "",

                Village: p.village || "",

                Role: p.role || "",

                Mobile: p.mobile || "",

                TShirtSize: p.tshirtSize || "",

                PantSize: p.pantSize || "",

                Team: p.teamId?.name || "Unsold",

                Bid: Number(p.price || 0),

                Status: p.status || "unsold",

                Photo: p.photo || "",

            }));

            // ✅ CREATE SHEET
            const worksheet = XLSX.utils.json_to_sheet(formatted);

            // ✅ AUTO COLUMN WIDTH
            worksheet["!cols"] = [
                { wch: 25 }, // Name
                { wch: 20 }, // Village
                { wch: 18 }, // Role
                { wch: 18 }, // Mobile
                { wch: 15 }, // TShirt
                { wch: 15 }, // Pant
                { wch: 20 }, // Team
                { wch: 12 }, // Bid
                { wch: 15 }, // Status
                { wch: 50 }, // Photo
            ];

            // ✅ WORKBOOK
            const workbook = XLSX.utils.book_new();

            XLSX.utils.book_append_sheet(
                workbook,
                worksheet,
                "Players"
            );

            // ✅ EXPORT
            const fileBuffer = XLSX.write(workbook, {
                bookType: "xlsx",
                type: "array",
            });

            const blob = new Blob(
                [fileBuffer],
                {
                    type:
                        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
                }
            );

            saveAs(blob, `${activeLeague}_Players.xlsx`);

        } catch (err) {

            console.error("Export Error:", err);

            alert("Export failed ❌");
        }
    };
    const editLeague = async (league) => {

        const newDate = prompt(
            "Enter new date (YYYY-MM-DD)",
            league.lastDate?.split("T")[0]
        );

        if (!newDate) return;

        try {

            const res = await fetch(
                `${BASE_URL}/api/leagues/${league._id}`,
                {
                    method: "PUT",

                    headers: {
                        "Content-Type": "application/json",
                    },

                    body: JSON.stringify({
                        lastDate: newDate,
                    }),
                }
            );

            const data = await res.json();

            console.log(data);

            if (!res.ok) {
                alert(data.msg || "Update failed ❌");
                return;
            }

            alert("League updated ✅");

            fetchLeagues();

        } catch (err) {

            console.error(err);

            alert("Update failed ❌");
        }
    };
    // newly
    const createMatch = async () => {
        if (teamA === teamB) {

            alert("Select different teams");

            return;
        }
        try {

            const res = await fetch(
                `${BASE_URL}/api/matches`,
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                    },
                    body: JSON.stringify({
                        leagueId: matchLeagueId,
                        teamA,
                        teamB,
                        runs: 0,
                        wickets: 0,
                        overs: 0,
                        lastBall: "",
                        status: "LIVE",
                    }),
                }
            );

            const data = await res.json();

            console.log(data);

            alert("Match Created Successfully");

            setTeamA("");
            setTeamB("");

        } catch (err) {

            console.error(err);

            alert("Failed to create match");
        }
    };
    // newly
    return (
        <div className="hero-section admin-container">

            <div className="admin-card">
                <h3>Create League</h3>

                <form onSubmit={handleSubmit}>
                    <input name="name" placeholder="League Name" value={league.name} onChange={handleChange} />
                    <input name="city" placeholder="Village" value={league.city} onChange={handleChange} />
                    <input name="fee" placeholder="Entry Fee" value={league.fee} onChange={handleChange} />
                    <input name="lastDate" type="date" value={league.lastDate} onChange={handleChange} />
                    <input name="slug" placeholder="League Code" value={league.slug} onChange={handleChange} />

                    <input type="file" onChange={handleImageUpload} />

                    <button>Create League</button>
                </form>
            </div>

            <div className="players-section">
                <h3>Leagues</h3>

                {leagues.length === 0 && <p>No leagues found</p>}

                <div className="league-tabs">
                    {leagues.map((lg) => (
                        <div key={lg._id} className="league-tab-wrapper">

                            <button
                                className={`league-tab ${activeLeague === lg._id ? "active-tab" : ""}`}
                                onClick={() => handleSelectLeague(lg)}
                            >
                                <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
                                    <img
                                        src={getImage(lg.banner)}
                                        onError={(e) => (e.target.src = "/default.png")}
                                        style={{ width: 28, height: 28, borderRadius: "50%" }}
                                        alt="league"
                                    />
                                    {lg.name}
                                </div>
                            </button>

                            <button onClick={() => navigate(`/auction/${lg._id}`)}>
                                Auction
                            </button>

                            <button
                                onClick={() => editLeague(lg)}
                                style={{
                                    marginRight: "10px",
                                    background: "#f59e0b",
                                    color: "white",
                                    border: "none",
                                    padding: "8px 12px",
                                    borderRadius: "6px",
                                    cursor: "pointer"
                                }}
                            >
                                Edit Date
                            </button>

                            <button onClick={() => handleDeleteLeague(lg._id)}>
                                ×
                            </button>


                        </div>
                    ))}
                </div>

                <button onClick={exportLeaguePlayers} className="create-btn">
                    Export League Players
                </button>

                {activeLeague && (
                    <div className="players-table">

                        {players.length === 0 ? (
                            <p>No players</p>
                        ) : (
                            players.map((p) => (
                                <div key={p._id} className="player-row">

                                    <img
                                        src={getImage(p.photo)}
                                        onError={(e) => (e.target.src = "/default.png")}
                                        className="player-image"
                                        alt="player"
                                    />

                                    <div>{p.name}</div>
                                    <div>{p.village}</div>
                                    <div>{p.role}</div>

                                    <button onClick={() => handleDeletePlayer(p._id)}>
                                        Delete
                                    </button>

                                </div>
                            ))
                        )}

                    </div>
                )}
            </div>
            {/* newly
             */}
            <div className="admin-card" style={{ marginTop: "20px" }}>

                <h3>🏏 Create Match</h3>

                <select
                    value={matchLeagueId}
                    onChange={(e) =>
                        setMatchLeagueId(e.target.value)
                    }
                >
                    <option value="">
                        Select League
                    </option>

                    {leagues.map((league) => (
                        <option
                            key={league._id}
                            value={league._id}
                        >
                            {league.name}
                        </option>
                    ))}
                </select>

                <select
                    value={teamA}
                    onChange={(e) =>
                        setTeamA(e.target.value)
                    }
                >

                    <option value="">
                        Select Team A
                    </option>

                    {teams.map((team) => (

                        <option
                            key={team._id}
                            value={team.name}
                        >
                            {team.name}
                        </option>

                    ))}

                </select>

                <select
                    value={teamB}
                    onChange={(e) =>
                        setTeamB(e.target.value)
                    }
                >

                    <option value="">
                        Select Team B
                    </option>

                    {teams.map((team) => (

                        <option
                            key={team._id}
                            value={team.name}
                        >
                            {team.name}
                        </option>

                    ))}

                </select>

                <button onClick={createMatch}>
                    Create Match
                </button>

            </div>
            {/* newly */}
            <button onClick={handleLogout}>Logout</button>
        </div>
    );
}

export default FixedAdmin;
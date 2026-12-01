import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import BASE_URL from "../api";

export default function MatchList() {

    const { leagueId } = useParams();
    const navigate = useNavigate();

    const [matches, setMatches] = useState([]);

    useEffect(() => {
        loadMatches();
    }, []);

    const loadMatches = async () => {
        try {
            console.log("League ID:", leagueId);

            const res = await fetch(
                `${BASE_URL}/api/matches/${leagueId}`
            );

            const data = await res.json();

            console.log("API Response:", data);
            console.log("League ID from URL:", leagueId);
            console.log("Matches returned:", data);

            setMatches(Array.isArray(data) ? data : []);
        } catch (err) {
            console.error(err);
        }
    };
    console.log("Current matches state:", matches);
    return (
        <div className="container mt-4">
            <h2>🏏 League Matches</h2>

            {/* <pre>
                {JSON.stringify(matches, null, 2)}
            </pre> */}

            {matches.map((match) => (
                <div
                    key={match._id}
                    style={{
                        background: "#1e293b",
                        color: "white",
                        padding: "20px",
                        borderRadius: "12px",
                        marginBottom: "15px",
                        boxShadow: "0 4px 12px rgba(0,0,0,0.3)",
                    }}
                >
                    <h3>
                        🏏 {match.teamA} vs {match.teamB}
                    </h3>

                    <h2 style={{ color: "#22c55e" }}>
                        {match.runs}/{match.wickets}
                    </h2>

                    <p>Overs: {match.overs}</p>

                    <p>Last Ball: {match.lastBall}</p>

                    <p>
                        🔴 <b>{match.status}</b>
                    </p>

                    <button
                        className="btn btn-danger"
                        onClick={() =>
                            navigate(`/live-score/${match._id}`)
                        }
                    >
                        View Live Score
                    </button>
                </div>
            ))}
        </div>
    );
}
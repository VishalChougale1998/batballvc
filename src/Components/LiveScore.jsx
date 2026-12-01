import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";

const BASE_URL = "http://localhost:5000";

export default function LiveScore() {
    const { matchId } = useParams();

    const [match, setMatch] = useState(null);

    const loadMatch = async () => {
        try {
            const res = await fetch(
                `${BASE_URL}/api/match/${matchId}`
            );

            const data = await res.json();

            setMatch(data);
        } catch (err) {
            console.log(err);
        }
    };

    useEffect(() => {
        loadMatch();

        const interval = setInterval(loadMatch, 5000);

        return () => clearInterval(interval);
    }, []);

    if (!match) return <h2>Loading...</h2>;

    return (
        <div className="container mt-4 text-center">
            <h2>🏏 LIVE MATCH</h2>

            <h3>
                {match.teamA} vs {match.teamB}
            </h3>

            <h1>
                {match.runs}/{match.wickets}
            </h1>

            <h4>Overs: {match.overs}</h4>

            <h4>Last Ball: {match.lastBall}</h4>

            <h5 style={{ color: "red" }}>
                🔴 LIVE
            </h5>
        </div>
    );
}

// export default function LiveScore() {
//     return (
//         <div style={{ padding: "50px" }}>
//             <h1>LIVE SCORE PAGE WORKING ✅</h1>
//         </div>
//     );
// }
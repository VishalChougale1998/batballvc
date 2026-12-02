
import dotenv from "dotenv";
dotenv.config();

import express from "express";
import mongoose from "mongoose";
import cors from "cors";
import multer from "multer";
import { v2 as cloudinary } from "cloudinary";
import { CloudinaryStorage } from "multer-storage-cloudinary";
import Razorpay from "razorpay";
import crypto from "crypto";

import League from "./models/League.js";
import Player from "./models/Player.js";
import Team from "./models/Team.js";
import Match from "./models/Match.js";
import leagueRoutes from "./routes/leagueRoutes.js";
// import Match from "./models/Match.js";

const app = express();

/* ================= CLOUDINARY ================= */
cloudinary.config({
    cloud_name: process.env.CLOUD_NAME,
    api_key: process.env.API_KEY,
    api_secret: process.env.API_SECRET,
});

/* ================= STORAGE ================= */
const storage = new CloudinaryStorage({
    cloudinary,
    params: {
        folder: "auction_app",
        allowed_formats: ["jpg", "jpeg", "png"],
    },
});
const upload = multer({ storage });

/* ================= MIDDLEWARE ================= */
app.use(cors({ origin: "*" }));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

/* ================= ROUTES ================= */

app.get("/", (req, res) => res.send("API running ✅"));
app.use("/api/leagues", leagueRoutes);

/* ---------- CREATE LEAGUE ---------- */
app.post("/api/create-league", upload.single("banner"), async (req, res) => {
    try {
        const { name, village, entryFee, lastDate } = req.body;

        if (!name) {
            return res.status(400).json({ msg: "Name is required" });
        }

        const league = await League.create({
            name,
            village,
            entryFee: Number(entryFee || 0),
            lastDate: lastDate ? new Date(lastDate) : null,
            banner: req.file?.path || ""
        });

        res.json(league);

    } catch (err) {
        console.error("CREATE LEAGUE ERROR:", err);
        res.status(500).json({ msg: err.message });
    }
});

/* ---------- REGISTER PLAYER ---------- */
app.post("/api/register", upload.single("photo"), async (req, res) => {

    try {

        console.log(req.body);

        const player = await Player.create({

            name: req.body.name,
            village: req.body.village,
            role: req.body.role,

            mobile: req.body.mobile,

            tshirtSize: req.body.tshirtSize,

            pantSize: req.body.pantSize,

            leagueId: String(req.body.leagueId),

            photo: req.file?.path || "",

        });

        res.json(player);

    } catch (err) {

        console.error("REGISTER ERROR:", err);

        res.status(500).json({
            msg: err.message,
        });
    }
});

/* ---------- GET UNSOLD PLAYERS ---------- */
app.get("/api/players/:leagueId", async (req, res) => {
    try {
        const players = await Player.find({
            leagueId: new mongoose.Types.ObjectId(req.params.leagueId),
            status: "unsold"
        });

        res.json(players);

    } catch (err) {
        console.error("GET PLAYERS ERROR:", err);
        res.status(500).json({ msg: err.message });
    }
});

/* ---------- GET ALL PLAYERS ---------- */
app.get("/api/players-all/:leagueId", async (req, res) => {
    try {
        const players = await Player.find({
            leagueId: new mongoose.Types.ObjectId(req.params.leagueId)
        });

        res.json(players);

    } catch (err) {
        console.error("GET ALL PLAYERS ERROR:", err);
        res.status(500).json({ msg: err.message });
    }
});

/* ---------- DELETE PLAYER ---------- */
app.delete("/api/leagues/:id", async (req, res) => {

    try {

        const leagueId = req.params.id;

        // ✅ DELETE ALL PLAYERS
        await Player.deleteMany({
            leagueId: String(leagueId),
        });

        // ✅ DELETE ALL TEAMS
        await Team.deleteMany({
            leagueId: String(leagueId),
        });

        // ✅ DELETE LEAGUE
        await League.findByIdAndDelete(leagueId);

        res.json({
            success: true,
            msg: "League deleted successfully",
        });

    } catch (err) {

        console.error(err);

        res.status(500).json({
            success: false,
            msg: "Delete failed",
        });
    }
});

/* ---------- CREATE TEAM ---------- */
app.post("/api/teams", async (req, res) => {
    try {
        const team = await Team.create({
            ...req.body,
            leagueId: new mongoose.Types.ObjectId(req.body.leagueId)
        });

        res.json(team);

    } catch (err) {
        console.error("CREATE TEAM ERROR:", err);
        res.status(500).json({ msg: err.message });
    }
});

/* ---------- ADD PLAYER TO TEAM ---------- */
app.post("/api/teams/add-player", async (req, res) => {
    try {
        const { teamId, playerId, price } = req.body;

        const team = await Team.findById(teamId);
        const player = await Player.findById(playerId);

        if (!team || !player) {
            return res.status(400).json({ msg: "Invalid team/player" });
        }

        if (player.status === "sold") {
            return res.status(400).json({ msg: "Player already sold" });
        }

        if (team.purse < price) {
            return res.status(400).json({ msg: "Not enough purse" });
        }

        player.status = "sold";
        player.teamId = teamId;
        player.price = price;
        await player.save();

        team.players.push({ playerId, price });
        team.purse -= price;
        await team.save();

        res.json({ success: true });

    } catch (err) {
        console.error("ADD PLAYER ERROR:", err);
        res.status(500).json({ msg: err.message });
    }
});

/* ================== 🔥 FIX 1: EXPORT API ================== */
app.get("/api/players-league/:leagueId", async (req, res) => {
    try {
        const players = await Player.find({
            leagueId: new mongoose.Types.ObjectId(req.params.leagueId)
        }).populate("teamId");

        res.json(players);

    } catch (err) {
        console.error("EXPORT PLAYERS ERROR:", err);
        res.status(500).json({ msg: err.message });
    }
});

/* ================== 🔥 FIX 2: UNSOLD PLAYER ================== */
app.post("/api/players/unsold", async (req, res) => {
    try {
        const { playerId } = req.body;

        const player = await Player.findById(playerId);
        if (!player) {
            return res.status(404).json({ msg: "Player not found" });
        }

        const teamId = player.teamId;
        const price = player.price;

        // update player
        player.status = "unsold";
        player.teamId = null;
        player.price = 0;
        await player.save();

        // update team
        if (teamId) {
            const team = await Team.findById(teamId);

            if (team) {
                team.players = team.players.filter(
                    (p) => p.playerId.toString() !== playerId
                );

                team.purse += price;

                await team.save();
            }
        }

        res.json({ success: true });

    } catch (err) {
        console.error("UNSOLD ERROR:", err);
        res.status(500).json({ msg: err.message });
    }
});

/* ---------- DELETE TEAM ---------- */
app.delete("/api/teams/:id", async (req, res) => {
    try {
        const teamId = req.params.id;

        await Player.updateMany(
            { teamId },
            { $set: { status: "unsold", teamId: null, price: 0 } }
        );

        await Team.findByIdAndDelete(teamId);

        res.json({ success: true });

    } catch (err) {
        console.error("DELETE TEAM ERROR:", err);
        res.status(500).json({ msg: "Error deleting team" });
    }
});

/* ---------- GET TEAMS ---------- */
app.get("/api/teams/with-players/:leagueId", async (req, res) => {
    try {
        const teams = await Team.find({
            leagueId: new mongoose.Types.ObjectId(req.params.leagueId)
        }).populate("players.playerId");

        res.json(teams);

    } catch (err) {
        console.error("GET TEAMS ERROR:", err);
        res.status(500).json({ msg: err.message });
    }
});
// newly
// GET TEAMS OF LEAGUE
app.get("/api/teams/:leagueId", async (req, res) => {
    try {

        const teams = await Team.find({
            leagueId: req.params.leagueId,
        });

        res.json(teams);

    } catch (err) {

        console.log(err);

        res.status(500).json({
            msg: "Server Error",
        });
    }
});
// newly

// ==================UPDATE==================
app.put("/api/leagues/:id", async (req, res) => {

    try {

        const updatedLeague = await League.findByIdAndUpdate(
            req.params.id,
            {
                name: req.body.name,
                village: req.body.village,
                entryFee: req.body.entryFee,
                lastDate: req.body.lastDate,
            },
            { new: true }
        );

        res.json(updatedLeague);

    } catch (err) {

        console.error("UPDATE LEAGUE ERROR:", err);

        res.status(500).json({
            msg: err.message,
        });
    }
});

/* ================= PAYMENT ================= */

const razorpay = new Razorpay({
    key_id: process.env.RAZORPAY_KEY_ID,
    key_secret: process.env.RAZORPAY_KEY_SECRET,
});

app.post("/api/create-order", async (req, res) => {
    try {
        const { amount } = req.body;

        const order = await razorpay.orders.create({
            amount: amount * 100,
            currency: "INR",
        });

        res.json(order);

    }
    catch (err) {
        console.error("RAZORPAY ORDER ERROR:", err);

        res.status(500).json({
            error: "Order failed",
            details: err.error?.description || err.message
        });
    }

});

app.post("/api/verify-payment", (req, res) => {
    const {
        razorpay_order_id,
        razorpay_payment_id,
        razorpay_signature,
    } = req.body;

    const generated = crypto
        .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
        .update(razorpay_order_id + "|" + razorpay_payment_id)
        .digest("hex");

    if (generated === razorpay_signature) {
        res.json({ success: true });
    } else {
        res.status(400).json({ success: false });
    }
});
// newl created

// ================= MATCH APIs =================

// CREATE MATCH
app.post("/api/matches", async (req, res) => {
    try {
        const match = await Match.create(req.body);
        res.json(match);
    } catch (err) {
        res.status(500).json({ msg: err.message });
    }
});

// GET ALL MATCHES OF A LEAGUE
app.get("/api/matches/:leagueId", async (req, res) => {
    try {
        const matches = await Match.find({
            leagueId: req.params.leagueId,
        });

        res.json(matches);
    } catch (err) {
        res.status(500).json({ msg: err.message });
    }
});

// GET SINGLE MATCH
app.get("/api/match/:id", async (req, res) => {
    try {
        const match = await Match.findById(req.params.id);

        res.json(match);
    } catch (err) {
        res.status(500).json({ msg: err.message });
    }
});

// UPDATE SCORE
app.put("/api/match/:id", async (req, res) => {
    try {
        const match = await Match.findByIdAndUpdate(
            req.params.id,
            req.body,
            { new: true }
        );

        res.json(match);
    } catch (err) {
        res.status(500).json({ msg: err.message });
    }
});


// newly created
app.get("/api/all-matches", async (req, res) => {
    try {
        const matches = await Match.find();
        res.json(matches);
    } catch (err) {
        res.status(500).json({ msg: err.message });
    }
});

// ................SCORE1,,,,,,,,,,,,,,
// app.get("/api/teams/:leagueId", async (req, res) => {
//     try {
//         const teams = await Team.find({
//             leagueId: req.params.leagueId
//         });

//         res.json(teams);

//     } catch (err) {
//         console.log(err);

//         res.status(500).json({
//             msg: err.message
//         });
//     }
// });

// ...............END1....................
/* ---------- FALLBACK ---------- */
app.use((req, res) => {
    res.status(404).json({ msg: "Route not found" });
});
// .................



app.get("/api/matches/:leagueId", async (req, res) => {
    try {
        const matches = await Match.find({
            leagueId: req.params.leagueId,
        });

        res.json(matches);
    } catch (err) {
        console.log(err);

        res.status(500).json({
            msg: "Server Error",
        });
    }
});
// .............................
/* ================= START ================= */

const startServer = async () => {
    try {
        await mongoose.connect(process.env.MONGO_URI);
        console.log("MongoDB Connected ✅");

        const PORT = process.env.PORT || 5000;
        app.listen(PORT, () => {
            console.log(`Server running on ${PORT} 🚀`);
        });
    } catch (err) {
        console.log("Mongo Error ❌:", err);
        process.exit(1);
    }
};

startServer();
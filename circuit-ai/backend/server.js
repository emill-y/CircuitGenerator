import express from "express";
import cors from "cors";
import generateRoute from "./routes/generate.js";
import simulateRoute from "./routes/simulate.js";
import exportRoute from "./routes/export.js";

const app = express();
app.use(cors());
app.use(express.json());

app.use("/api/generate", generateRoute);
app.use("/api/simulate", simulateRoute);
app.use("/api/export", exportRoute);

app.get("/health", (_, res) => res.json({ status: "ok" }));

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => console.log(`🔌 Circuit AI backend on port ${PORT}`));
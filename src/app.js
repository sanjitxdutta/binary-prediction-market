import express from "express";
import cors from "cors";
import v1Router from "./routes/v1/index.js";

const app = express();

app.use(cors());
app.use(express.json());

// API version 1
app.use("/api/v1", v1Router);

export default app;
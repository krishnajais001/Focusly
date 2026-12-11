import express from "express";
import cors from "cors";
import { sendResponse } from "./utils/apiResponse.js";

const app = express();

app.use(cors());
app.use(express.json());

app.get("/health", (req, res) => {
  return sendResponse(res, 200, "Server is healthy", { status: "ok" });
});

export default app;

import express from "express";
import cors from "cors";
import rateLimit from "express-rate-limit";

import { config } from "./config.js";
import { applyRouter } from "./routes/apply.js";
import { adminRouter } from "./routes/admin.js";
import { claimRouter } from "./routes/claim.js";
import { checkRouter } from "./routes/check.js";

const app = express();

app.use(cors({ origin: config.corsOrigin === "*" ? true : config.corsOrigin }));
app.use(express.json({ limit: "256kb" }));

app.use(
  rateLimit({
    windowMs: 60_000,
    limit: 60
  })
);

app.get("/health", (_req, res) => res.json({ ok: true }));

app.use("/apply", applyRouter);
app.use("/admin", adminRouter);
app.use("/claim", claimRouter);
app.use("/check", checkRouter);

app.listen(config.port, () => {
  console.log(`Trust Badge backend running on :${config.port}`);
});

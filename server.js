import express from "express";
import { sources } from "./providers.js";
const app = express(),
  load = sources(process.env);
app.disable("x-powered-by");
app.get("/api/dashboard", async (req, res) =>
  res.set("Cache-Control", "no-store").json(await load()),
);
app.use(express.static("dist"));
app.listen(Number(process.env.PORT || 3000), () =>
  console.log("AquaSense running"),
);

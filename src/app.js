require("dotenv").config();
const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const morgan = require("morgan");

const app = express();

app.use(helmet());
app.use(cors());
app.use(express.json({ limit: "20mb" }));
app.use(morgan("dev"));

app.use("/api", require("./routes"));

app.get("/health", (req, res) => res.json({ ok: true }));

module.exports = app;

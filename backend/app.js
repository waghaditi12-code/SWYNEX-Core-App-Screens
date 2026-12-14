const path = require("path");
const express = require("express");
const cors = require("cors");
const apiRoutes = require("./routes");
const { isDbConnected } = require("./config/db");
const notFound = require("./middleware/notFound");
const errorHandler = require("./middleware/errorHandler");

const app = express();

app.use(cors());
app.use(express.json({ limit: "2mb" }));
app.use(express.urlencoded({ extended: true }));

app.get("/api/health", (req, res) => {
  res.status(200).json({
    ok: true,
    service: "StudySphere API",
    dbConnected: isDbConnected(),
  });
});

app.use("/api", apiRoutes);

// Serve frontend files from parent folder (SWYNEX-Core-App-Screens)
const frontendDir = path.join(__dirname, "..");
app.use(express.static(frontendDir));

app.get("/", (req, res) => {
  res.sendFile(path.join(frontendDir, "index.html"));
});

app.use(notFound);
app.use(errorHandler);

module.exports = app;
require("dotenv").config();
const app = require("./app");
const { connectDB } = require("./config/db");

const PORT = process.env.PORT || 5000;

(async () => {
  try {
    await connectDB();
  } catch (err) {
    console.error("Database connection warning:", err.message);
  }

  app.listen(PORT, () => {
    console.log(`StudySphere server running on port ${PORT}`);
  });
})();
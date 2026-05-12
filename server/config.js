const path = require("path");
const dotenv = require("dotenv");

dotenv.config({ path: path.resolve(process.cwd(), ".env") });

module.exports = {
  port: Number(process.env.PORT || 4000),
  accessSecret: process.env.JWT_ACCESS_SECRET || "dev-access-secret",
  refreshSecret: process.env.JWT_REFRESH_SECRET || "dev-refresh-secret",
  accessTtl: process.env.ACCESS_TOKEN_TTL || "20m",
  refreshTtl: process.env.REFRESH_TOKEN_TTL || "30d",
  dbFile: path.resolve(process.cwd(), "data", "db.json"),
  connectorApiKey: process.env.CONNECTOR_API_KEY || "",
  connectorUrls: {
    blinkit: process.env.BLINKIT_CONNECTOR_URL || "",
    zepto: process.env.ZEPTO_CONNECTOR_URL || "",
    instamart: process.env.INSTAMART_CONNECTOR_URL || "",
    bigbasket: process.env.BIGBASKET_CONNECTOR_URL || ""
  }
};

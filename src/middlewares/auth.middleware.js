const { verifyAccessToken } = require("../services/token.services");

module.exports = (req, res, next) => {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : null;

  if (!token) {
    return res.status(401).json({ success: false, message: "Unauthorized" });
  }

  try {
    req.user = verifyAccessToken(token); // { userId, email }
    next();
  } catch {
    return res.status(401).json({ success: false, message: "Invalid token" });
  }
};

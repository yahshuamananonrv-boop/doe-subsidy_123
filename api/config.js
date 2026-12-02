// Public connection settings for the browser. The anon key is designed to be public:
// what it can reach is limited by the database access rules (row level security).
module.exports = (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("Content-Type", "application/json");
  const url = (process.env.SUPABASE_URL || "").trim().replace(/\/+$/, "");
  const anonKey = (process.env.SUPABASE_ANON_KEY || "").trim();
  res.status(200).send(JSON.stringify(url && anonKey ? { url, anonKey } : {}));
};

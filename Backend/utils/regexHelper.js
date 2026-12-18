/**
 * Safely normalizes and escapes user-provided strings for MongoDB $regex queries
 * to prevent regex injection and catastrophic backtracking (ReDoS).
 */
const escapeRegex = (value, maxLength = 100) => {
  if (typeof value !== "string") {
    return "";
  }

  const trimmed = value.trim().slice(0, maxLength);
  if (!trimmed) {
    return "";
  }

  return trimmed.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
};

module.exports = { escapeRegex };

const { getPool } = require("../config/db");

async function logAudit({
  userId = null,
  action,
  resourceType,
  resourceId = null,
  request = null,
  metadata = null,
}) {
  try {
    const pool = getPool();
    const ip = request?.ip || request?.socket?.remoteAddress || null;
    const ua = request?.get?.("user-agent") || null;
    await pool.execute(
      `INSERT INTO audit_log
       (user_id, action, resource_type, resource_id, ip_address, user_agent, metadata)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        userId,
        action,
        resourceType,
        resourceId,
        ip ? String(ip).slice(0, 45) : null,
        ua ? String(ua).slice(0, 500) : null,
        metadata ? JSON.stringify(metadata) : null,
      ],
    );
  } catch {
    // Audit logging must never break primary user flows
  }
}

module.exports = { logAudit };

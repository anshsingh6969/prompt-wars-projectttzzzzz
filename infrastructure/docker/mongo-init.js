// Initialize MongoDB indexes for MEDISCOPE AI
db = db.getSiblingDB("mediscope_ai");

db.users.createIndex({ email: 1 }, { unique: true });
db.user_sessions.createIndex({ sessionTokenHash: 1 }, { unique: true });
db.user_sessions.createIndex({ userId: 1, expiresAt: 1 });
db.investigations.createIndex({ userId: 1, createdAt: -1 });
db.investigations.createIndex({ userId: 1, status: 1 });
db.sources.createIndex({ investigationId: 1, userId: 1 });
db.sources.createIndex({ url: 1, investigationId: 1 });
db.evidence.createIndex({ investigationId: 1, userId: 1, classification: 1 });
db.reports.createIndex({ investigationId: 1 }, { unique: true });
db.reports.createIndex({ userId: 1, createdAt: -1 });
db.conversations.createIndex({ investigationId: 1, userId: 1 });
db.bookmarks.createIndex({ userId: 1, investigationId: 1 }, { unique: true });
db.audit_events.createIndex({ userId: 1, timestamp: -1 });
db.audit_events.createIndex({ timestamp: -1 });

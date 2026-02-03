import "dotenv/config";

// // Import ALL workers
import "./analytics.worker.js";
import "./last-conversation-summary.worker.js";
import "./conversation-snapshot.worker.js";
import "./user-memory.worker.js";
import "./extract-text-from-files.worker.js";
import "./embed-text.worker.js";

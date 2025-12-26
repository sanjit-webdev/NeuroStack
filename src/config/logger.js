import winston from "winston";
import path from "path";
import fs from "fs";
import "winston-daily-rotate-file";

/* Ensure logs directory exists */
const logDir = path.join(process.cwd(), "logs");
if (!fs.existsSync(logDir)) {
  fs.mkdirSync(logDir, { recursive: true });
}

/* Daily rotate transport */
const dailyRotateFileTransport = new winston.transports.DailyRotateFile({
  filename: path.join(logDir, "%DATE%", "app-%DATE%.log"), // folder and file
  datePattern: "YYYY-MM-DD",
  zippedArchive: false,
  maxFiles: "14d", // keep 14 days of logs
  level: "info",
});

const errorRotateFileTransport = new winston.transports.DailyRotateFile({
  filename: path.join(logDir, "%DATE%", "error-%DATE%.log"),
  datePattern: "YYYY-MM-DD",
  zippedArchive: false,
  maxFiles: "30d",
  level: "error",
});

const logger = winston.createLogger({
  level: "info",
  format: winston.format.combine(
    winston.format.timestamp({ format: "YYYY-MM-DD HH:mm:ss" }),
    winston.format.errors({ stack: true }),
    winston.format.json()
  ),
  transports: [
    new winston.transports.Console(),
    dailyRotateFileTransport,
    errorRotateFileTransport,
  ],
});

export default logger;

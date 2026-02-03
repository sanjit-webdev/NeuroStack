import multer from 'multer';
import { diskMulter } from './infra/storage.config.js';

export const uploadGuard = (req, res, next) => {
    const MAX_LIMIT = 2 * 1024 * 1024 * 1024; // 2GB

    // 2. Execute Disk Upload
    return diskMulter.single('file')(req, res, (err) => {
        if (err instanceof multer.MulterError) {
            const detail = err.code === 'LIMIT_FILE_SIZE'
                ? "File is too large."
                : err.message;

            return res.status(400).json({
                success: false,
                message: "Validation failed",
                errors: [detail]
            });
        }

        if (err) {
            return res.status(400).json({
                success: false,
                message: "Validation failed",
                errors: [err.message]
            });
        }

        // 3. Check if file actually exists
        if (!req.file) {
            return res.status(400).json({
                success: false,
                message: "Validation failed",
                errors: ["\"file\" is required"]
            });
        }

        if (req.file.size > MAX_LIMIT) {
            return res.status(413).json({
                success: false,
                message: "Validation failed",
                errors: ["File size exceeds the 2GB limit."]
            });
        }

        next();
    });
};
import { FileStorage } from '@flystorage/file-storage';
import { LocalStorageAdapter } from '@flystorage/local-fs';
import multer from 'multer';
import path from 'path';
import fs from 'fs';

// 1. Setup persistent storage path
// Using 'storage/uploads' is cleaner for production structures
const UPLOAD_PATH = path.resolve('./storage/uploads');

if (!fs.existsSync(UPLOAD_PATH)) {
    fs.mkdirSync(UPLOAD_PATH, { recursive: true });
}

/**
 * FLYSTORAGE CONFIGURATION
 * This is your abstraction layer. While Multer handles the incoming HTTP stream,
 * Flystorage will handle your long-term file management (delete, move, check).
 */
const adapter = new LocalStorageAdapter(UPLOAD_PATH);
export const flystorage = new FileStorage(adapter);

/**
 * FILE FILTER
 * Security check to ensure we only accept document types for RAG.
 */
const fileFilter = (req, file, cb) => {
    const allowedTypes = [
        'application/pdf', 
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 
        'text/plain'
    ];
    
    if (allowedTypes.includes(file.mimetype)) {
        cb(null, true);
    } else {
        cb(new Error('Invalid file type. Only PDF, DOCX, and TXT are supported.'), false);
    }
};

/**
 * MULTER DISK CONFIGURATION
 * We now only use Disk Storage. This ensures that even 2GB files 
 * stream directly to the SSD without bloating the Node.js RAM.
 */
const diskStorage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, UPLOAD_PATH);
    },
    filename: (req, file, cb) => {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        // Clean filename for the OS
        const extension = path.extname(file.originalname).toLowerCase();
        cb(null, `alero-${uniqueSuffix}${extension}`);
    }
});

// The single "Source of Truth" for uploads
export const diskMulter = multer({ 
    storage: diskStorage,
    // fileFilter: fileFilter,
    limits: { 
        fileSize: 2 * 1024 * 1024 * 1024 // 2GB Absolute Cap
    }
});
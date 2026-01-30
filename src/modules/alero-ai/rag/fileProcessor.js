import { PDFParse } from "pdf-parse";
import fs from "node:fs/promises";

import { flystorage } from '../infra/storage.config.js';
import { getDocumentById, updateDocument } from "../alero.repository.js";

export const fileProcessor = {
    async extractContextFromFile(documentId) {
        try {
            const doc = await getDocumentById(documentId);
            if (!doc) throw new Error("Document not found");

            let extractedText = "";

            if (doc.filename.toLowerCase().endsWith('.pdf')) {
                // 2. IMPORTANT: You must AWAIT the fs.readFile
                const dataBuffer = await fs.readFile(doc.filePath);
                const parser = new PDFParse({ data: dataBuffer });
                const result = await parser.getText();
                extractedText = result.pages
                    .map(p => p.text)
                    .join("\n\n");

                await updateDocument(documentId, {extractedText});
            } else {
                // Use tempPath consistently
                extractedText = await fs.readFile(doc.filePath, 'utf-8');
                await updateDocument(documentId, { extractedText });
            }

            const cleanedText = extractedText.replace(/\s+/g, ' ').trim();
            console.log(`[RAG] Successfully extracted ${cleanedText.length} characters.`);
        
        } catch (error) {
            console.error(`[EXTRACTION-ERROR]:`, error);
            throw error;
        }
    },

    async extractKeywordContext(file, keywords, contextWindow = 2000) {
        let textSource;

        if (file.buffer) {
            // Case A: File is in RAM (Buffer)
            const data = await pdf(file.buffer);
            textSource = data.text;
            return this._simpleSearch(textSource, keywords, contextWindow);
        } else {
            // Case B: File is on DISK (Stream it to save RAM)
            return await this._streamSearch(file.path, keywords, contextWindow);
        }
    },

    /**
     * Helper: Memory-efficient stream search for local disk files.
     */
    async _streamSearch(filePath, keywords, limit) {
        const fileStream = fs.createReadStream(filePath);
        const rl = readline.createInterface({
            input: fileStream,
            crlfDelay: Infinity
        });

        let foundContext = "";
        const searchTerms = keywords.map(k => k.toLowerCase());

        for await (const line of rl) {
            const lowerLine = line.toLowerCase();
            const matches = searchTerms.some(term => lowerLine.includes(term));

            if (matches) {
                foundContext += line + "\n";
            }

            // Stop if we've collected enough context for the LLM prompt
            if (foundContext.length >= limit) {
                rl.close();
                fileStream.destroy();
                break;
            }
        }
        return foundContext;
    },

    /**
     * Helper: Basic string search for smaller buffers.
     */
    _simpleSearch(text, keywords, limit) {
        // Simple logic to find lines containing keywords
        const lines = text.split('\n');
        let context = "";

        for (const line of lines) {
            if (keywords.some(k => line.toLowerCase().includes(k.toLowerCase()))) {
                context += line + "\n";
            }
            if (context.length >= limit) break;
        }
        return context;
    }
};
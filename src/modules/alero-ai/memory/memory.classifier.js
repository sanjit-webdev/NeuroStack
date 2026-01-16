/**
 * Checks if a text might contain user memory (personal info or preferences)
 * @param {string} text - The user message
 * @returns {boolean} - true if the text likely contains user memory
 */
export function mightContainUserMemory(text) {
    if (!text || typeof text !== "string") return false;

    // Common patterns where users reveal personal info or preferences
    const memoryPatterns = [
        // Risk tolerance / style
        "\\bi am a conservative investor\\b",
        "\\bi am a risk taker\\b",
        "\\bi prefer long-term investments\\b",
        "\\bi prefer short-term trading\\b",
        "\\bi like swing trading\\b",
        "\\bi prefer day trading\\b",

        // Asset preferences
        "\\bi trade stocks\\b",
        "\\bi trade crypto\\b",
        "\\bi invest in forex\\b",
        "\\bi invest in commodities\\b",
        "\\bi prefer etfs\\b",
        "\\bi like bonds\\b",

        // Trading strategies
        "\\bi use technical analysis\\b",
        "\\bi use fundamental analysis\\b",
        "\\bi follow trend following strategies\\b",
        "\\bi like mean reversion strategies\\b",
        "\\bi use moving averages\\b",
        "\\bi follow news-driven trades\\b",

        // Frequency / capital
        "\\bi invest monthly\\b",
        "\\bi trade daily\\b",
        "\\bi trade weekly\\b",
        "\\bi have a capital of\\b",
        "\\bi am starting with\\b",

        // Preferences / goals
        "\\bi aim for high returns\\b",
        "\\bi want stable growth\\b",
        "\\bi prefer passive income\\b",
        "\\bi want short-term profits\\b",
        "\\bi follow dividend investing\\b",
    ];


    const regex = new RegExp(memoryPatterns.join("|"), "i");
    return regex.test(text);
}

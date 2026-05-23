const fs = require('fs').promises;
const path = require('path');

// Path to store moderation data
const MODERATION_FILE = path.join(__dirname, '..', 'data', 'moderation.json');

// Ensure data directory exists
async function ensureDataDir() {
    try {
        await fs.mkdir(path.join(__dirname, '..', 'data'), { recursive: true });
        // Initialize file if it doesn't exist
        try {
            await fs.access(MODERATION_FILE);
        } catch {
            await fs.writeFile(MODERATION_FILE, JSON.stringify({ warnings: {}, actions: [] }, null, 2));
        }
    } catch (error) {
        console.error('Error setting up moderation data:', error);
    }
}

// Load moderation data
async function loadModerationData() {
    try {
        const data = await fs.readFile(MODERATION_FILE, 'utf8');
        return JSON.parse(data);
    } catch (error) {
        console.error('Error loading moderation data:', error);
        return { warnings: {}, actions: [] };
    }
}

// Save moderation data
async function saveModerationData(data) {
    try {
        await fs.writeFile(MODERATION_FILE, JSON.stringify(data, null, 2));
        return true;
    } catch (error) {
        console.error('Error saving moderation data:', error);
        return false;
    }
}

// Add a warning
async function addWarning(guildId, userId, moderatorId, reason = 'No reason provided') {
    await ensureDataDir();
    const data = await loadModerationData();
    const warningId = Date.now().toString();
    
    if (!data.warnings[guildId]) {
        data.warnings[guildId] = {};
    }
    if (!data.warnings[guildId][userId]) {
        data.warnings[guildId][userId] = [];
    }
    
    const warning = {
        id: warningId,
        userId,
        moderatorId,
        reason,
        timestamp: Date.now(),
        active: true
    };
    
    data.warnings[guildId][userId].push(warning);
    await saveModerationData(data);
    
    // Log the action with the warning ID
    await logAction(guildId, userId, moderatorId, 'WARN', reason, warningId);
    
    return warning;
}

// Remove a warning
async function removeWarning(guildId, userId, warningId) {
    await ensureDataDir();
    const data = await loadModerationData();
    
    if (!data.warnings[guildId]?.[userId]) {
        return null;
    }
    
    const warningIndex = data.warnings[guildId][userId].findIndex(w => w.id === warningId);
    if (warningIndex === -1) return null;
    
    const warning = data.warnings[guildId][userId][warningIndex];
    data.warnings[guildId][userId].splice(warningIndex, 1);
    
    await saveModerationData(data);
    
    // Log the action
    await logAction(guildId, userId, 'SYSTEM', 'UNWARN', `Warning ${warningId} removed`);
    
    return warning;
}

// Get all warnings for a user
async function getUserWarnings(guildId, userId) {
    await ensureDataDir();
    const data = await loadModerationData();
    return data.warnings[guildId]?.[userId]?.filter(w => w.active) || [];
}

// Log a moderation action
async function logAction(guildId, userId, moderatorId, action, reason = 'No reason provided', extraData = null) {
    await ensureDataDir();
    const data = await loadModerationData();
    
    const logEntry = {
        id: Date.now().toString(),
        guildId,
        userId,
        moderatorId,
        action,
        reason,
        timestamp: Date.now(),
        ...(extraData && { extraData })
    };
    
    data.actions.push(logEntry);
    await saveModerationData(data);
    return logEntry;
}

// Log a mute action
async function logMute(guildId, userId, moderatorId, duration, reason = 'No reason provided') {
    return logAction(guildId, userId, moderatorId, 'MUTE', reason, { 
        duration,
        durationMs: duration * 60 * 60 * 1000 // Convert hours to milliseconds
    });
}

// Log an unmute action
async function logUnmute(guildId, userId, moderatorId, reason = 'No reason provided') {
    return logAction(guildId, userId, moderatorId, 'UNMUTE', reason);
}

// Get moderation logs for a user
async function getUserModLogs(guildId, userId) {
    await ensureDataDir();
    const data = await loadModerationData();
    return data.actions
        .filter(log => log.guildId === guildId && log.userId === userId)
        .sort((a, b) => b.timestamp - a.timestamp);
}

// Format timestamp to readable date
function formatTimestamp(timestamp) {
    return new Date(timestamp).toLocaleString();
}

// Format duration (e.g., '1d', '2h', '30m') to milliseconds
function parseDuration(duration) {
    const match = duration.match(/^(\d+)([dhm])$/);
    if (!match) return null;
    
    const value = parseInt(match[1]);
    const unit = match[2];
    
    switch (unit) {
        case 'd': return value * 24 * 60 * 60 * 1000; // days to ms
        case 'h': return value * 60 * 60 * 1000;      // hours to ms
        case 'm': return value * 60 * 1000;           // minutes to ms
        default: return null;
    }
}

module.exports = {
    ensureDataDir,
    addWarning,
    removeWarning,
    getUserWarnings,
    logAction,
    logMute,
    logUnmute,
    getUserModLogs,
    formatTimestamp,
    parseDuration
};

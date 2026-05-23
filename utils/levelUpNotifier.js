const { EmbedBuilder } = require('discord.js');
const fs = require('fs').promises;
const path = require('path');

// Path to the level up messages config
const CONFIG_PATH = path.join(__dirname, '..', 'config', 'levelUpMessages.json');

// Default messages in case the config file is missing
const DEFAULT_MESSAGES = [
    "🎉 Congratulations {user}! You've leveled up to level {level}!",
    "🌟 Well done {user}! You're now level {level}!",
    "🚀 {user} is zooming through the levels! Now at level {level}!"
];

// Cache for messages and cooldown
let messages = [...DEFAULT_MESSAGES];
let channelId = null;

// Track the last level up time per user to prevent duplicate messages
const lastLevelUp = new Map();
const LEVEL_UP_COOLDOWN = 5000; // 5 seconds cooldown between level up messages

/**
 * Loads level up messages from the config file
 */
async function loadMessages() {
    try {
        const data = await fs.readFile(CONFIG_PATH, 'utf8');
        const config = JSON.parse(data);
        
        if (config.messages && Array.isArray(config.messages) && config.messages.length > 0) {
            messages = config.messages;
        }
        
        if (config.channelId) {
            channelId = config.channelId;
        }
        
        console.log(`[LevelUp] Loaded ${messages.length} level up messages`);
    } catch (error) {
        console.warn('[LevelUp] Could not load level up messages, using defaults');
    }
}

/**
 * Sends a level up notification to the configured channel
 * @param {Object} user - The user who leveled up
 * @param {Object} client - The Discord client
 * @returns {Promise<void>}
 */
async function sendLevelUpNotification(user, client) {
    // Check cooldown to prevent duplicate messages
    const now = Date.now();
    const lastLevelUpTime = lastLevelUp.get(user.userId) || 0;
    
    if (now - lastLevelUpTime < LEVEL_UP_COOLDOWN) {
        console.log(`[LevelUp] Skipping duplicate level up for user ${user.userId}`);
        return;
    }
    
    // Update last level up time
    lastLevelUp.set(user.userId, now);
    
    if (!channelId) {
        console.warn('[LevelUp] No channel ID configured for level up messages');
        return;
    }
    
    try {
        const channel = await client.channels.fetch(channelId);
        if (!channel) {
            console.warn(`[LevelUp] Could not find channel with ID ${channelId}`);
            return;
        }
        
        // Get a random message and format it
        const randomMessage = messages[Math.floor(Math.random() * messages.length)]
            .replace('{user}', `<@${user.userId}>`)
            .replace('{level}', user.level);
        
        // Send a simple message with the level up notification and hint
        await channel.send(`> ${randomMessage}\n> *Use \`/rank\` to check your progress • Use \`/leaderboard\` to see the rankings • Use \`/getprize\` to get an xp boost!*`);
        console.log(`[LevelUp] Sent level up notification for user ${user.userId}`);
    } catch (error) {
        console.error('[LevelUp] Error sending level up notification:', error);
    }
}

// Load messages when this module is imported
loadMessages().catch(console.error);

module.exports = {
    sendLevelUpNotification,
    loadMessages // Export for manual reloading if needed
};

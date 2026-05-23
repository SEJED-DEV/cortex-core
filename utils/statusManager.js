const { ActivityType } = require('discord.js');

// List of status presets to rotate through
const statusPresets = [
    // Original entries (1-6) – polished
    { activity: { type: ActivityType.Playing, name: 'Managing XP System', getDynamicName: () => 'Managing XP System' }, status: 'online' },
    { activity: { type: ActivityType.Watching, name: 'over the community', getDynamicName: (guild) => `Monitoring ${guild ? guild.memberCount.toLocaleString() : 'the server'} members` }, status: 'online' },
    { activity: { type: ActivityType.Listening, name: 'to /help requests', getDynamicName: () => 'Listening to help requests' }, status: 'idle' },
    { activity: { type: ActivityType.Competing, name: 'for active engagement', getDynamicName: () => 'Competing for active engagement' }, status: 'online' },
    { activity: { type: ActivityType.Watching, name: 'for new members', getDynamicName: (guild) => `Observing new members (${guild ? guild.memberCount.toLocaleString() : '0'} total)` }, status: 'dnd' },
    { activity: { type: ActivityType.Playing, name: 'with moderation tools', getDynamicName: (guild) => `Managing with ${guild ? (guild.memberCount / 10).toFixed(0) : '0'} moderators` }, status: 'online' },

    // Additional entries (7+)
    { activity: { type: ActivityType.Playing, name: 'Exploring leveling mechanics', getDynamicName: () => 'Exploring leveling mechanics' }, status: 'online' },
    { activity: { type: ActivityType.Watching, name: 'server growth', getDynamicName: (guild) => `Watching ${guild ? guild.memberCount.toLocaleString() : 'the server'} grow` }, status: 'online' },
    { activity: { type: ActivityType.Listening, name: 'to user suggestions', getDynamicName: () => 'Listening to community feedback' }, status: 'idle' },
    { activity: { type: ActivityType.Competing, name: 'to achieve top ranks', getDynamicName: () => 'Competing to achieve top ranks' }, status: 'online' },
    { activity: { type: ActivityType.Playing, name: 'Hosting server events', getDynamicName: () => 'Hosting server events' }, status: 'online' },
    { activity: { type: ActivityType.Watching, name: 'for new opportunities', getDynamicName: () => 'Monitoring new opportunities' }, status: 'online' },
    { activity: { type: ActivityType.Listening, name: 'to server stories', getDynamicName: () => 'Listening to server stories' }, status: 'idle' },
    { activity: { type: ActivityType.Competing, name: 'in daily challenges', getDynamicName: () => 'Participating in daily challenges' }, status: 'online' },
    { activity: { type: ActivityType.Playing, name: 'with custom commands', getDynamicName: () => 'Configuring custom commands' }, status: 'online' },
    { activity: { type: ActivityType.Watching, name: 'server activity', getDynamicName: (guild) => `Observing activity of ${guild ? guild.memberCount.toLocaleString() : '0'} members` }, status: 'online' },
    { activity: { type: ActivityType.Listening, name: 'to member feedback', getDynamicName: () => 'Listening to member feedback' }, status: 'idle' },
    { activity: { type: ActivityType.Playing, name: 'with bots and features', getDynamicName: () => 'Managing bots and features' }, status: 'online' },
    { activity: { type: ActivityType.Watching, name: 'for new members', getDynamicName: (guild) => `Welcoming newcomers (${guild ? guild.memberCount.toLocaleString() : '0'})` }, status: 'dnd' },
    { activity: { type: ActivityType.Listening, name: 'to community discussions', getDynamicName: () => 'Listening to community discussions' }, status: 'idle' },
    { activity: { type: ActivityType.Competing, name: 'in server tournaments', getDynamicName: () => 'Competing in server tournaments' }, status: 'online' },
    { activity: { type: ActivityType.Playing, name: 'with member statistics', getDynamicName: (guild) => `Analyzing ${guild ? guild.memberCount.toLocaleString() : '0'} member statistics` }, status: 'online' },
    { activity: { type: ActivityType.Watching, name: 'chat trends', getDynamicName: () => 'Monitoring chat trends' }, status: 'online' },
    { activity: { type: ActivityType.Listening, name: 'to community music', getDynamicName: () => 'Listening to server music' }, status: 'idle' },
    { activity: { type: ActivityType.Competing, name: 'for server points', getDynamicName: () => 'Competing for server points' }, status: 'online' },
    { activity: { type: ActivityType.Playing, name: 'with leveling XP', getDynamicName: () => 'Tracking leveling XP' }, status: 'online' },
    { activity: { type: ActivityType.Watching, name: 'members joining', getDynamicName: (guild) => `Observing ${guild ? guild.memberCount.toLocaleString() : '0'} new members` }, status: 'online' },
    { activity: { type: ActivityType.Listening, name: 'to announcements', getDynamicName: () => 'Listening to announcements' }, status: 'idle' },
    { activity: { type: ActivityType.Competing, name: 'for leaderboard ranking', getDynamicName: () => 'Competing for leaderboard rank' }, status: 'online' },
    { activity: { type: ActivityType.Playing, name: 'with server features', getDynamicName: () => 'Exploring server features' }, status: 'online' },
    { activity: { type: ActivityType.Watching, name: 'chat activity', getDynamicName: () => 'Monitoring chat activity' }, status: 'online' },
    { activity: { type: ActivityType.Listening, name: 'to member interactions', getDynamicName: () => 'Listening to member interactions' }, status: 'idle' },
    { activity: { type: ActivityType.Competing, name: 'in weekly events', getDynamicName: () => 'Competing in weekly events' }, status: 'online' },
    { activity: { type: ActivityType.Playing, name: 'with role rewards', getDynamicName: () => 'Managing role rewards' }, status: 'online' },
    { activity: { type: ActivityType.Watching, name: 'server milestones', getDynamicName: () => 'Monitoring server milestones' }, status: 'online' },
    { activity: { type: ActivityType.Listening, name: 'to chat stories', getDynamicName: () => 'Listening to chat stories' }, status: 'idle' },
    { activity: { type: ActivityType.Competing, name: 'to be top chatter', getDynamicName: () => 'Competing to be top chatter' }, status: 'online' },
    { activity: { type: ActivityType.Playing, name: 'with emojis', getDynamicName: () => 'Enhancing chats with emojis' }, status: 'online' },
    { activity: { type: ActivityType.Watching, name: 'server events', getDynamicName: () => 'Observing server events' }, status: 'online' },
    { activity: { type: ActivityType.Listening, name: 'to fun commands', getDynamicName: () => 'Listening to fun commands' }, status: 'idle' },
    { activity: { type: ActivityType.Competing, name: 'for achievements', getDynamicName: () => 'Competing for achievements' }, status: 'online' },
    { activity: { type: ActivityType.Playing, name: 'with bot commands', getDynamicName: () => 'Executing bot commands' }, status: 'online' },
    { activity: { type: ActivityType.Watching, name: 'members leveling up', getDynamicName: (guild) => `${guild ? guild.memberCount.toLocaleString() : '0'} members leveling up` }, status: 'online' },
    { activity: { type: ActivityType.Listening, name: 'to role reactions', getDynamicName: () => 'Listening to role reactions' }, status: 'idle' },
    { activity: { type: ActivityType.Competing, name: 'for event rewards', getDynamicName: () => 'Competing for event rewards' }, status: 'online' },
    { activity: { type: ActivityType.Playing, name: 'with server stats', getDynamicName: () => 'Reviewing server stats' }, status: 'online' },
    { activity: { type: ActivityType.Watching, name: 'chat levels', getDynamicName: () => 'Observing chat levels' }, status: 'online' },
    { activity: { type: ActivityType.Listening, name: 'to community feedback', getDynamicName: () => 'Listening to community feedback' }, status: 'idle' },
    { activity: { type: ActivityType.Competing, name: 'in XP races', getDynamicName: () => 'Competing in XP races' }, status: 'online' },
];



// Current status index
let currentStatus = 0;

// Custom status configuration
const statusConfig = {
    // Status emojis (optional)
    emojis: {
        online: '🟢',
        idle: '🌙',
        dnd: '⛔',
        invisible: '⚫'
    },
    // Status messages that can be used in activities
    statusMessages: [
        'with the API',
        'with slash commands',
        'with user levels',
        'with moderation',
        'with server stats'
    ]
};

/**
 * Updates the bot's status to the next one in the list
 * @param {Client} client - The Discord client
 */
async function updateStatus(client) {
    try {
        const preset = statusPresets[currentStatus];
        
        // Get the first available guild (you might want to adjust this if your bot is in multiple guilds)
        const guild = client.guilds.cache.first();
        
        // If we have a guild, fetch members to ensure accurate count
        if (guild) {
            await guild.members.fetch();
        }

        // Create activity object with dynamic name if available
        const activity = { ...preset.activity };
        if (typeof activity.getDynamicName === 'function') {
            activity.name = activity.getDynamicName(guild);
        }

        // Set the activity (playing, watching, etc.)
        client.user.setActivity(activity);

        // Set the status (online, idle, dnd, invisible)
        client.user.setStatus(preset.status);

        console.log(`[Status] Updated to: ${preset.status} | ${ActivityType[activity.type]} ${activity.name}`);
    } catch (error) {
        console.error('Error updating status:', error);
    } finally {
        // Move to next status, or loop back to the first one
        currentStatus = (currentStatus + 1) % statusPresets.length;
    }
}

/**
 * Starts the status rotation
 * @param {Client} client - The Discord client
 * @param {number} [interval=5] - Rotation interval in minutes
 */
function startStatusRotation(client, interval = 5) {
    // Set initial status
    updateStatus(client);
    
    // Rotate statuses every X minutes (default 5)
    const intervalMs = interval * 60 * 1000;
    const statusInterval = setInterval(() => updateStatus(client), intervalMs);
    
    // Store the interval so it can be cleared later if needed
    client.statusInterval = statusInterval;
    
    console.log(`[Status] Started rotating ${statusPresets.length} statuses every ${interval} minutes`);
}

/**
 * Stops the status rotation
 * @param {Client} client - The Discord client
 */
function stopStatusRotation(client) {
    if (client.statusInterval) {
        clearInterval(client.statusInterval);
        console.log('[Status] Stopped status rotation');
    }
}

/**
 * Sets a custom status
 * @param {Client} client - The Discord client
 * @param {string} text - The status text
 * @param {string} [status='online'] - The status type (online, idle, dnd, invisible)
 */
function setCustomStatus(client, text, status = 'online') {
    client.user.setActivity({
        name: text,
        type: ActivityType.Custom
    });
    
    client.user.setStatus(status);
    console.log(`[Status] Set custom status: ${status} | ${text}`);
}

module.exports = {
    startStatusRotation,
    stopStatusRotation,
    setCustomStatus,
    statusPresets, // Export for testing or other modules if needed
    statusConfig   // Export the config for reference
};

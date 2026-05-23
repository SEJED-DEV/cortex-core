const { EmbedBuilder } = require('discord.js');
const { getOrCreateUser, getUserXPLogs } = require('../utils/dataManager');

module.exports = {
    name: 'xplogdev',
    description: 'View XP modification history for a user, excluding system logs (Moderator only)',
    usage: 'v.xplogdev @user',
    
    async execute(message, args) {
        // Check permissions
        const MODERATOR_ROLE_ID = '1427606445351768157';
        const ALLOWED_USER_ID = '985444871722631199';
        
        const hasPermission = message.member.roles.cache.has(MODERATOR_ROLE_ID) || 
                            message.author.id === ALLOWED_USER_ID;
        
        if (!hasPermission) {
            return message.reply("❌ You don't have permission to use this command!");
        }
        
        // Parse arguments
        const user = message.mentions.users.first() || message.author;
        
        // Get user data
        const userData = await getOrCreateUser(user.id);
        
        // Get XP logs and filter out system logs
        const allLogs = await getUserXPLogs(user.id, 50); // Get more logs to ensure we have enough after filtering
        const filteredLogs = allLogs.filter(log => log.moderatorId !== 'system');
        
        if (filteredLogs.length === 0) {
            return message.reply("No non-system XP modifications found for this user.");
        }
        
        // Limit to last 10 non-system logs
        const logs = filteredLogs.slice(0, 10);
        
        // Format logs
        const logEntries = await Promise.all(logs.map(async (log, index) => {
            const moderator = await message.client.users.fetch(log.moderatorId).catch(() => null);
            const actionEmoji = getActionEmoji(log.action);
            const actionText = log.action.charAt(0).toUpperCase() + log.action.slice(1);
            const moderatorName = moderator ? moderator.tag : `ID: ${log.moderatorId}`;
            const timestamp = new Date(log.timestamp).toLocaleString();
            
            return `**${index + 1}.** ${actionEmoji} **${actionText} ${log.amount} XP**\n` +
                   `• By: ${moderatorName}\n` +
                   `• Reason: ${log.reason || 'No reason provided'}\n` +
                   `• ${timestamp}`;
        }));
        
        // Create embed
        const embed = new EmbedBuilder()
            .setColor('#3498db')
            .setAuthor({
                name: `XP Logs (Non-System) for ${user.tag}`,
                iconURL: user.displayAvatarURL()
            })
            .setDescription(logEntries.join('\n\n'))
            .setFooter({ text: `Showing ${logs.length} most recent non-system entries` })
            .setTimestamp();
            
        message.channel.send({ embeds: [embed] });
    },
};

function getActionEmoji(action) {
    switch (action) {
        case 'add': return '➕';
        case 'remove': return '➖';
        case 'set': return '⚡';
        default: return '•';
    }
}

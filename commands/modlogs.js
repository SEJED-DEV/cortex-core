const { EmbedBuilder, PermissionFlagsBits } = require('discord.js');
const { getUserModLogs, formatTimestamp } = require('../utils/moderation');

// Helper function to get member from mention or ID
async function getMember(guild, userInput) {
    if (!userInput) return guild.members.fetch(guild.client.user.id).catch(() => null);
    
    // Check if it's a mention
    const mentionMatch = userInput.match(/^<@!?(\d+)>$/);
    if (mentionMatch) {
        return guild.members.fetch(mentionMatch[1]).catch(() => null);
    }
    
    // Check if it's a user ID
    if (/^\d+$/.test(userInput)) {
        return guild.members.fetch(userInput).catch(() => null);
    }
    
    return null;
}

module.exports = {
    name: 'modlogs',
    description: 'View moderation history for a user',
    usage: 'v.modlogs [@user|userID]',
    permissions: [PermissionFlagsBits.KickMembers],
    async execute(message, client) {
        const args = message.content.split(/\s+/).slice(1);
        const userInput = args[0];
        
        // Get member from mention, ID, or default to command user
        const target = userInput 
            ? await getMember(message.guild, userInput)
            : message.member;
        
        // Check if user exists
        if (!target) {
            return message.reply('User not found. Please provide a valid user mention or ID.');
        }
        
        // Check if user has permission to view others' logs
        const canViewOthers = message.member.roles.cache.has('1415456065440710727');
        if (target.id !== message.author.id && !canViewOthers) {
            return message.reply("You can only view your own moderation logs.");
        }

        try {
            // Get moderation logs for the user
            const logs = await getUserModLogs(message.guild.id, target.id);
            
            if (logs.length === 0) {
                return message.reply(`No moderation logs found for ${target === message.member ? 'you' : target.user.tag}.`);
            }

            // Create paginated embeds if there are many logs
            const embeds = [];
            const user = target.user || await client.users.fetch(target.id).catch(() => ({
                tag: 'Unknown User',
                displayAvatarURL: () => 'https://cdn.discordapp.com/embed/avatars/0.png'
            }));
            
            let currentEmbed = new EmbedBuilder()
                .setColor('#7289DA')
                .setTitle(`📜 Moderation Logs for ${user.tag}`)
                .setThumbnail(user.displayAvatarURL({ dynamic: true }))
                .setFooter({ text: `User ID: ${target.id} • Total actions: ${logs.length}` })
                .setTimestamp();

            let fieldCount = 0;
            
            for (const log of logs) {
                const actionText = getActionText(log.action);
                let moderatorName = 'System';
                if (log.moderatorId !== 'SYSTEM') {
                    const moderator = await message.guild.members.fetch(log.moderatorId).catch(() => null);
                    moderatorName = moderator 
                        ? `${moderator.user.tag} (${moderator.id})` 
                        : `[Left Server] (${log.moderatorId})`;
                }
                
                // Format additional info for specific actions
                let additionalInfo = '';
                
                // Add duration info for mutes
                if (log.action === 'MUTE' && log.extraData?.duration) {
                    const hours = log.extraData.duration;
                    let durationText = `${hours} hour${hours !== 1 ? 's' : ''}`;
                    if (hours >= 24) {
                        const days = Math.floor(hours / 24);
                        const remainingHours = hours % 24;
                        durationText = `${days} day${days !== 1 ? 's' : ''}`;
                        if (remainingHours > 0) {
                            durationText += ` and ${remainingHours} hour${remainingHours !== 1 ? 's' : ''}`;
                        }
                    }
                    additionalInfo = `\n**Duration:** ${durationText}`;
                }
                
                const value = `**Action:** ${actionText}${additionalInfo}\n` +
                             `**Moderator:** ${moderatorName}\n` +
                             `**Reason:** ${log.reason || 'No reason provided'}\n` +
                             `**Date:** ${formatTimestamp(log.timestamp)}`;
                
                // Discord allows up to 25 fields per embed
                if (fieldCount >= 5) {
                    embeds.push(currentEmbed);
                    currentEmbed = new EmbedBuilder()
                        .setColor('#7289DA')
                        .setTitle(`📜 Moderation Logs for ${target.user.tag} (continued)`)
                        .setThumbnail(target.user.displayAvatarURL({ dynamic: true }))
                        .setFooter({ text: `User ID: ${target.id} • Page ${embeds.length + 1}` })
                        .setTimestamp();
                    fieldCount = 0;
                }
                
                currentEmbed.addFields({
                    name: `Case #${log.id} | ${new Date(log.timestamp).toLocaleDateString()}`,
                    value: value,
                    inline: false
                });
                
                fieldCount++;
            }
            
            // Add the last embed if it has fields
            if (fieldCount > 0) {
                embeds.push(currentEmbed);
            }

            // Send the first embed
            const sentMessage = await message.channel.send({ embeds: [embeds[0]] });
            
            // If there's only one page, no need for pagination
            if (embeds.length <= 1) return;
            
            // Add reactions for pagination
            await sentMessage.react('⬅️');
            await sentMessage.react('➡️');
            
            // Pagination logic
            let currentPage = 0;
            const filter = (reaction, user) => {
                return ['⬅️', '➡️'].includes(reaction.emoji.name) && 
                       user.id === message.author.id;
            };
            
            const collector = sentMessage.createReactionCollector({ 
                filter, 
                time: 60000, // 1 minute
                dispose: true 
            });
            
            collector.on('collect', (reaction, user) => {
                reaction.users.remove(user);
                
                if (reaction.emoji.name === '➡️' && currentPage < embeds.length - 1) {
                    currentPage++;
                    sentMessage.edit({ embeds: [embeds[currentPage]] });
                } else if (reaction.emoji.name === '⬅️' && currentPage > 0) {
                    currentPage--;
                    sentMessage.edit({ embeds: [embeds[currentPage]] });
                }
            });
            
            collector.on('end', () => {
                sentMessage.reactions.removeAll().catch(console.error);
            });
            
        } catch (error) {
            console.error('Error fetching mod logs:', error);
            message.reply('There was an error fetching the moderation logs.');
        }
    },
};

// Helper function to format action text
function getActionText(action) {
    const actions = {
        'WARN': '⚠️ Warning',
        'UNWARN': '✅ Warning Removed',
        'KICK': '👢 Kick',
        'BAN': '🔨 Ban',
        'UNBAN': '🔓 Unban',
        'MUTE': '🔇 Mute',
        'UNMUTE': '🔊 Unmute'
    };
    
    return actions[action] || action;
}

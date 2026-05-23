const { PermissionsBitField, EmbedBuilder } = require('discord.js');
const { logMute } = require('../utils/moderation');

module.exports = {
    name: 'mute',
    description: 'Mute a user in the server for a specified duration',
    usage: 'v.mute <@user|userID> <durationInHours> [reason]',
    example: 'v.mute @user 2 Spamming in general chat',
    permissions: [PermissionsBitField.Flags.ModerateMembers],
    
    async execute(message, args) {
        // Check if user has permission to mute
        if (!message.member.permissions.has(PermissionsBitField.Flags.ModerateMembers)) {
            return message.reply("❌ You don't have permission to mute members!");
        }

        // Check if user and duration are provided
        if (args.length < 2) {
            return message.reply('❌ Please provide a user and duration. Example: `v.mute @user 2 Spamming`');
        }

        // Get the target user
        const target = message.mentions.members.first() || 
                      await message.guild.members.fetch(args[0]).catch(() => null);
        
        if (!target) {
            return message.reply('❌ Please mention a valid user or provide a valid user ID.');
        }

        // Check if the target can be muted
        if (!target.moderatable) {
            return message.reply("❌ I can't mute that user. They might have a higher role than me.");
        }

        // Parse duration in hours
        const durationHours = parseFloat(args[1]);
        if (isNaN(durationHours) || durationHours <= 0) {
            return message.reply('❌ Please provide a valid duration in hours (e.g., 1, 2.5, 24)');
        }

        // Convert hours to milliseconds
        const durationMs = durationHours * 60 * 60 * 1000;
        
        // Maximum mute duration is 28 days (Discord API limit)
        const maxDurationMs = 28 * 24 * 60 * 60 * 1000;
        if (durationMs > maxDurationMs) {
            return message.reply(`❌ Maximum mute duration is 28 days (672 hours).`);
        }

        // Get the reason (if provided)
        const reason = args.slice(2).join(' ') || 'No reason provided';

        // Format duration for display
        const formatDuration = (ms) => {
            const days = Math.floor(ms / (24 * 60 * 60 * 1000));
            const hours = Math.floor((ms % (24 * 60 * 60 * 1000)) / (60 * 60 * 1000));
            const minutes = Math.floor((ms % (60 * 60 * 1000)) / (60 * 1000));
            
            const parts = [];
            if (days > 0) parts.push(`${days}d`);
            if (hours > 0) parts.push(`${hours}h`);
            if (minutes > 0 && days === 0) parts.push(`${minutes}m`);
            
            return parts.join(' ') || 'Less than a minute';
        };

        try {
            // Timeout the user and log the action
            await target.timeout(durationMs, reason);
            await logMute(message.guild.id, target.id, message.author.id, durationHours, reason);
            
            const formattedDuration = formatDuration(durationMs);
            
            // Create and send embed
            const embed = new EmbedBuilder()
                .setColor('#ff0000')
                .setTitle('🔇 User Muted')
                .addFields(
                    { name: 'User', value: `${target.user.tag} (${target.id})`, inline: true },
                    { name: 'Moderator', value: `${message.author.tag}`, inline: true },
                    { name: 'Duration', value: formattedDuration, inline: true },
                    { name: 'Reason', value: reason, inline: false }
                )
                .setTimestamp();

            const reply = await message.channel.send({ embeds: [embed] });
            
            // Send DM to the muted user
            try {
                await target.send({
                    embeds: [
                        new EmbedBuilder()
                            .setColor('#ff0000')
                            .setTitle(`🔇 You've been muted in ${message.guild.name}`)
                            .addFields(
                                { name: 'Duration', value: formattedDuration, inline: true },
                                { name: 'Reason', value: reason, inline: true }
                            )
                            .setTimestamp()
                    ]
                });
            } catch (error) {
                console.error(`Could not send DM to ${target.user.tag}:`, error);
            }
            
            return reply;
            
        } catch (error) {
            console.error('Error muting user:', error);
            return message.reply('❌ There was an error muting that user.');
        }
    }
};

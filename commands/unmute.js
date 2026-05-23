const { PermissionsBitField, EmbedBuilder } = require('discord.js');
const { logUnmute } = require('../utils/moderation');

module.exports = {
    name: 'unmute',
    description: 'Unmute a user in the server',
    usage: 'v.unmute <@user|userID> [reason]',
    permissions: [PermissionsBitField.Flags.ModerateMembers],
    
    async execute(message, args) {
        // Check if user has permission to unmute
        if (!message.member.permissions.has(PermissionsBitField.Flags.ModerateMembers)) {
            return message.reply("❌ You don't have permission to unmute members!");
        }

        // Get the target user
        const target = message.mentions.members.first() || 
                      await message.guild.members.fetch(args[0]).catch(() => null);
        
        if (!target) {
            return message.reply('❌ Please mention a valid user or provide a valid user ID.');
        }

        // Check if the target is actually muted
        if (!target.isCommunicationDisabled()) {
            return message.reply("❌ This user is not currently muted!");
        }

        // Get the reason (if provided)
        const reason = args.slice(1).join(' ') || 'No reason provided';

        try {
            // Remove the timeout (unmute) and log the action
            await target.timeout(null, reason);
            await logUnmute(message.guild.id, target.id, message.author.id, reason);
            
            // Create and send embed
            const embed = new EmbedBuilder()
                .setColor('#00ff00')
                .setTitle('🔊 User Unmuted')
                .addFields(
                    { name: 'User', value: `${target.user.tag} (${target.id})`, inline: true },
                    { name: 'Moderator', value: `${message.author.tag}`, inline: true },
                    { name: 'Reason', value: reason, inline: false }
                )
                .setTimestamp();

            message.channel.send({ embeds: [embed] });
            
            // Send DM to the unmuted user
            try {
                await target.send(`You've been unmuted in ${message.guild.name}.`);
            } catch (error) {
                console.error(`Could not send DM to ${target.user.tag}:`, error);
            }
            
        } catch (error) {
            console.error('Error unmuting user:', error);
            message.reply('❌ There was an error unmuting that user.');
        }
    }
};

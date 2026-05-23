const { EmbedBuilder, PermissionFlagsBits } = require('discord.js');
const { removeWarning, formatTimestamp, getUserWarnings } = require('../utils/moderation');

// Helper function to get member from mention or ID
async function getMember(guild, userInput) {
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
    name: 'removewarn',
    description: 'Remove a warning from a user',
    usage: 'v.removewarn <@user|userID> <warning_id>',
    permissions: [PermissionFlagsBits.KickMembers],
    async execute(message, client) {
        const args = message.content.split(/\s+/).slice(1);
        const userInput = args[0];
        const warningId = args[1];

        // Check if user has permission
        if (!message.member.permissions.has(PermissionFlagsBits.KickMembers)) {
            return message.reply("You don't have permission to use this command!");
        }

        // Check if user and warning ID were provided
        if (!userInput || !warningId) {
            return message.reply('Please provide both a user mention/ID and a warning ID. Use `v.modlogs @user` to find warning IDs.');
        }

        try {
            // Get member from mention or ID
            const target = await getMember(message.guild, userInput);
            if (!target) {
                return message.reply('User not found. Please provide a valid user mention or ID.');
            }

            // Get user's warnings to verify the warning exists
            const userWarnings = await getUserWarnings(message.guild.id, target.id);
            const warningExists = userWarnings.some(w => w.id === warningId);
            
            if (!warningExists) {
                return message.reply(`No active warning found with ID \`${warningId}\` for this user.`);
            }
            
            // Remove the warning
            const warning = await removeWarning(message.guild.id, target.id, warningId);
            
            if (!warning) {
                return message.reply('Failed to remove the warning. Please try again.');
            }

            // Send DM to the user if they're still in the server
            if (target) {
                try {
                    const dmEmbed = new EmbedBuilder()
                        .setColor('#00ff00')
                        .setTitle('✅ Warning Removed')
                        .setDescription(`A warning has been removed from your account in **${message.guild.name}**`)
                        .addFields(
                            { name: 'Warning ID', value: `\`${warning.id}\``, inline: true },
                            { name: 'Original Reason', value: warning.reason },
                            { name: 'Date', value: formatTimestamp(warning.timestamp) },
                            { name: 'Removed By', value: 'A moderator' }
                        )
                        .setTimestamp();

                    await target.send({ embeds: [dmEmbed] });
                } catch (dmError) {
                    console.error('Could not send DM to user:', dmError);
                }
            }

            // Send confirmation message
            const successEmbed = new EmbedBuilder()
                .setColor('#00ff00')
                .setTitle('✅ Warning Removed')
                .setDescription(`Warning \`${warningId}\` has been removed from ${target.user.tag}.`)
                .addFields(
                    { name: 'Original Reason', value: warning.reason },
                    { name: 'Moderator', value: message.author.toString(), inline: true },
                    { name: 'User', value: target.toString(), inline: true },
                    { name: 'Date', value: formatTimestamp(warning.timestamp) }
                )
                .setTimestamp();

            await message.channel.send({ embeds: [successEmbed] });

        } catch (error) {
            console.error('Error removing warning:', error);
            message.reply('There was an error trying to remove this warning.');
        }
    },
};

const { EmbedBuilder, PermissionFlagsBits } = require('discord.js');
const { addWarning, formatTimestamp, getUserWarnings } = require('../utils/moderation');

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
    name: 'warn',
    description: 'Warn a user',
    usage: 'v.warn <@user|userID> [reason]',
    permissions: ['1415456065440710727'],
    async execute(message, client) {
        const args = message.content.split(/\s+/).slice(1);
        
        // Check if user ID or mention is provided
        if (!args[0]) {
            return message.reply('Please provide a user mention or ID.');
        }
        
        // Get member from mention or ID
        const target = await getMember(message.guild, args[0]);
        const reason = args.slice(1).join(' ') || 'No reason provided';

        // Check if user has the moderator role (handled in index.js)
        // No additional permission check needed here

        // Check if a user was mentioned
        if (!target) {
            return message.reply('User not found. Please provide a valid user mention or ID.');
        }

        try {
            // Add warning to the database
            const warning = await addWarning(message.guild.id, target.id, message.author.id, reason);

            // Send DM to the user being warned if they're still in the server
            if (target) {
                try {
                    const warnings = await getUserWarnings(message.guild.id, target.id);
                    const dmEmbed = new EmbedBuilder()
                        .setColor('#ffcc00')
                        .setTitle('⚠️ You have been warned')
                        .setDescription(`You have received a warning in **${message.guild.name}**`)
                        .addFields(
                            { name: 'Warning ID', value: `\`${warning.id}\``, inline: true },
                            { name: 'Reason', value: reason },
                            { name: 'Moderator', value: 'A moderator' },
                            { name: 'Date', value: formatTimestamp(warning.timestamp) },
                            { name: 'Total Warnings', value: `You now have ${warnings.length} active warnings.` }
                        )
                        .setTimestamp();

                    await target.send({ embeds: [dmEmbed] });
                } catch (dmError) {
                    console.error('Could not send DM to user:', dmError);
                }
            }

            // Send confirmation message
            const warnEmbed = new EmbedBuilder()
                .setColor('#ffcc00')
                .setTitle('⚠️ User Warned')
                .setDescription(`${target.user.tag} has been warned.`)
                .addFields(
                    { name: 'Warning ID', value: `\`${warning.id}\``, inline: true },
                    { name: 'Reason', value: reason },
                    { name: 'Moderator', value: message.author.toString(), inline: true },
                    { name: 'User ID', value: target.id, inline: true },
                    { name: 'Total Warnings', value: `${(await getUserWarnings(message.guild.id, target.id)).length}`, inline: true }
                )
                .setTimestamp();

            await message.channel.send({ embeds: [warnEmbed] });

        } catch (error) {
            console.error('Error warning user:', error);
            message.reply('There was an error trying to warn this user.');
        }
    },
};

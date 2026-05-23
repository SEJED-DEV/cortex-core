const { EmbedBuilder, PermissionFlagsBits } = require('discord.js');
const { logAction, formatTimestamp } = require('../utils/moderation');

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
    name: 'kick',
    description: 'Kick a user from the server',
    usage: 'v.kick <@user|userID> [reason]',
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



        // Check if a user was mentioned
        if (!target) {
            return message.reply('User not found. Please provide a valid user mention or ID.');
        }

        // Check if the target can be kicked
        if (!target.kickable) {
            return message.reply('I cannot kick this user. They may have a higher role than me.');
        }

        try {
            // Send DM to the user being kicked if they're still in the server
            if (target) {
                try {
                    const dmEmbed = new EmbedBuilder()
                        .setColor('#ff9900')
                        .setTitle('👢 You have been kicked')
                        .setDescription(`You have been kicked from **${message.guild.name}**`)
                        .addFields(
                            { name: 'Reason', value: reason },
                            { name: 'Moderator', value: 'A moderator' },
                            { name: 'Date', value: formatTimestamp(Date.now()) }
                        )
                        .setTimestamp();

                    await target.send({ embeds: [dmEmbed] });
                } catch (dmError) {
                    console.error('Could not send DM to user:', dmError);
                }
            }

            // Kick the user
            await target.kick(`${message.author.tag}: ${reason}`);

            // Log the action
            await logAction(message.guild.id, target.id, message.author.id, 'KICK', reason);

            // Send confirmation message
            const kickEmbed = new EmbedBuilder()
                .setColor('#ff9900')
                .setTitle('👢 User Kicked')
                .setDescription(`${target.user.tag} has been kicked from the server.`)
                .addFields(
                    { name: 'Reason', value: reason },
                    { name: 'Moderator', value: message.author.toString(), inline: true },
                    { name: 'User ID', value: target.id, inline: true }
                )
                .setTimestamp();

            await message.channel.send({ embeds: [kickEmbed] });

        } catch (error) {
            console.error('Error kicking user:', error);
            message.reply('There was an error trying to kick this user.');
        }
    },
};

const { EmbedBuilder, PermissionFlagsBits } = require('discord.js');
const { logAction, formatTimestamp } = require('../utils/moderation');

module.exports = {
    name: 'ban',
    description: 'Ban a user from the server',
    usage: 'v.ban <@user|userID> [reason]',
    permissions: ['1415456065440710727'],
    async execute(message, client) {
        const args = message.content.split(/\s+/).slice(1);
        
        // Check if user ID or mention is provided
        if (!args[0]) {
            return message.reply('Please provide a user mention or ID.');
        }
        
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

        const target = await getMember(message.guild, args[0]);
        const reason = args.slice(1).join(' ') || 'No reason provided';



        // Check if a user was mentioned
        if (!target) {
            return message.reply('User not found. Please provide a valid user mention or ID.');
        }

        // Check if the target can be banned
        if (!target.bannable) {
            return message.reply('I cannot ban this user. They may have a higher role than me.');
        }

        try {
            // Send DM to the user being banned if they're still in the server
            if (target) {
                try {
                    const dmEmbed = new EmbedBuilder()
                        .setColor('#ff0000')
                        .setTitle('🔨 You have been banned')
                        .setDescription(`You have been banned from **${message.guild.name}**`)
                        .addFields(
                            { name: 'Reason', value: reason },
                            { name: 'Moderator', value: 'A moderator' },
                            { name: 'Date', value: formatTimestamp(Date.now()) }
                        )
                        .setTimestamp();

                    await target.send({ embeds: [dmEmbed] });
                } catch (dmError) {
                    console.error(`Could not send DM to user:`, dmError);
                }
            }

            // Ban the user (fetch first if we only have an ID)
            const userToBan = target ? target.user : await client.users.fetch(args[0]).catch(() => null);
            if (!userToBan) {
                return message.reply('Could not find that user.');
            }
            
            await message.guild.members.ban(userToBan, { reason: `${message.author.tag}: ${reason}` });

            // Log the action
            await logAction(message.guild.id, target.id, message.author.id, 'BAN', reason);

            // Send confirmation message
            const banEmbed = new EmbedBuilder()
                .setColor('#ff0000')
                .setTitle('🔨 User Banned')
                .setDescription(`${userToBan.tag} has been banned from the server.`)
                .addFields(
                    { name: 'Reason', value: reason },
                    { name: 'Moderator', value: message.author.toString(), inline: true },
                    { name: 'User ID', value: userToBan.id, inline: true }
                )
                .setTimestamp();

            await message.channel.send({ embeds: [banEmbed] });

        } catch (error) {
            console.error('Error banning user:', error);
            message.reply('There was an error trying to ban this user.');
        }
    },
};

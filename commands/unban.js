const { EmbedBuilder } = require('discord.js');

module.exports = {
    name: 'unban',
    description: 'Unban a user from the server',
    usage: 'v.unban <userID> [reason]',
    permissions: ['1415456065440710727'], // Same moderator role as warn command
    async execute(message, client) {
        const args = message.content.split(/\s+/).slice(1);
        
        // Check if user ID is provided
        if (!args[0]) {
            return message.reply('Please provide a user ID to unban.');
        }

        const userId = args[0];
        const reason = args.slice(1).join(' ') || 'No reason provided';

        try {
            // Check if the user is actually banned
            const banList = await message.guild.bans.fetch();
            const bannedUser = banList.find(ban => ban.user.id === userId);

            if (!bannedUser) {
                return message.reply('This user is not banned or the ID is invalid.');
            }

            // Unban the user
            await message.guild.members.unban(userId, { reason: `Unbanned by ${message.author.tag}: ${reason}` });

            // Send confirmation message
            const unbanEmbed = new EmbedBuilder()
                .setColor('#00ff00')
                .setTitle('✅ User Unbanned')
                .setDescription(`Successfully unbanned <@${userId}>.`)
                .addFields(
                    { name: 'User ID', value: userId, inline: true },
                    { name: 'Moderator', value: message.author.toString(), inline: true },
                    { name: 'Reason', value: reason }
                )
                .setTimestamp();

            await message.channel.send({ embeds: [unbanEmbed] });

        } catch (error) {
            console.error('Error unbanning user:', error);
            message.reply('There was an error trying to unban this user. Make sure the ID is correct and I have the necessary permissions.');
        }
    },
};

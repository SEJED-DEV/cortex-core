const { EmbedBuilder, SlashCommandBuilder } = require('discord.js');
const { getTopUsers } = require('../utils/dataManager');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('leaderboard')
        .setDescription('Shows the server leaderboard')
        .addIntegerOption(option =>
            option.setName('page')
                .setDescription('Page number to view')
                .setRequired(false)
        ),
    name: 'leaderboard',
    aliases: ['lb', 'top'],
    description: 'Shows the server leaderboard',
    usage: 'v.leaderboard [page]',
    
    async execute(interaction) {
        const isSlashCommand = interaction.isCommand?.() || false;
        const page = isSlashCommand 
            ? Math.max(1, interaction.options?.getInteger('page') || 1)
            : Math.max(1, parseInt(interaction.content.split(/\s+/)[1]) || 1);
            
        const limit = 10;
        const offset = (page - 1) * limit;
        
        // Get all users and sort by XP
        const allUsers = await getTopUsers();
        const totalUsers = allUsers.length;
        const totalPages = Math.ceil(totalUsers / limit);
        
        // Get users for current page
        const users = allUsers.slice(offset, offset + limit);
        
        if (users.length === 0) {
            const reply = 'No users found on the leaderboard yet!';
            return isSlashCommand 
                ? interaction.reply({ content: reply, ephemeral: true })
                : interaction.reply(reply);
        }
        
        // Build leaderboard
        const leaderboard = await Promise.all(users.map(async (user, index) => {
            const rank = users.findIndex(u => u.userId === user.userId) + 1 + offset;
            const member = await interaction.guild.members.fetch(user.userId).catch(() => null);
            const username = member ? member.displayName : `User (${user.userId})`;
            
            return `**${rank}.** ${username} - Level ${user.level} (${user.xp} XP)`;
        }));
        
        // Create embed
        const embed = new EmbedBuilder()
            .setColor('#0099ff')
            .setTitle('🏆 Leaderboard')
            .setDescription(leaderboard.join('\n'))
            .setFooter({ 
                text: `Page ${page} of ${totalPages} • ${totalUsers} total users`
            });
            
        if (isSlashCommand) {
            await interaction.reply({ embeds: [embed] });
        } else {
            await interaction.channel.send({ embeds: [embed] });
        }
    },
};

const { EmbedBuilder, SlashCommandBuilder } = require('discord.js');
const { getOrCreateUser } = require('../utils/dataManager');
const { getXPForLevel, getUserRank } = require('../utils/xpUtils');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('rank')
        .setDescription("Shows your or another user's rank and level")
        .addUserOption(option =>
            option.setName('user')
                .setDescription('The user to check the rank of')
                .setRequired(false)
        ),
    name: 'rank',
    aliases: ['level', 'lvl'],
    description: 'Shows your or another user\'s rank and level',
    usage: 'v.rank [@user]',
    
    async execute(interaction) {
        const isSlashCommand = interaction.isCommand?.() || false;
        const targetUser = isSlashCommand 
            ? interaction.options.getUser('user') || interaction.user 
            : interaction.mentions.users.first() || interaction.author;
        
        // Get or create user data
        const userData = await getOrCreateUser(targetUser.id);
        
        // Calculate progress to next level
        const currentLevel = userData.level;
        const currentXP = userData.xp;
        
        // XP needed to reach next level (always 100 XP per level)
        const xpForNextLevel = 100;
        
        // Calculate XP in current level (0-99)
        const xpInCurrentLevel = currentXP % 100;
        
        // Calculate progress percentage (0-100%)
        const progress = (xpInCurrentLevel / xpForNextLevel) * 100;
        
        // XP needed to reach next level
        const xpToNextLevel = xpForNextLevel - xpInCurrentLevel;
        
        console.log(`[rank] User ${targetUser.tag} (${targetUser.id}):`);
        console.log(`[rank] - Level: ${currentLevel}, XP: ${currentXP}`);
        console.log(`[rank] - XP in current level: ${xpInCurrentLevel} / ${xpForNextLevel}`);
        console.log(`[rank] - Progress to next level: ${progress.toFixed(2)}%`);
        
        // Get user rank
        const { rank, totalUsers } = await getUserRank(targetUser.id);
        
        // Create progress bar
        const progressBar = createProgressBar(progress, 15);
        
        // Create embed
        const embed = new EmbedBuilder()
            .setColor('#0099ff')
            .setAuthor({
                name: `${targetUser.username}'s Rank`,
                iconURL: targetUser.displayAvatarURL({ dynamic: true })
            })
            .addFields(
                { 
                    name: '🏆 Level', 
                    value: `**${userData.level}**`, 
                    inline: true 
                },
                { 
                    name: '📊 Rank', 
                    value: `**#${rank}** of ${totalUsers}`, 
                    inline: true 
                },
                { 
                    name: '✨ Total XP', 
                    value: `**${userData.xp.toLocaleString()} XP**`, 
                    inline: true 
                },
                { 
                    name: `📈 Progress to Level ${userData.level + 1}`, 
                    value: `${progressBar} **${Math.round(progress)}%**\n**${xpInCurrentLevel}** / **${xpForNextLevel} XP**`
                }
            )
            .setFooter({ 
                text: `Next level in: ${xpToNextLevel} XP • Keep chatting to earn more XP!` 
            });
            
        // Send the embed
        if (isSlashCommand) {
            await interaction.reply({ embeds: [embed] });
        } else {
            await interaction.channel.send({ embeds: [embed] });
        }
    },
};

// Helper function to create a progress bar
function createProgressBar(percentage, length) {
    // Ensure percentage is between 0 and 100
    const safePercentage = Math.min(100, Math.max(0, percentage));
    const progress = Math.round((safePercentage / 100) * length);
    return '█'.repeat(progress) + '░'.repeat(Math.max(0, length - progress));
}

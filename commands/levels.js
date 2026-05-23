const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const { getXPForLevel, getLevelFromXP } = require('../utils/xpUtils');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('levels')
        .setDescription('Show level requirements and XP thresholds')
        .addIntegerOption(option =>
            option.setName('level')
                .setDescription('Get specific level requirements (1-100)')
                .setMinValue(1)
                .setMaxValue(100)
                .setRequired(false)
        ),
    name: 'levels',
    aliases: ['lvls'],
    description: 'Show level requirements and XP thresholds',
    usage: 'v.levels [level]',
    
    async execute(interaction) {
        const isSlashCommand = interaction.isCommand?.() || false;
        const args = isSlashCommand 
            ? [interaction.options?.getInteger('level')]
            : interaction.content.split(/\s+/).slice(1);
        
        const targetLevel = args[0] ? parseInt(args[0]) : null;
        
        // Function to calculate XP needed for a specific level
        const calculateXPForLevel = (level) => {
            // XP formula: 100 * (level - 1) to 100 * level - 1
            return {
                minXP: 100 * (level - 1),
                xpNeeded: 100, // Fixed 100 XP per level
                xpToNext: 100  // Always 100 XP to next level
            };
        };

        // If a specific level is requested
        if (targetLevel && !isNaN(targetLevel) && targetLevel > 0) {
            const levelInfo = calculateXPForLevel(targetLevel);
            
            const embed = new EmbedBuilder()
                .setColor('#0099ff')
                .setTitle(`Level ${targetLevel} Requirements`)
                .addFields(
                    { name: 'Minimum XP', value: `\`${levelInfo.minXP} XP\``, inline: true },
                    { name: 'XP to Next Level', value: `\`${levelInfo.xpToNext} XP\``, inline: true },
                    { name: 'XP Range', value: `\`${levelInfo.minXP} - ${levelInfo.minXP + levelInfo.xpToNext - 1} XP\``, inline: true }
                )
                .setFooter({ text: 'Each level requires 100 XP to reach the next level' });

            return isSlashCommand
                ? interaction.reply({ embeds: [embed] })
                : interaction.reply({ embeds: [embed] });
        }

        // Show level ranges for multiple levels
        const levelsPerPage = 10;
        const maxLevel = 100; // Maximum level to show
        const totalPages = Math.ceil(maxLevel / levelsPerPage);
        let currentPage = 1;
        
        // Create a function to generate the embed for a specific page
        const generateLevelsEmbed = (page) => {
            const startLevel = (page - 1) * levelsPerPage + 1;
            const endLevel = Math.min(page * levelsPerPage, maxLevel);
            
            const embed = new EmbedBuilder()
                .setColor('#0099ff')
                .setTitle('Level Requirements')
                .setDescription('Here are the XP requirements for each level:');
            
            let levelRanges = [];
            for (let level = startLevel; level <= endLevel; level++) {
                const { minXP } = calculateXPForLevel(level);
                levelRanges.push(`**Level ${level}:** \`${minXP} - ${minXP + 99} XP\``);
            }
            
            embed.addFields(
                { 
                    name: `Levels ${startLevel}-${endLevel}`, 
                    value: levelRanges.join('\n'),
                    inline: true 
                }
            );
            
            if (totalPages > 1) {
                embed.setFooter({ 
                    text: `Page ${page} of ${totalPages} | Use v.levels <level> for specific info` 
                });
            } else {
                embed.setFooter({ 
                    text: 'Use v.levels <level> for specific level information' 
                });
            }
            
            return embed;
        };
        
        // Send the first page
        const embed = generateLevelsEmbed(currentPage);
        
        if (isSlashCommand) {
            await interaction.reply({ embeds: [embed] });
        } else {
            const message = await interaction.reply({ 
                embeds: [embed],
                fetchReply: true 
            });
            
            // Add pagination reactions if there are multiple pages
            if (totalPages > 1) {
                await message.react('⬅️');
                await message.react('➡️');
                
                // Create a reaction collector for pagination
                const filter = (reaction, user) => {
                    return ['⬅️', '➡️'].includes(reaction.emoji.name) && 
                           user.id === interaction.author.id;
                };
                
                const collector = message.createReactionCollector({ 
                    filter, 
                    time: 60000, // 1 minute
                    dispose: true
                });
                
                collector.on('collect', async (reaction, user) => {
                    try {
                        if (reaction.emoji.name === '⬅️' && currentPage > 1) {
                            currentPage--;
                        } else if (reaction.emoji.name === '➡️' && currentPage < totalPages) {
                            currentPage++;
                        }
                        
                        const newEmbed = generateLevelsEmbed(currentPage);
                        await message.edit({ embeds: [newEmbed] });
                        await reaction.users.remove(user);
                    } catch (error) {
                        console.error('Error handling pagination:', error);
                    }
                });
                
                collector.on('end', () => {
                    message.reactions.removeAll().catch(console.error);
                });
            }
        }
    },
};

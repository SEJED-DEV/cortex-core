const { EmbedBuilder, SlashCommandBuilder } = require('discord.js');
const { getOrCreateUser, updateUser } = require('../utils/dataManager');
const { addXP } = require('../utils/xpUtils');

// One week in milliseconds
const COOLDOWN = 7 * 24 * 60 * 60 * 1000;

// Weighted XP rewards: [maxXP, weight] - higher weight = more common
const REWARD_TIERS = [
    { max: 10, weight: 90 },    // 0-10 XP: 90% chance
    { max: 50, weight: 7 },     // 11-50 XP: 7% chance
    { max: 100, weight: 2 },    // 51-100 XP: 2% chance
    { max: 250, weight: 0.8 },  // 101-250 XP: 0.8% chance
    { max: 500, weight: 0.2 }   // 251-500 XP: 0.2% chance
];

// Calculate total weight for probability distribution
const TOTAL_WEIGHT = REWARD_TIERS.reduce((sum, tier) => sum + tier.weight, 0);

/**
 * Get a random XP amount based on weighted distribution
 * @returns {number} Random XP amount between 0 and 500
 */
function getRandomXP() {
    // Generate a random number between 0 and total weight
    let random = Math.random() * TOTAL_WEIGHT;
    
    // Find which tier this random number falls into
    for (const tier of REWARD_TIERS) {
        if (random < tier.weight) {
            // For the selected tier, return a random value in its range
            const minXP = REWARD_TIERS[REWARD_TIERS.indexOf(tier) - 1]?.max + 1 || 0;
            return Math.floor(Math.random() * (tier.max - minXP + 1)) + minXP;
        }
        random -= tier.weight;
    }
    
    // Default fallback (shouldn't reach here with proper weights)
    return Math.floor(Math.random() * 11);
}

module.exports = {
    data: new SlashCommandBuilder()
        .setName('getprize')
        .setDescription('Claim your weekly XP prize (0-500 XP, higher amounts are rarer!)'),
    name: 'getprize',
    aliases: ['prize', 'claim', 'daily'],
    description: 'Claim your weekly XP prize (0-500 XP, higher amounts are rarer!)',
    usage: 'v.getprize',
    cooldown: COOLDOWN,
    
    async execute(interaction) {
        const isSlashCommand = interaction.isCommand?.() || false;
        const userId = isSlashCommand ? interaction.user.id : interaction.author.id;
        const now = Date.now();
        
        try {
            // Get user data
            const user = await getOrCreateUser(userId);
            
            // Check cooldown
            if (user.lastPrize && (now - user.lastPrize) < COOLDOWN) {
                const timeLeft = new Date(user.lastPrize + COOLDOWN - now);
                const days = Math.floor(timeLeft / (1000 * 60 * 60 * 24));
                const hours = Math.floor((timeLeft % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
                const minutes = Math.floor((timeLeft % (1000 * 60 * 60)) / (1000 * 60));
                
                const reply = `⏳ You've already claimed your weekly prize! Come back in ${days}d ${hours}h ${minutes}m.`;
                return isSlashCommand 
                    ? interaction.reply({ content: reply, ephemeral: true })
                    : interaction.reply(reply);
            }
            
            // Generate random XP with weighted distribution
            const xpEarned = getRandomXP();
            
            // Add XP to user
            const result = await addXP(userId, xpEarned, 'system', 'Weekly prize claim');
            
            // Update last prize timestamp
            const updatedUser = {
                ...user,
                lastPrize: now
            };
            await updateUser(updatedUser);
            
            // Create response based on XP amount
            let response;
            if (xpEarned >= 250) {
                response = `🎉 **JACKPOT!** You won **${xpEarned} XP**! That's incredibly rare!`;
            } else if (xpEarned >= 100) {
                response = `🎁 **Lucky!** You won **${xpEarned} XP**! That's a great prize!`;
            } else if (xpEarned >= 50) {
                response = `✨ **Nice!** You won **${xpEarned} XP**!`;
            } else if (xpEarned > 0) {
                response = `🎁 You won **${xpEarned} XP**!`;
            } else {
                response = `🤷‍♂️ Better luck next time! You didn't win any XP this week.`;
            }
            
            // Add level up message if applicable
            if (result.levelUp) {
                response += `\n🎉 **Level Up!** You're now level **${result.user.level}**!`;
            }
            
            // Send response
            const embed = new EmbedBuilder()
                .setColor('#4CAF50')
                .setDescription(response)
                .setFooter({ 
                    text: 'Come back next week for another chance to win!',
                    iconURL: isSlashCommand 
                        ? interaction.user.displayAvatarURL() 
                        : interaction.author.displayAvatarURL()
                });
                
            if (isSlashCommand) {
                await interaction.reply({ embeds: [embed] });
            } else {
                await interaction.channel.send({ embeds: [embed] });
            }
            
        } catch (error) {
            console.error('Error in getprize command:', error);
            if (isSlashCommand) {
                await interaction.reply({ content: '❌ An error occurred while processing your prize. Please try again later.', ephemeral: true });
            } else {
                await interaction.channel.send('❌ An error occurred while processing your prize. Please try again later.');
            }
        }
    },
};

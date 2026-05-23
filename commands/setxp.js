const { EmbedBuilder } = require('discord.js');
const { setXP } = require('../utils/xpUtils');

module.exports = {
    name: 'setxp',
    description: 'Set a user\'s XP to a specific amount (Moderator only)',
    usage: 'v.setxp @user <amount> [reason]',
    
    async execute(message, args) {
        // Check permissions
        const MODERATOR_ROLE_ID = '1427606445351768157';
        const ALLOWED_USER_ID = '985444871722631199';
        
        const hasPermission = message.member.roles.cache.has(MODERATOR_ROLE_ID) || 
                            message.author.id === ALLOWED_USER_ID;
        
        if (!hasPermission) {
            return message.reply("❌ You don't have permission to use this command!");
        }
        
        // Parse arguments
        if (args.length < 2) {
            return message.reply('❌ Please provide a user (mention or ID) and amount of XP to set.\nExample: `v.setxp @User 1000 Reset XP` or `v.setxp 1234567890 1000`');
        }
        
        // Get user by mention or ID
        let user;
        const userInput = args[0];
        
        // Validate user input exists
        if (!userInput) {
            return message.reply('❌ Please provide a valid user mention or ID.');
        }
        
        try {
            // Check if input is a mention
            if (userInput.startsWith('<@') && userInput.endsWith('>')) {
                const userId = userInput.replace(/[<@!>]/g, '');
                user = await message.client.users.fetch(userId).catch(() => null);
                if (!user) {
                    return message.reply('❌ Could not find the mentioned user.');
                }
            } 
            // Check if input is a user ID
            else if (/^\d+$/.test(userInput)) {
                user = await message.client.users.fetch(userInput).catch(() => null);
                if (!user) {
                    return message.reply('❌ Could not find a user with that ID.');
                }
            } else {
                return message.reply('❌ Please provide a valid user mention or ID.');
            }
        } catch (error) {
            console.error('Error fetching user:', error);
            return message.reply('❌ An error occurred while trying to find that user.');
        }
        
        const amount = parseInt(args[1]);
        const reason = args.length > 2 ? args.slice(2).join(' ') : 'No reason provided';
        
        // Validate amount
        if (isNaN(amount) || amount < 0) {
            return message.reply('❌ Please provide a valid amount of XP (must be a positive number).');
        }
        
        try {
            // Set XP
            const { user: updatedUser, levelUp } = await setXP(
                user.id, 
                amount, 
                message.author.id, 
                reason
            );
            
            // Create response embed
            const embed = new EmbedBuilder()
                .setColor('#9b59b6')
                .setTitle('✅ XP Set Successfully')
                .setDescription(`Set XP for ${user.tag} to **${amount}**`)
                .addFields(
                    { name: 'New Level', value: updatedUser.level.toString(), inline: true },
                    { name: 'Reason', value: reason }
                )
                .setFooter({ text: `Action performed by ${message.author.tag}` })
                .setTimestamp();
                
            if (levelUp) {
                embed.setDescription(embed.data.description + '\n\n🎉 **Level up!**');
            }
            
            message.channel.send({ embeds: [embed] });
            
        } catch (error) {
            console.error('Error setting XP:', error);
            message.reply('There was an error setting XP. Please try again.');
        }
    },
};

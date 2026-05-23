const { EmbedBuilder } = require('discord.js');
const { addXP } = require('../utils/xpUtils');

module.exports = {
    name: 'addxp',
    description: 'Add XP to a user (Moderator only)',
    usage: 'v.addxp @user <amount> [reason]',
    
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
        if (!args || args.length < 2) {
            return message.reply('❌ Please provide a user (mention or ID) and amount of XP to add.\nExample: `v.addxp @User 100 For being helpful` or `v.addxp 1234567890 100`');
        }
        
        // Get user by mention or ID
        let user;
        const userInput = args[0];
        
        // Validate user input exists
        if (!userInput) {
            console.log('No user input provided');
            return message.reply('❌ Please provide a valid user mention or ID.');
        }
        
        console.log('User input:', userInput);
        console.log('Is mention:', userInput.startsWith('<@') && userInput.endsWith('>'));
        console.log('Is numeric ID:', /^\d+$/.test(userInput));
        console.log('Input length:', userInput.length);
        
        try {
            // Check if input is a mention
            if (userInput.startsWith('<@') && userInput.endsWith('>')) {
                const userId = userInput.replace(/[<@!>]/g, '');
                user = await message.client.users.fetch(userId).catch(() => null);
                if (!user) {
                    return message.reply('❌ Could not find the mentioned user.');
                }
            } 
            // Check if input is a user ID (snowflake)
            else if (/^\d+$/.test(userInput)) {
                // Check if it's a valid snowflake (Discord ID)
                if (userInput.length < 17 || userInput.length > 20) {
                    return message.reply('❌ User ID must be between 17-20 digits long.');
                }
                try {
                    user = await message.client.users.fetch(userInput);
                } catch (error) {
                    console.error('Error fetching user by ID:', error);
                    return message.reply('❌ Could not find a user with that ID.');
                }
            } else {
                return message.reply('❌ Please provide a valid user mention or ID.');
            }
        } catch (error) {
            console.error('Error fetching user:', error);
            return message.reply('❌ An error occurred while trying to find that user. Please try again.');
        }
        
        const amount = parseInt(args[1]);
        const reason = args.length > 2 ? args.slice(2).join(' ') : 'No reason provided';
        
        // Validate amount
        if (isNaN(amount) || amount <= 0) {
            return message.reply('Please provide a valid amount of XP (must be a positive number).');
        }
        
        try {
            // Add XP
            const { user: updatedUser, levelUp } = await addXP(
                user.id, 
                amount, 
                message.author.id, 
                reason
            );
            
            // Create response embed
            const embed = new EmbedBuilder()
                .setColor('#00ff00')
                .setTitle('✅ XP Added Successfully')
                .setDescription(`Added **${amount} XP** to ${user.tag}`)
                .addFields(
                    { name: 'New Total', value: `${updatedUser.xp} XP`, inline: true },
                    { name: 'Level', value: updatedUser.level.toString(), inline: true },
                    { name: 'Reason', value: reason }
                )
                .setFooter({ text: `Action performed by ${message.author.tag}` })
                .setTimestamp();
                
            if (levelUp) {
                embed.setDescription(embed.data.description + '\n\n🎉 **Level up!**');
            }
            
            message.channel.send({ embeds: [embed] });
            
        } catch (error) {
            console.error('Error adding XP:', error);
            message.reply('There was an error adding XP. Please try again.');
        }
    },
};

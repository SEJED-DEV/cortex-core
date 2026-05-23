const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, PermissionFlagsBits } = require('discord.js');
const { getOrCreateUser } = require('../utils/dataManager');

// List of user IDs who can use this command
const ALLOWED_USERS = ['985444871722631199', '1138935548199841822'];

// Function to parse user mentions or IDs
async function parseUsers(message, args) {
    const users = new Set();
    
    // Check for mentions
    if (message.mentions.users.size > 0) {
        for (const [, user] of message.mentions.users) {
            if (!user.bot) users.add(user);
        }
    } 
    // Check for user IDs
    else if (args.length > 0) {
        for (const arg of args) {
            try {
                const user = await message.client.users.fetch(arg);
                if (!user.bot) users.add(user);
            } catch (error) {
                console.error(`Failed to fetch user ${arg}:`, error);
            }
        }
    }
    
    return Array.from(users);
}

module.exports = {
    name: 'giveaway',
    description: 'Start an XP giveaway (Admin only)',
    usage: 'v.giveaway [random|@user1 @user2 ...]',
    userPermissions: [PermissionFlagsBits.MentionEveryone],
    options: [
        {
            name: 'type',
            type: 'STRING',
            description: 'Type of giveaway',
            required: false,
            choices: [
                { name: 'Random user', value: 'random' },
                { name: 'First come first served', value: 'first' },
                { name: 'Specific users', value: 'specific' }
            ]
        },
        {
            name: 'users',
            type: 'STRING',
            description: 'Mention users or provide user IDs (space-separated)',
            required: false
        },
        {
            name: 'xp',
            type: 'INTEGER',
            description: 'Amount of XP to give (default: 500)',
            required: false,
            min_value: 1
        },
        {
            name: 'duration',
            type: 'INTEGER',
            description: 'Duration in seconds (default: 30)',
            required: false,
            min_value: 10,
            max_value: 300
        }
    ],
    
    async execute(message, args) {
        // Check if user is allowed to use this command
        if (!ALLOWED_USERS.includes(message.author.id)) {
            return message.reply("❌ You don't have permission to use this command!");
        }

        // Parse command arguments
        const isFirstCome = args[0]?.toLowerCase() === 'first';
        const isRandom = args[0]?.toLowerCase() !== 'first' && (args.length === 0 || args[0]?.toLowerCase() === 'random');
        
        // Get XP amount (default: 500)
        const xpIndex = args.findIndex(arg => !isNaN(parseInt(arg)) && parseInt(arg) > 0);
        const xpToGive = xpIndex !== -1 ? parseInt(args[xpIndex]) : 500;
        
        // Get duration (default: 30 seconds)
        const durationIndex = args.findIndex((arg, i) => i > 0 && !isNaN(parseInt(arg)) && parseInt(arg) >= 10 && parseInt(arg) <= 300);
        const duration = durationIndex !== -1 ? parseInt(args[durationIndex]) * 1000 : 30000; // Convert to milliseconds
        
        let targetMembers = [];
        let isSpecific = false;
        
        // If users are mentioned or specified by ID (and not in first-come mode)
        if (!isFirstCome && (message.mentions.users.size > 0 || args.some(arg => /\d{17,19}/.test(arg)))) {
            const users = await parseUsers(message, args);
            if (users.length > 0) {
                targetMembers = users.map(user => message.guild.members.cache.get(user.id)).filter(Boolean);
                isSpecific = true;
            }
        }
        
        // If no specific users and not first-come mode, get all non-bot members
        if (targetMembers.length === 0 && !isFirstCome) {
            targetMembers = (await message.guild.members.fetch())
                .filter(member => !member.user.bot && member.id !== message.author.id)
                .map(member => member);
                
            if (targetMembers.length === 0 && !isFirstCome) {
                return message.reply("❌ No eligible members found for the giveaway!");
            }
        }

        // Select member(s) if not first-come mode
        const selectedMember = isFirstCome 
            ? null 
            : isSpecific 
                ? targetMembers
                : [targetMembers[Math.floor(Math.random() * targetMembers.length)]];
        
        // Create a button for the selected user to claim
        const row = new ActionRowBuilder()
            .addComponents(
                new ButtonBuilder()
                    .setCustomId('claim_xp')
                    .setLabel('🎁 Claim XP')
                    .setStyle(ButtonStyle.Success),
            );

        // Create the giveaway embed
        const giveawayEmbed = new EmbedBuilder()
            .setColor('#FFD700')
            .setTitle('🎉 XP GIVEAWAY 🎉')
            .setDescription(
                isFirstCome
                    ? 'First come, first served! Click the button below to claim your prize! 🏃‍♂️💨'
                    : isSpecific
                        ? `The following ${targetMembers.length === 1 ? 'user has' : 'users have'} been selected for the XP giveaway!`
                        : `Greetings ${selectedMember[0]}, you have been randomly chosen to win ${xpToGive} XP!`
            )
            .addFields(
                { 
                    name: isFirstCome ? 'Available To' : 'Selected Participants', 
                    value: isFirstCome 
                        ? 'Everyone (first come, first served)'
                        : isSpecific 
                            ? targetMembers.map(m => m.toString()).join(' ')
                            : selectedMember[0].toString(),
                    inline: false 
                },
                { 
                    name: 'How to claim?', 
                    value: isFirstCome 
                        ? 'Be the first to click the button below! Only one winner!' 
                        : 'Click the button below to claim your prize!', 
                    inline: false 
                },
                { name: 'Time left', value: `${duration/1000} seconds`, inline: true },
                { name: 'Prize', value: `${xpToGive} XP`, inline: true },
                { name: 'Hosted by', value: `<@${message.author.id}>`, inline: true }
            )
            .setFooter({ 
                text: isFirstCome 
                    ? 'Be quick! Only the first click counts!' 
                    : 'Hurry up! This offer expires soon!' 
            })
            .setTimestamp(Date.now() + duration);

        // Send the giveaway message
        const giveawayMessage = await message.channel.send({
            content: isFirstCome
                ? `🏆 **First come, first served!** ${message.author} is giving away ${xpToGive} XP!`
                : isSpecific
                    ? `${message.author} has started an XP giveaway for ${targetMembers.length} user${targetMembers.length > 1 ? 's' : ''}!`
                    : `${selectedMember[0]} ${message.author} has started an XP giveaway!`,
            embeds: [giveawayEmbed],
            components: [row]
        });

        // Track who has claimed
        const claimedUsers = new Set();
        let winner = null;

        // Create a filter for the button
        const filter = (interaction) => {
            // In first-come mode, anyone can click
            if (isFirstCome) return true;
            
            // In specific user mode, only those users can click
            if (isSpecific) {
                return targetMembers.some(m => m.id === interaction.user.id);
            }
            
            // In random mode, only the selected user can click
            return interaction.user.id === selectedMember[0].id;
        };

        // Create a collector for the button
        const collector = message.channel.createMessageComponentCollector({ 
            filter, 
            time: duration,
            max: isFirstCome ? 1 : undefined // Only collect first interaction in first-come mode
        });

        collector.on('collect', async (interaction) => {
            const claimingUser = interaction.member;
            
            // In first-come mode, set the winner
            if (isFirstCome && !winner) {
                winner = claimingUser;
                
                // Disable the button for everyone
                row.components[0].setDisabled(true);
                await interaction.update({ components: [row] });
            }
            // In other modes, check if user already claimed
            else if (claimedUsers.has(claimingUser.id)) {
                return interaction.reply({ 
                    content: '❌ You\'ve already claimed your prize!', 
                    ephemeral: true 
                });
            }
            
            // Mark user as claimed (for non-first-come modes)
            if (!isFirstCome) {
                claimedUsers.add(claimingUser.id);
            }
            
            // Get user data
            const userData = await getOrCreateUser(claimingUser.id);
            const newXP = userData.xp + xpToGive;
            
            // Create claim embed
            const claimEmbed = new EmbedBuilder()
                .setColor('#57F287')
                .setTitle(isFirstCome ? '🏆 You won!' : '🎉 Congratulations! 🎉')
                .setDescription(`You've claimed ${xpToGive} XP!` + (isFirstCome ? '\n\nYou were the first to click!' : ''))
                .addFields(
                    { name: 'Previous XP', value: userData.xp.toString(), inline: true },
                    { name: 'New XP', value: newXP.toString(), inline: true },
                    { name: 'Hosted by', value: `<@${message.author.id}>`, inline: true }
                )
                .setTimestamp();

            // Send claim confirmation to the channel
            const replyContent = isFirstCome 
                ? `🏆 ${claimingUser} was the first to claim the prize!`
                : `Congratulations ${claimingUser}! Your XP will be added within 3 hours.`;
            
            try {
                if (interaction.replied || interaction.deferred) {
                    await interaction.followUp({
                        content: replyContent,
                        embeds: [claimEmbed],
                        ephemeral: !isFirstCome
                    });
                } else {
                    await interaction.reply({
                        content: replyContent,
                        embeds: [claimEmbed],
                        ephemeral: !isFirstCome
                    });
                }

                // Send DM to the command user with user information
                const userInfoEmbed = new EmbedBuilder()
                    .setColor('#0099FF')
                    .setTitle('🎁 XP Giveaway Claimed')
                    .setDescription(`${claimingUser} has claimed the XP giveaway!`)
                    .addFields(
                        { name: 'User', value: `${claimingUser} (${claimingUser.id})`, inline: false },
                        { name: 'Current XP', value: userData.xp.toString(), inline: true },
                        { name: 'New XP', value: newXP.toString(), inline: true },
                        { name: 'Account Created', value: `<t:${Math.floor(claimingUser.user.createdTimestamp / 1000)}:R>`, inline: false },
                        { name: 'Joined Server', value: `<t:${Math.floor(claimingUser.joinedTimestamp / 1000)}:R>`, inline: false }
                    )
                    .setThumbnail(claimingUser.displayAvatarURL())
                    .setTimestamp();

                // Try to send DM to the command user
                try {
                    await message.author.send({ embeds: [userInfoEmbed] });
                } catch (error) {
                    console.error('Failed to send DM:', error);
                    await message.channel.send(`<@${message.author.id}>, I couldn't send you a DM with the user's information.`);
                }

                // Log the claim
                console.log(`[Giveaway] User ${claimingUser.tag} (${claimingUser.id}) claimed ${xpToGive} XP!`);
                
                // Check if all users have claimed
                if (!isRandom && claimedUsers.size === targetMembers.length) {
                    collector.stop('allClaimed');
                }
            } catch (error) {
                console.error('Error processing giveaway claim:', error);
                if (!interaction.replied && !interaction.deferred) {
                    await interaction.reply({ 
                        content: '❌ An error occurred while processing your claim. Please try again.', 
                        ephemeral: true 
                    });
                } else {
                    await interaction.followUp({ 
                        content: '❌ An error occurred while processing your claim. Please try again.', 
                        ephemeral: true 
                    });
                }
            }
        });

        collector.on('end', (collected, reason) => {
            // Disable the button
            row.components[0].setDisabled(true);
            
            if (isFirstCome) {
                if (winner) {
                    // First-come mode with a winner
                    const winnerEmbed = new EmbedBuilder()
                        .setColor('#00FF00')
                        .setTitle('🏆 Giveaway Claimed')
                        .setDescription(`${winner} was the first to claim the prize!`)
                        .addFields(
                            { name: 'Prize', value: `${xpToGive} XP`, inline: true },
                            { name: 'Claimed in', value: `${(collected.first()?.createdTimestamp - giveawayMessage.createdTimestamp) / 1000} seconds`, inline: true }
                        )
                        .setTimestamp();
                    
                    giveawayMessage.edit({ 
                        embeds: [winnerEmbed],
                        components: [row] 
                    });
                } else {
                    // First-come mode with no winner
                    const expiredEmbed = new EmbedBuilder()
                        .setColor('#FF0000')
                        .setTitle('❌ Giveaway Expired')
                        .setDescription('No one claimed the XP in time! Better luck next time!')
                        .setTimestamp();
                    
                    giveawayMessage.edit({ 
                        embeds: [expiredEmbed],
                        components: [row] 
                    });
                }
            } 
            else if (reason === 'allClaimed') {
                // All specified users claimed
                const allClaimedEmbed = new EmbedBuilder()
                    .setColor('#00FF00')
                    .setTitle('✅ Giveaway Complete')
                    .setDescription('All selected users have claimed their XP!')
                    .setTimestamp();
                
                giveawayMessage.edit({ 
                    embeds: [allClaimedEmbed],
                    components: [row] 
                });
            } 
            else if (collected.size === 0) {
                // No one claimed in time
                const expiredEmbed = new EmbedBuilder()
                    .setColor('#FF0000')
                    .setTitle('❌ Giveaway Expired')
                    .setDescription('No one claimed the XP in time! Better luck next time!')
                    .setTimestamp();

                giveawayMessage.edit({ 
                    embeds: [expiredEmbed],
                    components: [row] 
                });
            }
            // If some but not all users claimed in a multi-user giveaway
            else if (isSpecific && claimedUsers.size > 0) {
                const partialEmbed = new EmbedBuilder()
                    .setColor('#FFA500')
                    .setTitle('⚠️ Giveaway Partially Claimed')
                    .setDescription(`Only ${claimedUsers.size} out of ${targetMembers.length} users claimed their XP!`)
                    .addFields(
                        { 
                            name: 'Claimed by', 
                            value: Array.from(claimedUsers).map(id => `<@${id}>`).join(', '),
                            inline: false 
                        }
                    )
                    .setTimestamp();
                    
                giveawayMessage.edit({ 
                    embeds: [partialEmbed],
                    components: [row] 
                });
            }
        });
    },
};

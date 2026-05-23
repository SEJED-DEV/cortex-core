const { EmbedBuilder, PermissionFlagsBits, SlashCommandBuilder } = require('discord.js');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('help')
        .setDescription('Displays all available commands and their usage')
        .addStringOption(option =>
            option.setName('command')
                .setDescription('The command to get help for')
                .setRequired(false)
        ),
    name: 'help',
    aliases: ['h'],
    description: 'Displays all available commands and their usage',
    usage: 'v.help [command]',
    
    async execute(interaction) {
        const isSlashCommand = interaction.isCommand?.() || false;
        const { commands } = interaction.client;
        const prefix = 'v.';
        
        // Get the command name from either slash command option or message args
        const commandName = isSlashCommand 
            ? interaction.options?.getString('command')
            : interaction.content.split(/\s+/).slice(1)[0];
            
        const args = isSlashCommand ? [] : interaction.content.split(/\s+/).slice(1);

        // If a command is specified, show detailed help for that command
        if (commandName) {
            const command = commands.get(commandName.toLowerCase()) || 
                          commands.find(cmd => cmd.aliases && cmd.aliases.includes(commandName.toLowerCase()));
            
            if (!command) {
                const reply = `No command found with name or alias \`${commandName}\``;
                return isSlashCommand 
                    ? interaction.reply({ content: reply, ephemeral: true })
                    : interaction.reply(reply);
            }

            const commandEmbed = new EmbedBuilder()
                .setColor('#0099ff')
                .setTitle(`Command: ${prefix}${command.name}`)
                .addFields(
                    { name: 'Description', value: command.description || 'No description available' },
                    { name: 'Usage', value: `\`${prefix}${command.usage || command.name}\`` },
                    { 
                        name: 'Aliases', 
                        value: command.aliases && command.aliases.length 
                            ? command.aliases.map(a => `\`${a}\``).join(', ') 
                           : 'No aliases' 
                    },
                    { 
                        name: 'Permissions Required', 
                        value: command.permissions && command.permissions.length 
                            ? command.permissions.map(p => `\`${p}\``).join(', ')
                           : 'None (everyone can use this)'
                    }
                )
                .setFooter({ 
                    text: `Requested by ${interaction.user.tag}`, 
                    iconURL: interaction.user.displayAvatarURL() 
                })
                .setTimestamp();

            try {
                if (isSlashCommand) {
                    await interaction.user.send({ embeds: [commandEmbed] });
                    return interaction.reply({ 
                        content: 'I\'ve sent you a DM with the command information!',
                        ephemeral: true 
                    });
                } else {
                    await interaction.author.send({ embeds: [commandEmbed] });
                    if (interaction.guild) {
                        return interaction.reply('I\'ve sent you a DM with the command information!');
                    }
                }
            } catch (error) {
                console.error('Error sending DM:', error);
                const errorMsg = 'I couldn\'t send you a DM. Please make sure your DMs are open!';
                return isSlashCommand 
                    ? interaction.reply({ content: errorMsg, ephemeral: true })
                    : interaction.reply(errorMsg);
            }
        }

        // Show general help menu
        const generalCommands = [
            { name: '`/help [command]`', value: 'Show this help menu or get help for a specific command', inline: true },
            { name: '`/ping`', value: 'Check if the bot is online and get latency', inline: true },
            { name: '`/rank [user]`', value: 'Check your or another user\'s rank and XP', inline: true },
            { name: '`/leaderboard [page]`', value: 'Show the server XP leaderboard', inline: true },
            { name: '`/getprize`', value: 'Claim your weekly XP reward (0-500 XP, higher is rarer!)', inline: true },
            { name: '`/levels [level]`', value: 'Show level requirements and XP thresholds', inline: true },
            { name: '`/serverinfo`', value: 'Display server information', inline: true },
        ];

        // XP Management Commands
        const xpCommands = [
            { name: '`/addxp user:<@user> amount:<number> [reason]`', value: 'Add XP to a user', inline: true },
            { name: '`/removexp user:<@user> amount:<number> [reason]`', value: 'Remove XP from a user', inline: true },
            { name: '`/setxp user:<@user> amount:<number> [reason]`', value: 'Set a user\'s XP to a specific amount', inline: true },
            { name: '`/xplog [user:<@user>]`', value: 'View XP modification history', inline: true },
        ];

        // Moderation Commands
        const modCommands = [
            { name: '`/warn user:<@user> [reason]`', value: 'Warn a user', inline: true },
            { name: '`/removewarn warn_id`', value: 'Remove a warning by ID', inline: true },
            { name: '`/kick user:<@user> [reason]`', value: 'Kick a user from the server', inline: true },
            { name: '`/ban user:<@user> [reason]`', value: 'Ban a user from the server', inline: true },
            { name: '`/mute user:<@user> hours:<number> [reason]`', value: 'Mute a user for specified hours', inline: true },
            { name: '`/unmute user:<@user> [reason]`', value: 'Unmute a user', inline: true },
            { name: '`/purge amount:<number>`', value: 'Delete multiple messages (up to 100)', inline: true },
            { name: '`/modlogs [user:<@user>]`', value: 'View moderation history', inline: true },
        ];

        // Discloud Commands
        const discloudCommands = [
            { name: '`/discloud status <appid>`', value: 'Get application status', inline: true },
            { name: '`/discloud start <appid>`', value: 'Start an application', inline: true },
            { name: '`/discloud stop <appid>`', value: 'Stop an application', inline: true },
            { name: '`/discloud restart <appid>`', value: 'Restart an application', inline: true },
            { name: '`/discloud logs <appid>`', value: 'View application logs', inline: true },
            { name: '`/discloud backup <appid>`', value: 'Generate a backup', inline: true },
            { name: '`/discloud ram <appid> <mb>`', value: 'Update RAM allocation', inline: true },
            { name: '`/discloud upload <file>`', value: 'Upload a new application', inline: true },
            { name: '`/discloud update <appid> <file>`', value: 'Update an application', inline: true },
            { name: '`/discloud delete <appid>`', value: 'Delete an application', inline: true },
            { name: '`/discloud profile <appid> [name] [avatar]`', value: 'Update profile info', inline: true }
        ];

        // Utility Commands
        const utilityCommands = [
            { name: '`/say message:<text>`', value: 'Make the bot say something', inline: true },
            { name: '`/xplogdev`', value: 'Developer command for XP log debugging', inline: true },
        ];

        // Get user info based on context
        const user = interaction.user || interaction.author;
        const client = interaction.client;
        
        // Function to create base embed
        const createBaseEmbed = () => {
            return new EmbedBuilder()
                .setColor('#0099ff')
                .setTitle('Cortex Core - Help Menu')
                .setThumbnail(client.user.displayAvatarURL())
                .setFooter({ 
                    text: `Requested by ${user.tag}`, 
                    iconURL: user.displayAvatarURL() 
                })
                .setTimestamp();
        };

        // Create multiple embeds to avoid field limit
        const embeds = [];
        
        // Main help embed with description
        const mainEmbed = createBaseEmbed()
            .setDescription(`Use \`/help [command]\` for more info on a specific command.\n💡 Some commands may require using the prefix \`${prefix}\` instead of slash commands.`);
            
        // General Commands
        const generalEmbed = createBaseEmbed()
            .setTitle('🔹 General Commands')
            .setDescription('Available to everyone:');
        
        // Add general commands in chunks of 5
        for (let i = 0; i < generalCommands.length; i += 5) {
            generalEmbed.addFields(generalCommands.slice(i, i + 5));
        }
        
        // XP Commands
        const xpEmbed = createBaseEmbed()
            .setTitle('📊 XP Commands')
            .setDescription('Manage user XP:');
        
        // Add XP commands in chunks of 5
        for (let i = 0; i < xpCommands.length; i += 5) {
            xpEmbed.addFields(xpCommands.slice(i, i + 5));
        }
        
        // Moderation Commands
        const modEmbed = createBaseEmbed()
            .setTitle('🔨 Moderation Commands')
            .setDescription('Requires moderation permissions:');
        
        // Add mod commands in chunks of 5
        for (let i = 0; i < modCommands.length; i += 5) {
            modEmbed.addFields(modCommands.slice(i, i + 5));
        }
        
        // Utility Commands
        const utilEmbed = createBaseEmbed()
            .setTitle('⚙️ Utility Commands')
            .setDescription('Additional bot utilities:');
        
        // Add utility commands in chunks of 5
        for (let i = 0; i < utilityCommands.length; i += 5) {
            utilEmbed.addFields(utilityCommands.slice(i, i + 5));
        }
        
        // Info Embed
        const infoEmbed = createBaseEmbed()
            .setTitle('ℹ️ Information')
            .addFields(
                { 
                    name: '🔒 Permission Note', 
                    value: '• Moderator commands require the `Kick Members` permission or higher\n• Some commands may have additional role requirements\n• All commands require a user mention or ID',
                    inline: false 
                },
                { 
                    name: '📝 Usage Tips', 
                    value: '• Replace `<@user>` with a user mention or ID\n• `[]` means the parameter is optional\n• `<>` means the parameter is required\n• `|` means "or" (choose one)\n• Some commands may require using the prefix `v.` instead of slash commands',
                    inline: false 
                },
                { 
                    name: '✨ Credits', 
                    value: `Bot created and maintained by <@985444871722631199> (ts_122)\nType \`${prefix}credits\` for more information`,
                    inline: false 
                }
            );
            
        // Add all embeds to the embeds array
        embeds.push(mainEmbed, generalEmbed, xpEmbed, modEmbed, utilEmbed, infoEmbed);

        try {
            try {
                // Try to send DMs first
                for (const embed of embeds) {
                    await user.send({ embeds: [embed] });
                    // Add a small delay to avoid rate limiting
                    await new Promise(resolve => setTimeout(resolve, 500));
                }
                
                // If DMs are successful, send a confirmation message
                const replyMessage = isSlashCommand 
                    ? '📬 Check your DMs for the help menu!'
                    : `📬 ${user}, I've sent you a DM with the help menu!`;
                
                if (isSlashCommand) {
                    await interaction.reply({ content: replyMessage, ephemeral: true });
                } else {
                    await interaction.reply(replyMessage);
                }
            } catch (dmError) {
                console.error('Failed to send DM:', dmError);
                
                // If DM fails, send in the channel with ephemeral for slash commands
                if (isSlashCommand) {
                    // For slash commands, we can only send one embed at a time in ephemeral
                    await interaction.reply({ 
                        content: 'I couldn\'t send you a DM. Here\'s the first part of the help menu. Please check your privacy settings to receive the full menu via DM.',
                        embeds: [mainEmbed],
                        ephemeral: true 
                    });
                    
                    // Send the rest of the embeds as follow-ups
                    for (const embed of [generalEmbed, xpEmbed, modEmbed, utilEmbed, infoEmbed]) {
                        await interaction.followUp({ embeds: [embed], ephemeral: true });
                        await new Promise(resolve => setTimeout(resolve, 500));
                    }
                } else {
                    // For regular messages, we can send multiple embeds in one message
                    await interaction.channel.send({ 
                        content: `${user}, I couldn't send you a DM. Here's the help menu:`, 
                        embeds: embeds.slice(0, 10) // Discord allows up to 10 embeds per message
                    });
                }
            }
        } catch (error) {
            console.error('Error sending help embed:', error);
            const errorMsg = 'There was an error displaying the help menu. Please try again later.';
            if (isSlashCommand) {
                await interaction.reply({ content: errorMsg, ephemeral: true });
            } else {
                await interaction.reply(errorMsg);
            }
        }
    },
};

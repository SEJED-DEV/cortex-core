const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('serverinfo')
        .setDescription('Displays information about the server'),
    name: 'serverinfo',
    aliases: ['sinfo', 'server'],
    description: 'Displays information about the server',
    usage: 'v.serverinfo',
    
    async execute(interaction) {
        const isSlashCommand = interaction.isCommand?.() || false;
        try {
            // Defer the reply to give us more time to fetch all members
            if (isSlashCommand) {
                await interaction.deferReply();
            }

            const guild = interaction.guild;
            
            // Fetch all members to get accurate counts
            await guild.members.fetch();
            
            // Count members by status
            const memberCount = guild.memberCount;
            const onlineCount = guild.members.cache.filter(member => member.presence?.status === 'online').size;
            const idleCount = guild.members.cache.filter(member => member.presence?.status === 'idle').size;
            const dndCount = guild.members.cache.filter(member => member.presence?.status === 'dnd').size;
            const offlineCount = guild.members.cache.filter(member => !member.presence?.status).size;
            const botCount = guild.members.cache.filter(member => member.user.bot).size;
            const humanCount = memberCount - botCount;

            // Create embed
            const embed = new EmbedBuilder()
                .setColor('#0099ff')
                .setTitle(`🛡️ ${guild.name}`)
                .setThumbnail(guild.iconURL({ dynamic: true }))
                .addFields(
                    { name: '👑 Owner', value: `<@${guild.ownerId}>`, inline: true },
                    { name: '🆔 Server ID', value: guild.id, inline: true },
                    { name: '📅 Created', value: `<t:${Math.floor(guild.createdTimestamp / 1000)}:R>`, inline: true },
                    { name: '👥 Members', value: `Total: ${memberCount}\nHumans: ${humanCount}\nBots: ${botCount}`, inline: true },
                    { name: '🌐 Status', value: `🟢 ${onlineCount} Online\n🌙 ${idleCount} Idle\n⛔ ${dndCount} DND\n⚫ ${offlineCount} Offline`, inline: true },
                    { name: '📊 Channels', value: `💬 ${guild.channels.cache.filter(c => c.type === 0).size} Text\n🔊 ${guild.channels.cache.filter(c => c.type === 2).size} Voice\n📁 ${guild.channels.cache.filter(c => c.type === 4).size} Categories`, inline: true },
                    { name: '✨ Features', value: guild.features.length > 0 ? guild.features.map(feature => `• ${feature.split('_').map(word => word.charAt(0) + word.slice(1).toLowerCase()).join(' ')}`).join('\n') : 'No special features', inline: false }
                )
                .setFooter({ 
                    text: `Requested by ${interaction.user.tag}`, 
                    iconURL: interaction.user.displayAvatarURL() 
                })
                .setTimestamp();

            if (isSlashCommand) {
                await interaction.editReply({ embeds: [embed] });
            } else {
                await interaction.reply({ embeds: [embed] });
            }
        } catch (error) {
            console.error('Error in serverinfo command:', error);
            const errorMsg = '❌ An error occurred while fetching server information.';
            if (isSlashCommand) {
                await interaction.editReply({ content: errorMsg, ephemeral: true });
            } else {
                await interaction.reply(errorMsg);
            }
        }
    },
};

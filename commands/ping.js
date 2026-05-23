const { EmbedBuilder, SlashCommandBuilder } = require('discord.js');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('ping')
        .setDescription("Check the bot's latency and status"),
    name: 'ping',
    description: 'Check the bot\'s latency and status',
    usage: 'v.ping',
    cooldown: 5,
    async execute(interaction, client) {
        // Check if this is a message or interaction
        const isInteraction = interaction instanceof require('discord.js').CommandInteraction;
        const message = interaction;
        const user = isInteraction ? interaction.user : interaction.author;
        
        // Create a beautiful embed
        const pingEmbed = new EmbedBuilder()
            .setColor('#2b2d31')
            .setTitle('🏓 Pong!')
            .setDescription('Checking the bot\'s connection...')
            .addFields(
                { name: '📶 Message Latency', value: '`...`', inline: true },
                { name: '💓 WebSocket Ping', value: '`...`', inline: true },
                { name: '🕒 Uptime', value: '`...`', inline: true }
            )
            .setFooter({ 
                text: `Requested by ${user.username}`, 
                iconURL: user.displayAvatarURL({ dynamic: true }) 
            })
            .setTimestamp();

        // Send initial message
        let sentMsg;
        if (isInteraction) {
            if (message.deferred === false && message.replied === false) {
                await message.deferReply();
            }
            sentMsg = await message.followUp({ embeds: [pingEmbed], fetchReply: true });
        } else {
            sentMsg = await message.channel.send({ embeds: [pingEmbed] });
        }

        // Calculate the latency
        const ping = sentMsg.createdTimestamp - message.createdTimestamp;
        const wsPing = client.ws.ping;
        const uptime = formatUptime(process.uptime());

        // Update the embed with actual values
        const updatedEmbed = EmbedBuilder.from(pingEmbed)
            .setDescription('Here are the current status details:')
            .spliceFields(
                0, 3,
                { name: '📶 Message Latency', value: `\`${ping}ms\``, inline: true },
                { name: '💓 WebSocket Ping', value: `\`${wsPing}ms\``, inline: true },
                { name: '🕒 Uptime', value: `\`${uptime}\``, inline: true }
            )
            .setColor(getPingColor(ping));

        // Edit the message with updated embed
        if (isInteraction) {
            await interaction.editReply({ embeds: [updatedEmbed] });
        } else {
            await sentMsg.edit({ embeds: [updatedEmbed] });
        }
    },
};

// Helper function to format uptime
function formatUptime(seconds) {
    const days = Math.floor(seconds / 86400);
    const hours = Math.floor((seconds % 86400) / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = Math.floor(seconds % 60);
    
    const parts = [];
    if (days > 0) parts.push(`${days}d`);
    if (hours > 0) parts.push(`${hours}h`);
    if (minutes > 0) parts.push(`${minutes}m`);
    if (secs > 0 || parts.length === 0) parts.push(`${secs}s`);
    
    return parts.join(' ');
}

// Helper function to get color based on ping
function getPingColor(ping) {
    if (ping < 200) return '#2ecc71'; // Green
    if (ping < 500) return '#f1c40f'; // Yellow
    return '#e74c3c'; // Red
}

const { EmbedBuilder } = require('discord.js');

module.exports = {
    name: 'credits',
    description: 'Show bot credits and developer information',
    usage: 'v.credits',
    permissions: [], // Public command
    async execute(message) {
        const creditsEmbed = new EmbedBuilder()
            .setColor('#0099ff')
            .setTitle('🌟 Bot Developer Information')
            .setThumbnail(message.client.user.displayAvatarURL())
            .addFields(
                { 
                    name: '👑 Bot Developer', 
                    value: '```\n• Sejed TRABELSSI\n• Discord Bot Creator | Full Stack Developer\n• Discord: @ts_122 (985444871722631199)\n• Roblox: sejedsajjoida\n```',
                    inline: false
                },
                {
                    name: '💻 Skills & Expertise',
                    value: '```\n• Discord Bot Development\n• Full Stack Web Development\n• Next.js Applications\n• Roblox Scripting\n```',
                    inline: false
                },
                {
                    name: '📞 Contact',
                    value: '```\n• Discord: @ts_122\n• Roblox: sejedsajjoida\n```',
                    inline: false
                }
            )
            .setFooter({ 
                text: 'Thank you for using my bot!', 
                iconURL: message.client.user.displayAvatarURL() 
            })
            .setTimestamp();

        await message.channel.send({ embeds: [creditsEmbed] });
    },
};

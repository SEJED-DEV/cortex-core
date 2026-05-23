const { SlashCommandBuilder } = require('discord.js');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('say')
        .setDescription('Make the bot say something as Tee Bot')
        .addStringOption(option =>
            option.setName('message')
                .setDescription('The message for Tee Bot to say')
                .setRequired(true)),
    name: 'say',
    description: 'Make the bot say something as Tee Bot',
    usage: 'v.say <message>',
    cooldown: 5,
    /**
     * @param {import('discord.js').Message | import('discord.js').CommandInteraction} interaction
     * @param {import('discord.js').Client} client
     */
    async execute(interaction, client) {
        const isInteraction = interaction.isCommand?.();
        const author = isInteraction ? interaction.user : interaction.author;
        const channel = isInteraction ? interaction.channel : interaction.channel;
        
        // Check if the user is authorized
        const allowedUserIds = ['985444871722631199', '1138935548199841822'];
        if (!allowedUserIds.includes(author.id)) {
            const reply = { 
                content: '❌ You are not authorized to use this command!',
                ephemeral: true
            };
            return isInteraction 
                ? interaction.reply(reply)
                : interaction.reply(reply).then(msg => {
                    setTimeout(() => msg.delete().catch(console.error), 5000);
                });
        }

        // Get the message content
        let content;
        if (isInteraction) {
            content = interaction.options.getString('message');
        } else {
            const args = interaction.content.split(/\s+/).slice(1);
            content = args.join(' ');
            if (!content) {
                return interaction.reply('Please provide a message for Tee Bot to say!');
            }
        }
        
        // Delete the command message if it's not a slash command
        if (!isInteraction) {
            await interaction.delete().catch(console.error);
        } else {
            await interaction.deferReply({ ephemeral: true });
            await interaction.deleteReply();
        }
        
        // Send the message as Tee Bot
        await channel.send({
            content: content,
            username: 'Tee Bot',
            avatarURL: client.user.displayAvatarURL()
        });
    },
};
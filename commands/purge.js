module.exports = {
    name: 'purge',
    description: 'Delete a specified number of messages from the channel',
    usage: 'v.purge [amount]',
    
    async execute(message, client) {
        // Get the arguments (remove the command name)
        const args = message.content.split(/\s+/).slice(1);
        
        // Check if an amount was provided
        if (!args[0]) {
            return message.reply('Please provide a number between 1 and 100 for the number of messages to delete.\nExample: `v.purge 10`');
        }
        
        const amount = parseInt(args[0]);
        if (isNaN(amount) || amount < 1 || amount > 100) {
            return message.reply('Please provide a number between 1 and 100 for the number of messages to delete.');
        }

        try {
            // Delete the command message first
            await message.delete().catch(console.error);
            
            try {
                // Fetch and delete the messages
                const messages = await message.channel.messages.fetch({ limit: amount });
                await message.channel.bulkDelete(messages, true);
                
                // Send a confirmation message that will auto-delete
                const reply = await message.channel.send(`✅ Successfully deleted ${messages.size} message${messages.size !== 1 ? 's' : ''}. \n\n > **This message will be deleted shortly.** \n\n > **Requested by ${message.author.tag}**`);
                setTimeout(() => reply.delete().catch(console.error), 3000);
            } catch (error) {
                console.error('Error purging messages:', error);
                message.channel.send('❌ There was an error trying to purge messages. Make sure the messages are not older than 14 days.')
                    .then(msg => setTimeout(() => msg.delete().catch(console.error), 5000));
            }
            
        } catch (error) {
            console.error('Error purging messages:', error);
            message.reply('There was an error trying to purge messages. Make sure the messages are not older than 14 days.');
        }
    },
};

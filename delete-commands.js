const { REST, Routes } = require('discord.js');
require('dotenv').config();

// Get the bot token and client ID from environment variables
const { TOKEN, CLIENT_ID } = process.env;

if (!TOKEN) {
    console.error('Error: No bot token found in environment variables.');
    console.log('Please make sure you have a .env file with TOKEN and CLIENT_ID set.');
    process.exit(1);
}

if (!CLIENT_ID) {
    console.error('Error: No client ID found in environment variables.');
    console.log('Please make sure you have a .env file with CLIENT_ID set.');
    process.exit(1);
}

const rest = new REST().setToken(TOKEN);

async function deleteAllCommands() {
    try {
        console.log('Starting to delete all application (/) commands.');

        // Delete all global commands
        const globalCommands = await rest.get(Routes.applicationCommands(CLIENT_ID));
        console.log(`Found ${globalCommands.length} global commands to delete.`);
        
        // Delete each command
        for (const command of globalCommands) {
            await rest.delete(Routes.applicationCommand(CLIENT_ID, command.id));
            console.log(`Deleted global command: ${command.name} (${command.id})`);
        }

        // Get all guilds the bot is in
        const guilds = await rest.get(Routes.userGuilds());
        console.log(`Found ${guilds.length} guilds. Checking for guild-specific commands...`);

        // Delete commands in each guild
        for (const guild of guilds) {
            try {
                const guildCommands = await rest.get(
                    Routes.applicationGuildCommands(CLIENT_ID, guild.id)
                );
                
                if (guildCommands.length > 0) {
                    console.log(`Found ${guildCommands.length} commands in guild: ${guild.name} (${guild.id})`);
                    
                    for (const command of guildCommands) {
                        await rest.delete(
                            Routes.applicationGuildCommand(CLIENT_ID, guild.id, command.id)
                        );
                        console.log(`Deleted guild command: ${command.name} (${command.id}) in ${guild.name}`);
                    }
                }
            } catch (error) {
                console.error(`Error deleting commands in guild ${guild.name}:`, error.message);
            }
        }

        console.log('Successfully deleted all application commands.');
    } catch (error) {
        console.error('Error deleting application commands:', error);
    }
}

// Run the function
deleteAllCommands();

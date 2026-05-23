const fs = require('fs').promises;
const path = require('path');

const DATA_FOLDER = path.join(__dirname, '..', 'data');
const USERS_FILE = path.join(DATA_FOLDER, 'users.json');
const XP_LOGS_FILE = path.join(DATA_FOLDER, 'xpLogs.json');

// Ensure data directory exists
async function ensureDataFiles() {
    try {
        await fs.mkdir(DATA_FOLDER, { recursive: true });
        
        // Initialize files if they don't exist
        await Promise.all([
            ensureFile(USERS_FILE, { users: [] }),
            ensureFile(XP_LOGS_FILE, { logs: [] })
        ]);
    } catch (error) {
        console.error('Error initializing data files:', error);
    }
}

// Ensure a file exists with default content
async function ensureFile(filePath, defaultContent) {
    try {
        await fs.access(filePath);
    } catch (error) {
        await fs.writeFile(filePath, JSON.stringify(defaultContent, null, 2), 'utf8');
    }
}

// Read data from file
async function readData(filePath) {
    try {
        const data = await fs.readFile(filePath, 'utf8');
        if (!data.trim()) {
            // If file is empty, initialize it with default content based on the file name
            let defaultContent;
            if (filePath.endsWith('xpLogs.json')) {
                defaultContent = { logs: [] };
            } else if (filePath.endsWith('users.json')) {
                defaultContent = { users: [] };
            } else {
                defaultContent = {};
            }
            await writeData(filePath, defaultContent);
            return defaultContent;
        }
        return JSON.parse(data);
    } catch (error) {
        console.error(`Error reading ${filePath}:`, error);
        
        // If the error is due to invalid JSON, try to fix the file
        if (error instanceof SyntaxError) {
            console.log(`Attempting to fix corrupted file: ${filePath}`);
            try {
                let defaultContent;
                if (filePath.endsWith('xpLogs.json')) {
                    defaultContent = { logs: [] };
                } else if (filePath.endsWith('users.json')) {
                    defaultContent = { users: [] };
                } else {
                    defaultContent = {};
                }
                await writeData(filePath, defaultContent);
                return defaultContent;
            } catch (fixError) {
                console.error(`Failed to fix ${filePath}:`, fixError);
                throw new Error(`Failed to recover from corrupted file: ${filePath}`);
            }
        }
        
        throw error;
    }
}

// Write data to file
async function writeData(filePath, data) {
    try {
        await fs.writeFile(filePath, JSON.stringify(data, null, 2), 'utf8');
    } catch (error) {
        console.error(`Error writing to ${filePath}:`, error);
        throw error;
    }
}

// User-related functions
async function getUser(userId) {
    const { users } = await readData(USERS_FILE);
    return users.find(u => u.userId === userId) || null;
}

async function getOrCreateUser(userId) {
    const { users } = await readData(USERS_FILE);
    let user = users.find(u => u.userId === userId);
    
    if (!user) {
        // Ensure new users start with 0 XP and level 1
        user = { 
            userId, 
            xp: 0, 
            level: 1, 
            lastMessage: null 
        };
        users.push(user);
        await writeData(USERS_FILE, { users });
    } else {
        // Fix any existing users with invalid XP/level
        if (user.xp < 0) user.xp = 0;
        if (user.level < 1) user.level = 1;
        
        // Ensure lastMessage exists
        if (!user.lastMessage) user.lastMessage = null;
        
        // Save any fixes
        await writeData(USERS_FILE, { users });
    }
    
    return { ...user }; // Return a copy to prevent direct modification
}

async function updateUser(updatedUser) {
    try {
        const { users } = await readData(USERS_FILE);
        const index = users.findIndex(u => u.userId === updatedUser.userId);
        
        if (index !== -1) {
            // Merge existing user data with updates
            users[index] = { 
                ...users[index],
                ...updatedUser,
                userId: updatedUser.userId // Ensure userId is not overwritten
            };
            
            await writeData(USERS_FILE, { users });
            console.log(`[${new Date().toISOString()}] Updated user ${updatedUser.userId} in database`);
            return users[index];
        } else {
            console.error(`[${new Date().toISOString()}] User ${updatedUser.userId} not found for update`);
            return null;
        }
    } catch (error) {
        console.error(`[${new Date().toISOString()}] Error updating user ${updatedUser.userId}:`, error);
        throw error;
    }
}

async function getTopUsers(limit = 10) {
    const { users } = await readData(USERS_FILE);
    return users
        .sort((a, b) => b.xp - a.xp)
        .slice(0, limit);
}

// XP Logs functions
async function addXPLog(log) {
    const { logs } = await readData(XP_LOGS_FILE);
    const newLog = {
        id: Date.now().toString(),
        ...log,
        timestamp: new Date().toISOString()
    };
    
    logs.unshift(newLog);
    await writeData(XP_LOGS_FILE, { logs });
    return newLog;
}

async function getUserXPLogs(userId, limit = 10) {
    const { logs } = await readData(XP_LOGS_FILE);
    return logs
        .filter(log => log.userId === userId)
        .slice(0, limit);
}

// Initialize data files when this module is loaded
ensureDataFiles().catch(console.error);

module.exports = {
    // User functions
    getUser,
    getOrCreateUser,
    updateUser,
    getTopUsers,
    
    // XP Logs functions
    addXPLog,
    getUserXPLogs,
    
    // File paths (for testing)
    _paths: {
        USERS_FILE,
        XP_LOGS_FILE
    }
};

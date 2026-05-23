const fs = require('fs').promises;
const path = require('path');

// Path to the greetings config file
const GREETINGS_CONFIG_PATH = path.join(__dirname, '..', 'config', 'greetings.json');

// Default configurations in case the file is missing
const DEFAULT_CONFIG = {
  greetings: ["Hello there, {user}!", "Hi {user}!"],
  farewells: ["Goodbye {user}!", "See you later, {user}!"],
  greetingTriggers: ["hello", "hi", "hey"],
  farewellTriggers: ["bye", "goodbye", "see you"]
};

let config = { ...DEFAULT_CONFIG };

/**
 * Loads the greetings configuration from the JSON file
 */
async function loadConfig() {
  try {
    const data = await fs.readFile(GREETINGS_CONFIG_PATH, 'utf8');
    const loadedConfig = JSON.parse(data);
    
    // Merge with defaults to ensure all required fields exist
    config = {
      ...DEFAULT_CONFIG,
      ...loadedConfig,
      greetingTriggers: [...new Set([...DEFAULT_CONFIG.greetingTriggers, ...(loadedConfig.greetingTriggers || [])])],
      farewellTriggers: [...new Set([...DEFAULT_CONFIG.farewellTriggers, ...(loadedConfig.farewellTriggers || [])])]
    };
    
    console.log('[Greetings] Loaded configuration');
  } catch (error) {
    console.warn('[Greetings] Could not load configuration, using defaults:', error.message);
    config = { ...DEFAULT_CONFIG };
  }
}

/**
 * Checks if a message contains any of the trigger words
 * @param {string} message - The message to check
 * @param {string[]} triggers - Array of trigger words/phrases
 * @returns {boolean}
 */
function hasTrigger(message, triggers) {
  if (!message || !message.trim()) {
    console.log('[Greetings] No message to check for triggers');
    return false;
  }
  
  const lowerMessage = message.toLowerCase().trim();
  console.log(`[Greetings] Checking triggers for message: "${message}"`);
  console.log(`[Greetings] Available triggers:`, triggers);
  
  return triggers.some(trigger => {
    const lowerTrigger = trigger.toLowerCase();
    const isMatch = lowerMessage === lowerTrigger || 
                   lowerMessage.includes(lowerTrigger) ||
                   new RegExp(`\\b${escapeRegExp(lowerTrigger)}\\b`, 'i').test(lowerMessage);
    
    if (isMatch) {
      console.log(`[Greetings] Trigger matched: "${trigger}" in "${message}"`);
    }
    
    return isMatch;
  });
}

/**
 * Escapes special regex characters in a string
 * @param {string} string - The string to escape
 * @returns {string}
 */
function escapeRegExp(string) {
  return string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Gets a random response from an array of responses
 * @param {string[]} responses - Array of possible responses
 * @param {Object} variables - Variables to replace in the response
 * @returns {string}
 */
function getRandomResponse(responses, variables = {}) {
  if (!responses || responses.length === 0) return '';
  
  const response = responses[Math.floor(Math.random() * responses.length)];
  return replaceVariables(response, variables);
}

/**
 * Replaces variables in a string with their values
 * @param {string} text - The text containing variables
 * @param {Object} variables - Key-value pairs of variables to replace
 * @returns {string}
 */
function replaceVariables(text, variables) {
  if (!text || typeof text !== 'string') return text;
  
  return Object.entries(variables).reduce(
    (result, [key, value]) => 
      result.replace(new RegExp(`\\{${key}\\}`, 'g'), value),
    text
  );
}

/**
 * Handles a message and returns a greeting or farewell response if applicable
 * @param {string} message - The message to check
 * @param {Object} user - The user who sent the message
 * @returns {string|null} - The response message, or null if no greeting/farewell was detected
 */
function handleMessage(message, user) {
  if (!message || !user) return null;
  
  const variables = {
    user: user.username || 'there',
    mention: user.toString()
  };
  
  if (hasTrigger(message, config.greetingTriggers)) {
    return getRandomResponse(config.greetings, variables);
  }
  
  if (hasTrigger(message, config.farewellTriggers)) {
    return getRandomResponse(config.farewells, variables);
  }
  
  return null;
}

module.exports = {
  loadConfig,
  handleMessage,
  // Export for testing
  _hasTrigger: hasTrigger,
  _getRandomResponse: getRandomResponse
};

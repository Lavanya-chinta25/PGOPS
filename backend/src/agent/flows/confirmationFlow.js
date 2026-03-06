/**
 * Generic yes/no confirmation flow for high-risk agent actions.
 * Used before any operation that modifies database state.
 */

const YES = /^\s*(yes|y|confirm|approve|ok|sure|proceed|go ahead)\s*$/i;
const NO = /^\s*(no|n|cancel|reject|stop|abort|never)\s*$/i;

/**
 * Checks if a message is a confirmation.
 * @param {string} message
 * @returns {{ approved: boolean, clear: boolean }}
 *   clear=true means we got a definitive answer; false means ambiguous
 */
export const parseConfirmation = (message) => {
    if (YES.test(message)) return { approved: true, clear: true };
    if (NO.test(message)) return { approved: false, clear: true };
    return { approved: false, clear: false };
};

/**
 * Returns the standard confirmation prompt for a given operation.
 * @param {string} operationDescription - Human-readable description
 * @param {string} riskLevel - 'low' | 'medium' | 'high' | 'critical'
 * @returns {string}
 */
export const buildConfirmationPrompt = (operationDescription, riskLevel = 'medium') => {
    const riskEmoji = { low: '🟡', medium: '🟠', high: '🔴', critical: '🚨' }[riskLevel] ?? '⚠️';
    return (
        `${riskEmoji} **Confirmation Required**\n\n` +
        `**Operation:** ${operationDescription}\n` +
        `**Risk Level:** ${riskLevel.toUpperCase()}\n\n` +
        `Type **yes** to proceed or **no** to cancel.`
    );
};

export default { parseConfirmation, buildConfirmationPrompt };

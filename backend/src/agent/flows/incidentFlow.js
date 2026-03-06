/**
 * Incident triage flow state machine.
 *
 * States: DETECTED → SCORED → PLAYBOOK_SELECTED → AWAITING_APPROVAL → EXECUTING → RESOLVED
 *
 * Flow is stored in sessionStore under key `incident_flow_{incidentId}`.
 */
import sessionStore from '../../sessions/sessionStore.js';
import { parseConfirmation } from './confirmationFlow.js';

const STATES = ['DETECTED', 'SCORED', 'PLAYBOOK_SELECTED', 'AWAITING_APPROVAL', 'EXECUTING', 'RESOLVED'];

const storeKey = (incidentId) => `incident_flow_${incidentId}`;

/**
 * Initialises a new incident flow.
 * @param {string} incidentId
 * @param {object} incident - Full incident object from monitor
 */
export const startFlow = (incidentId, incident) => {
    sessionStore.set(storeKey(incidentId), {
        state: 'DETECTED',
        incidentId,
        incident,
        selectedPlaybook: null,
        pendingAction: null,
        timeline: [{ state: 'DETECTED', at: new Date().toISOString() }],
    });
};

/** Returns the current flow state for an incident */
export const getFlow = (incidentId) => sessionStore.get(storeKey(incidentId));

/**
 * Advances the flow to the next state.
 * @param {string} incidentId
 * @param {object} update - Additional data to merge into the flow
 */
export const advanceState = (incidentId, update = {}) => {
    const flow = getFlow(incidentId);
    if (!flow) throw new Error(`No incident flow found for ${incidentId}`);

    const currentIdx = STATES.indexOf(flow.state);
    if (currentIdx === -1 || currentIdx === STATES.length - 1) return flow;

    const nextState = STATES[currentIdx + 1];
    const updated = {
        ...flow,
        ...update,
        state: nextState,
        timeline: [...flow.timeline, { state: nextState, at: new Date().toISOString() }],
    };
    sessionStore.set(storeKey(incidentId), updated);
    return updated;
};

/**
 * Processes an approval message when in AWAITING_APPROVAL state.
 * @param {string} incidentId
 * @param {string} message
 * @returns {{ approved: boolean, clear: boolean, flow: object }}
 */
export const processApproval = (incidentId, message) => {
    const { approved, clear } = parseConfirmation(message);
    const flow = getFlow(incidentId);

    if (!clear || !flow) return { approved: false, clear, flow };

    if (approved) {
        advanceState(incidentId, { approvedAt: new Date().toISOString() });
    } else {
        sessionStore.set(storeKey(incidentId), { ...flow, state: 'RESOLVED', cancelledAt: new Date().toISOString() });
    }
    return { approved, clear, flow: getFlow(incidentId) };
};

export default { startFlow, getFlow, advanceState, processApproval, STATES };

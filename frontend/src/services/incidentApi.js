import axios from 'axios';

export const getIncidents = () => axios.get('/api/incidents').then((r) => r.data);
export const getSignals = () => axios.get('/api/incidents/signals').then((r) => r.data);
export const getPlaybooks = () => axios.get('/api/incidents/playbooks').then((r) => r.data);

export const approveAction = (incidentId, actionId) =>
    axios.post(`/api/incidents/${incidentId}/approve`, { actionId }).then((r) => r.data);

export const dismissIncident = (incidentId) =>
    axios.post(`/api/incidents/${incidentId}/dismiss`).then((r) => r.data);

export default { getIncidents, getSignals, getPlaybooks, approveAction, dismissIncident };

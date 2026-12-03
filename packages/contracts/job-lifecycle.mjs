const transitions=Object.freeze({queued:['running','cancelled'],running:['succeeded','failed','awaiting_approval','cancelled'],awaiting_approval:['queued','cancelled'],succeeded:[],failed:[],cancelled:[]});
export function canTransition(from,to){return Object.hasOwn(transitions,from)&&transitions[from].includes(to)}
export function transitionJob(job,to){if(!job||!canTransition(job.status,to))throw new Error('Invalid job transition');return {...job,status:to}}

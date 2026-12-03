import {orderTasks} from './agent-plan.mjs';
export function readyTasks(tasks,states,limit=4){if(!Number.isInteger(limit)||limit<1||limit>64)throw new Error('INVALID_LIMIT');return orderTasks(tasks).filter(t=>states.get(t.id)==='queued'&&t.dependsOn.every(id=>states.get(id)==='succeeded')).slice(0,limit)}

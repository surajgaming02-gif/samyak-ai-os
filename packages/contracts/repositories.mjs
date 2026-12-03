export function requireRepository(repository,methods){if(!repository||methods.some(name=>typeof repository[name]!=='function'))throw new Error('REPOSITORY_NOT_CONFIGURED');return repository}
export const workspaceMethods=Object.freeze(['membershipsFor','listWorkspaces','listProjects','createProject']);
export const jobMethods=Object.freeze(['enqueue','claimQueued','finishRunning','getJob']);

import {validateJob} from '../../packages/contracts/jobs.mjs';
export async function executeJob({repository,gateway,jobId,workspaceId,signal}){
 const job=await repository.claimQueued({jobId,workspaceId});
 if(!job)return {status:'not_claimed'};
 try{
 const validated=validateJob({product:job.product,prompt:job.prompt,idempotencyKey:job.idempotencyKey});
 if(!validated.ok)throw new Error('INVALID_JOB');
 const result=await gateway.execute({provider:job.provider,product:job.product,prompt:job.prompt,signal});
 const saved=await repository.finishRunning({jobId,workspaceId,claimToken:job.claimToken,status:'succeeded',result});
 return {status:saved?'succeeded':'claim_lost'};
 }catch{
 const saved=await repository.finishRunning({jobId,workspaceId,claimToken:job.claimToken,status:'failed',errorCode:'EXECUTION_FAILED'});
 return {status:saved?'failed':'claim_lost'};
 }
}

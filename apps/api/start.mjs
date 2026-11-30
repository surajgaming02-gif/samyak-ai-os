import {createApi} from './server.mjs';
import {validateEnvironment} from '../../packages/security/environment.mjs';
const config=validateEnvironment(process.env);
const server=createApi();
server.requestTimeout=15000;
server.headersTimeout=10000;
server.listen(config.port,'0.0.0.0',()=>console.log('API listening on port '+config.port));
for(const signal of ['SIGTERM','SIGINT'])process.once(signal,()=>{server.close(()=>process.exit(0));setTimeout(()=>process.exit(1),10000).unref()});

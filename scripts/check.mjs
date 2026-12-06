import {spawnSync} from 'node:child_process';
for(const file of ['server.mjs','marketplace.mjs','marketplace.js','beauty-home.js','tracking.mjs','routing.mjs','notifications.mjs','geography.mjs','account-recovery.mjs','payment-service.mjs','payments.mjs','owner-auth.mjs','app.js','admin.js']){
 const check=spawnSync(process.execPath,['--check',file],{stdio:'inherit'});
 if(check.status!==0)process.exit(check.status||1);
}
console.log('JavaScript syntax checks passed (no TypeScript or lint configuration in this project).');

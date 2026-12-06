import {mkdir,copyFile,writeFile,readdir,readFile,unlink} from 'node:fs/promises';
await mkdir('dist',{recursive:true});
for(const file of ['beauty-home.js','beauty-menu.json'])await copyFile(file,`dist/${file}`);
for(const file of ['index.html','style.css','marketplace.css','marketplace.js','legacy-preview.html','app.js','admin.html','admin.js','server.mjs','marketplace.mjs','payment-service.mjs','payments.mjs','owner-auth.mjs','account-recovery.mjs','geography.mjs','tracking.mjs','routing.mjs','notifications.mjs','package.json','.env.example','README.md','DEPLOYMENT.md','IMPLEMENTATION.md'])await copyFile(file,`dist/${file}`);
await mkdir('dist/assets',{recursive:true});
for(const file of ['beauty-ritual.svg','favicon.svg','women-club-mark.svg'])await copyFile(`assets/${file}`,`dist/assets/${file}`);
await mkdir('dist/assets/images/services',{recursive:true});
const menu=JSON.parse(await readFile('beauty-menu.json','utf8'));
const serviceImagePrefix='/assets/images/services/';
const usedServiceImages=new Set([...menu.services.map(service=>service.image),...Object.values(menu.servicePhotos||{}).flat().map(photo=>photo.url)].filter(url=>url?.startsWith(serviceImagePrefix)).map(url=>url.slice(serviceImagePrefix.length)));
for(const file of await readdir('assets/images/services'))if(/\.(?:svg|png|jpe?g|webp|avif)$/i.test(file)){const output=`dist/assets/images/services/${file}`;if(usedServiceImages.has(file))await copyFile(`assets/images/services/${file}`,output);else await unlink(output).catch(error=>{if(error.code!=='ENOENT')throw error})}
await mkdir('dist/migrations',{recursive:true});
for(const file of ['001-marketplace.sql','002-integrity.sql','003-account-recovery.sql','004-geography.sql','005-service-modes.sql','006-tracking.sql','007-payment-ledger.sql'])await copyFile(`migrations/${file}`,`dist/migrations/${file}`);
await mkdir('dist/scripts',{recursive:true});
for(const file of ['migrate.mjs','check.mjs','check-service-images.mjs','build.mjs','import-locations.mjs'])await copyFile(`scripts/${file}`,`dist/scripts/${file}`);
await writeFile('dist/DEPLOYMENT.txt','Run node server.mjs using Node 24+. Configure OWNER_PASSWORD or copy your existing protected owner credential file, and use durable DATABASE_PATH storage. Serve through HTTPS in production. This is a Node server application, not a static-only deployment. Never publish the entire dist directory through a static file server. Credentials, live database and customer records are not included in this build.\n');
console.log('Built Node application in dist/. Run node dist/server.mjs with deployment environment configured.');

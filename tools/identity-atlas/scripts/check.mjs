import fs from 'node:fs';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
const dist=path.resolve(import.meta.dirname,'../../../public/identity-atlas');
for(const file of fs.readdirSync(dist).filter(name=>name.endsWith('.js'))){const check=spawnSync(process.execPath,['--check',path.join(dist,file)],{encoding:'utf8'});if(check.status){process.stderr.write(check.stderr);process.exit(check.status);}}
console.log('All Identity Atlas modules parse successfully.');

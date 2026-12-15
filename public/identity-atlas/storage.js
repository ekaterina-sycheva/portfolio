export class ConflictError extends Error {}
export class ProjectStore {
  async open(){this.db=await new Promise((resolve,reject)=>{const req=indexedDB.open('identity-atlas',1);req.onupgradeneeded=()=>req.result.createObjectStore('projects',{keyPath:'id'});req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);});return this;}
  async list(){return new Promise((resolve,reject)=>{const tx=this.db.transaction('projects','readonly'),q=tx.objectStore('projects').getAll();q.onsuccess=()=>resolve(q.result.map(({id,title,updatedAt,brands,materials,deletedAt,demo})=>({id,title,updatedAt,brandCount:brands.length,materialCount:materials.length,deletedAt,demo})).sort((a,b)=>b.updatedAt.localeCompare(a.updatedAt)));q.onerror=()=>reject(q.error);});}
  async get(id){return new Promise((resolve,reject)=>{const q=this.db.transaction('projects','readonly').objectStore('projects').get(id);q.onsuccess=()=>resolve(q.result);q.onerror=()=>reject(q.error);});}
  async put(project,expectedRevision=0){return new Promise((resolve,reject)=>{const tx=this.db.transaction('projects','readwrite'),store=tx.objectStore('projects'),q=store.get(project.id);let revision;
    q.onsuccess=()=>{const current=q.result?._rev||0;if(current!==expectedRevision){tx.abort();reject(new ConflictError('This project was changed in another tab.'));return;}revision=current+1;store.put({...project,_rev:revision});};
    tx.oncomplete=()=>resolve(revision);tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error||new ConflictError('Write cancelled'));
  });}
}

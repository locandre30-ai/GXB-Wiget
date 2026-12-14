// Checkpoints use array keys, disjoint from the existing string profile IDs.
let connection
export async function journalStore(profile,loadCheckpoint=true) {
  const owner=localStorage.getItem('gxb.node.v1.'+profile)
  if(owner)throw Error('Node 001 is unavailable on this website. Linked journal locked. No browser fallback.')
  return browserStore(profile,loadCheckpoint)
}
export async function browserStore(profile,loadCheckpoint=true){
  const db=await (connection??=new Promise((resolve,reject)=>{
    const request=indexedDB.open('gxb-journal',1)
    request.onupgradeneeded=()=>request.result.createObjectStore('books')
    request.onsuccess=()=>{
      request.result.onversionchange=()=>{request.result.close();connection=null}
      request.result.onclose=()=>{connection=null}
      resolve(request.result)
    }
    request.onerror=()=>{connection=null;reject(request.error)}
  }))
  const key=['rollback',profile]
  const [book,checkpoint]=await Promise.all((loadCheckpoint?[profile,key]:[profile]).map(id=>new Promise((resolve,reject)=>{
    const request=db.transaction('books').objectStore('books').get(id)
    request.onsuccess=()=>resolve(request.result)
    request.onerror=()=>reject(request.error)
  })))
  let current=book??{version:1,revision:0,records:[]}
  const commit=(patch,restore=false)=>new Promise((resolve,reject)=>{
    if(localStorage.getItem('gxb.node.v1.'+profile))throw Error('This journal moved to the node. Reload before writing.')
    const tx=db.transaction('books','readwrite')
    const store=tx.objectStore('books')
    const read=store.get(profile)
    const next={...current,...patch,revision:current.revision+1}
    tx.onabort=()=>reject(tx.error??Error('Journal changed or write interrupted. Reload before retrying.'))
    tx.oncomplete=()=>{current=next;resolve()}
    read.onsuccess=()=>{
      if((read.result?.revision??0)!==current.revision) return tx.abort()
      // Both writes commit together or neither becomes visible.
      if(restore){
        const snapshot=store.put({records:current.records,at:new Date().toISOString()},key)
        snapshot.onsuccess=()=>store.put(next,profile)
      }else store.put(next,profile)
    }
  })
  return {
    ...current,checkpoint,
    save:record=>commit({records:[record,...current.records.filter(r=>r.id!==record.id)]}),
    verified:lastBackup=>commit({lastBackup}),
    restore:records=>commit({records},true)
  }
}

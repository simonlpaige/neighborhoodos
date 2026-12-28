// The city's open-data portal sometimes stalls for a minute and then answers fine.
// Retry a request that timed out, failed to connect or got a 429/5xx, a few times with a pause,
// so one slow answer doesn't skip the whole night's publish. Other errors fail at once.
const RETRY_STATUS=new Set([429,500,502,503,504]);
export async function fetchWithRetry(url,{attempts=3,timeoutMs=60000,waitMs=15000,fetchImpl=fetch,sleep=ms=>new Promise(r=>setTimeout(r,ms))}={}){
  for(let attempt=1;;attempt++){
    try{
      const r=await fetchImpl(url,{signal:AbortSignal.timeout(timeoutMs)});
      if(r.ok||!RETRY_STATUS.has(r.status)||attempt>=attempts)return r;
      console.warn(`Retrying ${new URL(url).pathname}: HTTP ${r.status} (attempt ${attempt} of ${attempts})`);
    }catch(err){
      const transient=err?.name==='TimeoutError'||err?.name==='AbortError'||err?.name==='TypeError';
      if(!transient||attempt>=attempts)throw err;
      console.warn(`Retrying ${new URL(url).pathname}: ${err.name} (attempt ${attempt} of ${attempts})`);
    }
    await sleep(waitMs*attempt);
  }
}

// Test double for Firestore: documents kept in localStorage['__mockCloud'] so they survive reloads.
const D=()=>Number(localStorage.getItem('__mockDbDelay')||'0');
const read=()=>JSON.parse(localStorage.getItem('__mockCloud')||'{}');
const write=s=>Storage.prototype.setItem.call(localStorage,'__mockCloud',JSON.stringify(s));
export function getFirestore(){return{}}
export function doc(db,...p){return p.join('/')}
export function serverTimestamp(){return null}
export async function getDoc(ref){await new Promise(r=>setTimeout(r,D()));const d=read()[ref];return{exists:()=>!!d,data:()=>d}}
export async function setDoc(ref,data){await new Promise(r=>setTimeout(r,50));const s=read();s[ref]=data;write(s);(window.__mockWrites=window.__mockWrites||[]).push(ref)}

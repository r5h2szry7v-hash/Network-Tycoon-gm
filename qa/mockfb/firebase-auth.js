// Test double for Firebase Auth: one anonymous user, configurable boot delay.
const D=()=>Number(localStorage.getItem('__mockAuthDelay')||'0');
const uid=()=>localStorage.getItem('__mockUid')||'u1';
const auth={currentUser:null};const listeners=new Set();let booted=false;
function boot(){if(booted)return;booted=true;setTimeout(()=>{if(localStorage.getItem('__mockSignedIn')==='1'){auth.currentUser={uid:uid(),isAnonymous:true}}listeners.forEach(f=>f(auth.currentUser))},D())}
export function getAuth(){boot();return auth}
export function onAuthStateChanged(a,cb){listeners.add(cb);if(booted&&(auth.currentUser||performance.now()>D()))setTimeout(()=>cb(auth.currentUser),0);return()=>listeners.delete(cb)}
export async function getRedirectResult(){await new Promise(r=>setTimeout(r,D()));return null}
export async function signInAnonymously(){localStorage.setItem('__mockSignedIn','1');auth.currentUser={uid:uid(),isAnonymous:true};listeners.forEach(f=>f(auth.currentUser));return{user:auth.currentUser}}
export function isSignInWithEmailLink(){return false}
export class GoogleAuthProvider{setCustomParameters(){}}
export async function linkWithRedirect(){} export async function sendSignInLinkToEmail(){} export async function signInWithEmailLink(){} export async function signInWithRedirect(){} export async function signOut(){auth.currentUser=null}

// Test double for the Firebase app SDK (local headless testing only).
const apps=[];export function initializeApp(cfg){const a={options:cfg};apps.push(a);return a}
export function getApp(){return apps[0]||initializeApp({})}

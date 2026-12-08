// Story saves for the Journey's acts (Phase 3): chapters 1, 3, 3-done (old "Story One complete" screen), 4, 9, 18,
// a finished campaign, "townhall" (a free-build save with a Town Hall story waiting in North Oaks) and "act1end" (chapter 4 with its goal met, so the act-end stop is next). Adds them to saves.json.
import * as G from './src/game/engine.js';
import fs from 'fs';
const out=JSON.parse(fs.readFileSync('saves.json','utf8'));
const base=()=>{const s=G.deserialize(out.route);s.experience='story';return s;};
const story=(s,kw)=>{s.storyCampaign={chapter:1,complete:false,profitStreakMonths:0,...kw};return G.serialize(s);};
{const s=base();s.districts.forEach(d=>{if(d.status!=='unserved'){d.status='unserved';d.subscribers=0;d.capacity=0;}});out.ch1=story(s,{chapter:1});}
out.ch3=story(base(),{chapter:3});
out.ch3done=story(base(),{chapter:3,firstStoryComplete:true,storyTwoStarted:false,activePlayMs:900000});
out.ch4=story(base(),{chapter:4,firstStoryComplete:true,storyTwoStarted:true});
{const s=base();s.districts[5].status='active';s.districts[5].monthsRemaining=0;s.districts[5].capacity=300;s.districts[5].subscribers=40;out.act1end=story(s,{chapter:4,firstStoryComplete:true,storyTwoStarted:true});}
out.ch9=story(base(),{chapter:9,firstStoryComplete:true,storyTwoStarted:true});
out.ch18=story(base(),{chapter:18,firstStoryComplete:true,storyTwoStarted:true});
out.finished=story(base(),{chapter:18,firstStoryComplete:true,storyTwoStarted:true,complete:true});
{const s=G.deserialize(out.route);const c=G.nextCommunityStory(s,'north');s.communityStories=[{id:1,...c,createdMonth:s.month,expiresMonth:s.month+12,status:'pending'}];s.communityStorySeq=1;s.lastCommunityStoryMonth=s.month;out.townhall=G.serialize(s);}
fs.writeFileSync('saves.json',JSON.stringify(out));console.log('acts saves',Object.keys(out).filter(k=>/^ch|act1|fini|townhall/.test(k)).join(' '));

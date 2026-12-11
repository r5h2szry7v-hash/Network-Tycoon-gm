(()=>{
 'use strict';
 const assets=window.PortfolioCompanionAssets||{};
 const pups=Array.isArray(assets.characters)?assets.characters:[];
 const moods=new Set(Array.isArray(assets.moods)?assets.moods:[]);
 const previousLines=new WeakMap();
 function chooseLine(target,value,defaults=[]){
  const options=(Array.isArray(value)?value:typeof value==='string'&&value?[value]:defaults).filter(Boolean);
  if(!options.length)return '';
  const previous=previousLines.get(target),available=options.length>1?options.filter(line=>line!==previous):options;
  const selected=available[Math.floor(Math.random()*available.length)];previousLines.set(target,selected);return selected;
 }
 function announce(target,{pup,line,mood='idle'}={}){
  if(!target||assets.areCompanionsEnabled?.()===false)return null;const data=pups.find(item=>item.name===pup||item.id===String(pup||'').toLowerCase())||pups[0];if(!data?.src)return null;
  target.querySelector('.portfolio-companion')?.remove();const card=document.createElement('div');card.className='portfolio-companion';card.dataset.mood=moods.has(mood)?mood:'idle';card.setAttribute('role','status');card.setAttribute('aria-live','polite');
  const image=document.createElement('img');image.src=data.src;image.alt='';const copy=document.createElement('span');const label=document.createElement('strong');label.textContent=data.name+' says';const lines=Array.isArray(data.lines)?data.lines:[];const message=document.createElement('span');message.textContent=chooseLine(target,line,lines);copy.append(label,message);card.append(image,copy);const anchor=target.querySelector('.win-actions,.celebration-machine,.modal-actions');if(anchor)target.insertBefore(card,anchor);else target.append(card);return card;
 }
 function mountTinker(){
  const modal=document.getElementById('win-modal'),title=document.getElementById('win-title');if(!modal||!title||!pups.length)return;
  let count=0;const observe=()=>{if(modal.hidden)return;count++;const data=pups[count%pups.length];announce(modal.querySelector('.home-dialog'),{pup:data.name,line:data.lines,mood:'celebrate'})};
  new MutationObserver(observe).observe(modal,{attributes:true,attributeFilter:['hidden']});
  if(!modal.hidden)observe();
 }
 function mountCritterRescue(){
  const dialog=document.getElementById('winDialog');if(!dialog)return;
  const observe=()=>{if(!dialog.open)return;announce(dialog.querySelector('.win-card'),{pup:'Pooch',line:['All three friends made it home. You planned a lovely trail.','Every friend is safe and sound. That route took care.','You brought everyone home. Mack says that was a solid plan, and I agree!','A safe trail and three happy friends. Nicely done!'],mood:'celebrate'})};
  new MutationObserver(observe).observe(dialog,{attributes:true,attributeFilter:['open']});
  if(dialog.open)observe();
 }
 function mountMatchGarden(){
  const cover=document.getElementById('modalCover');if(!cover)return;
  const observe=()=>{const modal=cover.querySelector('#modal');if(!modal)return;if(!cover.classList.contains('open')){delete modal.dataset.companionShown;return}const heading=modal.querySelector('.win-copy h2');if(!heading||!/^beautifully matched!/i.test(heading.textContent.trim())||modal.dataset.companionShown)return;modal.dataset.companionShown='yes';announce(modal,{pup:'Pooch',line:['Another garden level blooms! Your eyes are getting sharp.','You found every pair. What a lovely little winning streak!','The whole garden is matched. You made that look easy!','Every card found its partner. Your memory is blooming!'],mood:'celebrate'})};
  new MutationObserver(observe).observe(cover,{childList:true,subtree:true,attributes:true,attributeFilter:['class']});
  observe();
 }
 function mountStarlight(){
  const traceCompletion=document.getElementById('completion');
  if(traceCompletion){
   const observeTrace=()=>{
    // A missed shape gets the shared try-again strip instead of Pooch's calm finish line.
    if(!traceCompletion.classList.contains('show')||traceCompletion.classList.contains('missed')){delete traceCompletion.dataset.companionShown;traceCompletion.querySelector('.portfolio-companion')?.remove();return}
    if(traceCompletion.dataset.companionShown)return;
    traceCompletion.dataset.companionShown='yes';
    announce(traceCompletion,{pup:'Pooch',line:['That constellation found its way home. Enjoy your little patch of sky.','A quiet, lovely shape. Take a moment to see where the stars led you.','You followed the whole path. Let the new constellation settle in.','There it is, shining in place. You can take your time before the next one.'],mood:'reassure'});
   };
   new MutationObserver(observeTrace).observe(traceCompletion,{attributes:true,attributeFilter:['class']});
   observeTrace();
  }
  const colorBoard=document.getElementById('colorArtboard');
  const colorColumn=document.querySelector('#colorStudio .color-art-column');
  if(colorBoard&&colorColumn){
   const observeColor=()=>{
    if(!colorBoard.classList.contains('complete')){delete colorColumn.dataset.companionShown;colorColumn.querySelector('.portfolio-companion')?.remove();return}
    if(colorColumn.dataset.companionShown)return;
    colorColumn.dataset.companionShown='yes';
    announce(colorColumn,{pup:'Pooch',line:['A little corner of the cosmos is yours. Look at those colors together!','You brought this patch of sky to life, one color at a time.','That planet looks ready to shine. Beautiful work with the palette.','All the spaces are filled. Take a moment to enjoy your cosmic creation.'],mood:'reassure'});
   };
   new MutationObserver(observeColor).observe(colorBoard,{attributes:true,attributeFilter:['class']});
   observeColor();
  }
 }
 function preferenceSettingsRoot(){
  const tinker=document.querySelector('#settings-modal .settings-choices');if(tinker)return tinker;
  const rescue=document.querySelector('#settingsDialog .dialog-inner');if(rescue)return rescue;
  const match=document.getElementById('modal'),matchTitle=match?.querySelector('h2')?.textContent?.trim();if(match&&matchTitle==='Make it yours')return match;
  const starlight=document.querySelector('#modalCover .modal');if(starlight?.querySelector('#settingsTitle'))return starlight;
  return null;
 }
 function syncPreferenceToggle(){const enabled=assets.areCompanionsEnabled?.()!==false;document.querySelectorAll('[data-portfolio-companion-toggle]').forEach(input=>{input.checked=enabled})}
 function mountPreferenceControl(){
  const root=preferenceSettingsRoot();if(!root||root.querySelector('[data-portfolio-companion-setting]'))return;
  const label=document.createElement('label');label.className='portfolio-companion-setting';label.dataset.portfolioCompanionSetting='true';
  const copy=document.createElement('span'),title=document.createElement('strong'),note=document.createElement('small');
  title.textContent='Mack & Pooch moments';note.textContent='Show guidance and celebrations across supported games.';copy.append(title,note);
  const input=document.createElement('input');input.type='checkbox';input.setAttribute('role','switch');input.dataset.portfolioCompanionToggle='true';input.checked=assets.areCompanionsEnabled?.()!==false;
  const track=document.createElement('span');track.className='portfolio-companion-switch';track.setAttribute('aria-hidden','true');
  input.addEventListener('change',()=>assets.setCompanionsEnabled?.(input.checked));
  label.append(copy,input,track);root.append(label);
 }
 function mountPreferenceControls(){
  mountPreferenceControl();
  if(!document.body.dataset.portfolioCompanionPreferenceObserver){document.body.dataset.portfolioCompanionPreferenceObserver='true';new MutationObserver(mountPreferenceControl).observe(document.body,{childList:true,subtree:true})}
 }
 window.addEventListener('portfolio-companions:change',event=>{syncPreferenceToggle();if(event.detail?.enabled===false)document.querySelectorAll('.portfolio-companion').forEach(card=>card.remove())});
 window.PortfolioCompanions=Object.freeze({announce,mountTinker,mountCritterRescue,mountMatchGarden,mountStarlight,moods:Object.freeze([...moods])});
 function mount(){mountTinker();mountCritterRescue();mountMatchGarden();mountStarlight();mountPreferenceControls()}
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount,{once:true});else mount();
})();

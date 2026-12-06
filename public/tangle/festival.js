/* global module */
// Twinkle Tangle's festival extras: what Mack and Pooch can wear (bought with treats) and the sticker
// album's stickers. Loaded when first needed (the festival map, wardrobe or album, a sticker won, or an
// outfit already worn). Placeholder vector art, meant to be swapped for finished art later.
//
// Outfits are drawn in each pup picture's own units (Mack 480 x 599, Pooch 480 x 587), from a few anchor
// points: the top of the head, the two eyes, and the neck. Slots: head (replaces the season's hat), face,
// neck. Stickers are drawn on a 100 x 100 square: a die-cut badge with one picture on it.
(function(root){
"use strict";
var PUPS={
 mack:{head:[255,48,230],eyes:[[188,205,48],[346,160,40]],neck:[222,478,170]},
 pooch:{head:[258,36,190],eyes:[[210,178,44],[336,214,38]],neck:[232,436,190]}
};
var INK="#2b2038";
function f(n){return(Math.round(n*10)/10).toString()}
function heart(x,y,r){return"M"+f(x)+" "+f(y+r*.9)+"C"+f(x-r*1.5)+" "+f(y-r*.1)+" "+f(x-r*.8)+" "+f(y-r*1.1)+" "+f(x)+" "+f(y-r*.45)+"C"+f(x+r*.8)+" "+f(y-r*1.1)+" "+f(x+r*1.5)+" "+f(y-r*.1)+" "+f(x)+" "+f(y+r*.9)+"Z"}
function starPath(x,y,r,inner){
 var d="";for(var i=0;i<10;i++){var a=Math.PI/5*i-Math.PI/2,q=i%2?r*(inner||.45):r;d+=(i?"L":"M")+f(x+Math.cos(a)*q)+" "+f(y+Math.sin(a)*q)}
 return d+"Z";
}
var ART={
 bandana:function(p){var x=p.neck[0],y=p.neck[1],w=p.neck[2];
  return'<g><path d="M'+f(x-w/2)+" "+f(y-10)+"Q"+f(x)+" "+f(y+12)+" "+f(x+w/2)+" "+f(y-10)+"L"+f(x+w*.32)+" "+f(y+8)+"L"+f(x)+" "+f(y+76)+"L"+f(x-w*.32)+" "+f(y+8)+'Z" fill="#d9363e" stroke="'+INK+'" stroke-width="6" stroke-linejoin="round"/>'+
   '<g fill="#ffffff"><circle cx="'+f(x-24)+'" cy="'+f(y+16)+'" r="6"/><circle cx="'+f(x+22)+'" cy="'+f(y+20)+'" r="6"/><circle cx="'+f(x)+'" cy="'+f(y+44)+'" r="6"/><circle cx="'+f(x-50)+'" cy="'+f(y+2)+'" r="5"/><circle cx="'+f(x+50)+'" cy="'+f(y+2)+'" r="5"/></g></g>'},
 bowtie:function(p){var x=p.neck[0],y=p.neck[1]+6;
  return'<g stroke="'+INK+'" stroke-width="6" stroke-linejoin="round"><path d="M'+f(x)+" "+f(y)+"L"+f(x-58)+" "+f(y-30)+"Q"+f(x-68)+" "+f(y)+" "+f(x-58)+" "+f(y+30)+"Z M"+f(x)+" "+f(y)+"L"+f(x+58)+" "+f(y-30)+"Q"+f(x+68)+" "+f(y)+" "+f(x+58)+" "+f(y+30)+'Z" fill="#3b63d6"/>'+
   '<rect x="'+f(x-14)+'" y="'+f(y-16)+'" width="28" height="32" rx="9" fill="#2a4bb0"/></g><g fill="#ffd166"><circle cx="'+f(x-38)+'" cy="'+f(y-8)+'" r="5"/><circle cx="'+f(x+38)+'" cy="'+f(y+8)+'" r="5"/><circle cx="'+f(x-36)+'" cy="'+f(y+14)+'" r="4"/><circle cx="'+f(x+36)+'" cy="'+f(y-12)+'" r="4"/></g>'},
 bell:function(p){var x=p.neck[0],y=p.neck[1],w=p.neck[2];
  return'<g stroke="'+INK+'" stroke-width="6"><path d="M'+f(x-w/2)+" "+f(y-8)+"Q"+f(x)+" "+f(y+20)+" "+f(x+w/2)+" "+f(y-8)+'" fill="none" stroke="#c0392b" stroke-width="22" stroke-linecap="round"/>'+
   '<path d="M'+f(x-26)+" "+f(y+52)+"Q"+f(x-26)+" "+f(y+8)+" "+f(x)+" "+f(y+8)+"Q"+f(x+26)+" "+f(y+8)+" "+f(x+26)+" "+f(y+52)+'Z" fill="#f5c542"/><circle cx="'+f(x)+'" cy="'+f(y+56)+'" r="7" fill="#b8862b"/></g>'+
   '<path d="M'+f(x-12)+" "+f(y+20)+"Q"+f(x-14)+" "+f(y+34)+" "+f(x-10)+" "+f(y+44)+'" stroke="#fff6c8" stroke-width="5" fill="none" stroke-linecap="round"/>'},
 scarf:function(p){var x=p.neck[0],y=p.neck[1],w=p.neck[2];
  return'<g stroke="'+INK+'" stroke-width="6" stroke-linejoin="round"><path d="M'+f(x+w*.22)+" "+f(y)+"L"+f(x+w*.26)+" "+f(y+90)+"L"+f(x+w*.46)+" "+f(y+84)+"L"+f(x+w*.4)+" "+f(y-4)+'Z" fill="#6a4fd0"/>'+
   '<path d="M'+f(x-w/2)+" "+f(y-20)+"Q"+f(x)+" "+f(y+8)+" "+f(x+w/2)+" "+f(y-20)+"L"+f(x+w/2)+" "+f(y+6)+"Q"+f(x)+" "+f(y+36)+" "+f(x-w/2)+" "+f(y+6)+'Z" fill="#7b61ff"/></g>'+
   '<g fill="#ffd166"><path d="'+starPath(x-40,y+6,9)+'"/><path d="'+starPath(x+20,y+10,9)+'"/><path d="'+starPath(x+w*.33,y+58,8)+'"/></g>'},
 specs:function(p){var a=p.eyes[0],b=p.eyes[1];
  return'<g stroke="#c2185b" stroke-width="8" stroke-linejoin="round"><path d="'+heart(a[0],a[1],a[2]*1.05)+'" fill="#ff8fb366"/><path d="'+heart(b[0],b[1],b[2]*1.05)+'" fill="#ff8fb366"/>'+
   '<path d="M'+f(a[0]+a[2]*.9)+" "+f(a[1]-a[2]*.3)+"Q"+f((a[0]+b[0])/2)+" "+f((a[1]+b[1])/2-a[2]*.9)+" "+f(b[0]-b[2]*.9)+" "+f(b[1]-b[2]*.3)+'" fill="none"/></g>'},
 glasses:function(p){var a=p.eyes[0],b=p.eyes[1];
  return'<g stroke="#b8860b" stroke-width="7" stroke-linejoin="round"><path d="'+starPath(a[0],a[1],a[2]*1.45,.62)+'" fill="#ffd16655"/><path d="'+starPath(b[0],b[1],b[2]*1.45,.62)+'" fill="#ffd16655"/>'+
   '<path d="M'+f(a[0]+a[2]*.95)+" "+f(a[1]-a[2]*.4)+"L"+f(b[0]-b[2]*.95)+" "+f(b[1]-b[2]*.2)+'" fill="none"/></g>'},
 party:function(p){var x=p.head[0],y=p.head[1],w=p.head[2]*.48,tip=[x+14,y-150];
  return'<g stroke="'+INK+'" stroke-width="7" stroke-linejoin="round"><path d="M'+f(x-w/2)+" "+f(y+22)+"L"+f(tip[0])+" "+f(tip[1])+"L"+f(x+w/2)+" "+f(y+22)+"Q"+f(x)+" "+f(y+38)+" "+f(x-w/2)+" "+f(y+22)+'Z" fill="#ff8fab"/></g>'+
   '<g fill="#7bdcb5"><circle cx="'+f(x-12)+'" cy="'+f(y-10)+'" r="9"/><circle cx="'+f(x+22)+'" cy="'+f(y-60)+'" r="8"/><circle cx="'+f(x+2)+'" cy="'+f(y-96)+'" r="6"/></g><g fill="#ffd166"><circle cx="'+f(x+30)+'" cy="'+f(y+2)+'" r="7"/><circle cx="'+f(x-4)+'" cy="'+f(y-48)+'" r="6"/></g>'+
   '<circle cx="'+f(tip[0])+'" cy="'+f(tip[1]-8)+'" r="18" fill="#ffd166" stroke="'+INK+'" stroke-width="6"/>'},
 lantern:function(p){var x=p.head[0],y=p.head[1],w=p.head[2]/2;
  return'<g stroke="'+INK+'" stroke-width="6"><path d="M'+f(x-w)+" "+f(y+44)+"Q"+f(x)+" "+f(y-44)+" "+f(x+w)+" "+f(y+44)+'" fill="none" stroke="#e85d8f" stroke-width="16" stroke-linecap="round"/>'+
   '<path d="M'+f(x)+" "+f(y)+"Q"+f(x-22)+" "+f(y-26)+" "+f(x)+" "+f(y-46)+"Q"+f(x+22)+" "+f(y-66)+" "+f(x)+" "+f(y-86)+'" fill="none" stroke-width="6"/></g>'+
   '<circle cx="'+f(x)+'" cy="'+f(y-122)+'" r="46" fill="#ffe7a3" opacity=".45"/><g stroke="'+INK+'" stroke-width="6"><rect x="'+f(x-22)+'" y="'+f(y-96)+'" width="44" height="10" rx="3" fill="#5c4350"/>'+
   '<ellipse cx="'+f(x)+'" cy="'+f(y-122)+'" rx="30" ry="28" fill="#ffb347"/><rect x="'+f(x-22)+'" y="'+f(y-156)+'" width="44" height="10" rx="3" fill="#5c4350"/></g>'+
   '<path d="M'+f(x-28)+" "+f(y-122)+"H"+f(x+28)+'" stroke="#ffffff99" stroke-width="5"/>'},
 crown:function(p){var x=p.head[0],y=p.head[1]+26,w=p.head[2]*.36;
  return'<g stroke="'+INK+'" stroke-width="7" stroke-linejoin="round"><path d="M'+f(x-w)+" "+f(y)+"L"+f(x-w-10)+" "+f(y-80)+"L"+f(x-w/2)+" "+f(y-40)+"L"+f(x)+" "+f(y-96)+"L"+f(x+w/2)+" "+f(y-40)+"L"+f(x+w+10)+" "+f(y-80)+"L"+f(x+w)+" "+f(y)+'Z" fill="#f5c542"/>'+
   '<rect x="'+f(x-w-4)+'" y="'+f(y-14)+'" width="'+f(2*w+8)+'" height="22" rx="8" fill="#e0a82e"/></g>'+
   '<circle cx="'+f(x)+'" cy="'+f(y-3)+'" r="9" fill="#e85d8f"/><circle cx="'+f(x-w*.6)+'" cy="'+f(y-3)+'" r="7" fill="#4fb3e8"/><circle cx="'+f(x+w*.6)+'" cy="'+f(y-3)+'" r="7" fill="#7bdcb5"/>'+
   '<circle cx="'+f(x)+'" cy="'+f(y-96)+'" r="9" fill="#fff6c8" stroke="'+INK+'" stroke-width="5"/>'}
};
// One outfit drawn for a pup, as one SVG group (empty if unknown).
function outfit(id,pup){var draw=ART[id],p=PUPS[pup];return draw&&p?'<g class="outfit-'+id+'">'+draw(p)+"</g>":""}
// A small picture of an outfit for the wardrobe, as Mack wears it: [viewBox, markup].
var CROP={head:"110 -150 290 250",face:"120 90 290 170",neck:"100 400 250 170"};
function preview(id,slot){return[CROP[slot]||CROP.head,outfit(id,"mack")]}

// Stickers: a coloured badge with a white die-cut edge and one picture.
var GLYPH={
 flower:'<g style="fill:#fff"><circle cx="50" cy="34" r="11"/><circle cx="65" cy="45" r="11"/><circle cx="60" cy="63" r="11"/><circle cx="40" cy="63" r="11"/><circle cx="35" cy="45" r="11"/></g><circle cx="50" cy="50" r="9" fill="#ffc145"/>',
 heart:'<path d="'+heart(50,52,22)+'" fill="#fff"/>',
 lantern:'<rect x="44" y="22" width="12" height="7" rx="2" fill="#fff"/><ellipse cx="50" cy="51" rx="21" ry="20" fill="#fff"/><path d="M29 51H71M50 31V71" stroke="#00000026" stroke-width="3"/><rect x="43" y="71" width="14" height="7" rx="2" fill="#fff"/>',
 sun:'<g stroke="#fff" stroke-width="5" stroke-linecap="round"><path d="M50 18V26M50 74V82M18 50H26M74 50H82M27 27L33 33M67 67L73 73M27 73L33 67M67 33L73 27"/></g><circle cx="50" cy="50" r="17" fill="#fff"/>',
 star:'<path d="'+starPath(50,52,27)+'" fill="#fff"/>',
 bow:'<path d="M50 50L24 34Q18 50 24 66ZM50 50L76 34Q82 50 76 66Z" fill="#fff"/><path d="M46 54L38 76M54 54L62 76" stroke="#fff" stroke-width="6" stroke-linecap="round"/><circle cx="50" cy="50" r="8" fill="#fff" stroke="#00000026" stroke-width="2"/>',
 leaf:'<g transform="translate(50 48) scale(3)"><path d="M0-9L2-4 6-6 5-1 9 0 4 3 5 7 0 5-5 7-4 3-9 0-5-1-6-6-2-4Z" fill="#fff"/><path d="M0 5V11" stroke="#fff" stroke-width="1.6"/></g>',
 moon:'<path d="M58 24A27 27 0 1 0 76 62 21 21 0 1 1 58 24Z" fill="#fff"/><path d="'+starPath(70,32,6)+'" fill="#fff"/>',
 paw:'<g fill="#fff"><ellipse cx="50" cy="60" rx="15" ry="13"/><ellipse cx="31" cy="44" rx="7" ry="9"/><ellipse cx="43" cy="31" rx="7" ry="9"/><ellipse cx="57" cy="31" rx="7" ry="9"/><ellipse cx="69" cy="44" rx="7" ry="9"/></g>',
 snow:'<g stroke="#fff" stroke-width="5" stroke-linecap="round"><path d="M50 22V78M26 36L74 64M26 64L74 36M44 26L50 32 56 26M44 74L50 68 56 74"/></g>',
 bone:'<g fill="#fff" transform="rotate(-30 50 50)"><rect x="30" y="44" width="40" height="12" rx="4"/><circle cx="30" cy="42" r="8"/><circle cx="30" cy="58" r="8"/><circle cx="70" cy="42" r="8"/><circle cx="70" cy="58" r="8"/></g>',
 crown:'<path d="M24 66L20 32 37 48 50 26 63 48 80 32 76 66Z" fill="#fff"/><rect x="24" y="66" width="52" height="8" rx="3" fill="#fff"/>'
};
var STICKER={
 m10:["flower","#e8628c"],m20:["heart","#d94a6a"],m30:["lantern","#d9822b"],m40:["sun","#d99a1e"],m50:["star","#2f8fc9"],m60:["bow","#c94a7b"],
 m70:["leaf","#c75a1c"],m80:["moon","#5a4bb5"],m90:["paw","#8a5a3c"],m100:["snow","#3a7fc4"],m110:["bone","#a87a3a"],m120:["crown","#b8860b"],
 perfect:["paw","#d9822b"],dressup:["bow","#6a4fd0"],s3:["moon","#3a3a86"],s7:["star","#5a3fb0"],s14:["lantern","#2b7a78"],s30:["crown","#231d45"]
};
// A sticker's full SVG (100 x 100), or a grey "not yet" outline when `locked`.
function sticker(id,locked){
 var s=STICKER[id]||["star","#888888"];
 if(locked)return'<svg viewBox="0 0 100 100" aria-hidden="true" class="sticker locked"><circle cx="50" cy="50" r="44" fill="none" stroke="currentColor" stroke-width="3" stroke-dasharray="7 6" opacity=".45"/><g opacity=".22" style="color:currentColor">'+GLYPH[s[0]].replace(/#fff\b/g,"currentColor").replace(/fill:#fff/g,"fill:currentColor")+"</g></svg>";
 return'<svg viewBox="0 0 100 100" aria-hidden="true" class="sticker"><circle cx="50" cy="52" r="46" fill="#00000022"/><circle cx="50" cy="50" r="46" fill="#ffffff"/><circle cx="50" cy="50" r="40" fill="'+s[1]+'"/>'+
  '<path d="M22 34A32 32 0 0 1 44 18" stroke="#ffffff66" stroke-width="5" fill="none" stroke-linecap="round"/>'+GLYPH[s[0]]+"</svg>";
}
var api={outfit:outfit,preview:preview,sticker:sticker,PUPS:PUPS,STICKER_ART:STICKER};
root.TangleFestival=api;
if(typeof module==="object"&&module.exports)module.exports=api;
})(typeof window==="undefined"?globalThis:window);

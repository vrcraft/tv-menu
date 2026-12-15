(function(){
"use strict";

/* Everyone in the draw. Faces live in faces/<Name>.jpg */
var PEOPLE = ["Fisher","Nate","Tucker","Brandon","Aaron","Colton","Aydan","Jordan","Aiden"];
var KEY = "peelyClaw26";       // remembers who's already been picked, so a refresh doesn't start over

var $ = function(id){ return document.getElementById(id); };
var stage = $("stage"), crowd = $("crowd"), claw = $("claw"), held = $("held"),
    fx = $("fx"), scr = $("screenIn"), glove = claw.querySelector(".glove");

/* ---------- fit the 1920x1080 stage to any window ---------- */
var scale = 1;
function fit(){
  scale = Math.min(innerWidth/1920, innerHeight/1080);
  stage.style.transform = "translate("+((innerWidth-1920*scale)/2)+"px,"+((innerHeight-1080*scale)/2)+"px) scale("+scale+")";
}
addEventListener("resize", fit); fit();

function rand(){ var a = new Uint32Array(1); crypto.getRandomValues(a); return a[0]/4294967296; }
function wait(ms){ return new Promise(function(r){ setTimeout(r, ms); }); }

/* ---------- saved progress ---------- */
var done = (function(){
  try{ var d = JSON.parse(localStorage.getItem(KEY)); return Array.isArray(d) ? d.filter(function(n){ return PEOPLE.indexOf(n) > -1; }) : []; }
  catch(e){ return []; }
})();
function save(){ try{ localStorage.setItem(KEY, JSON.stringify(done)); }catch(e){} }
function remaining(){ return PEOPLE.filter(function(n){ return done.indexOf(n) === -1; }); }

/* ---------- avatars ---------- */
var avs = {};
function makeAv(n){
  var a = document.createElement("div");
  a.className = "av"; a.dataset.n = n;
  var r = rand;
  a.innerHTML =
    '<div class="bob" style="--d:'+(0.75+r()*0.5).toFixed(2)+'s;--dl:'+(-r()).toFixed(2)+'s;--r:'+(r()*8-4).toFixed(1)+'deg">'+
      '<div class="tag">'+n.toUpperCase()+'</div>'+
      '<div class="head"><img src="faces/'+n+'.jpg" alt=""></div>'+
      '<div class="body pj-'+n+'">'+
        '<div class="arm l pj-'+n+'" style="--wd:'+(0.45+r()*0.5).toFixed(2)+'s;animation-delay:-'+r().toFixed(2)+'s"></div>'+
        '<div class="arm r pj-'+n+'" style="--wd:'+(0.45+r()*0.5).toFixed(2)+'s;animation-delay:-'+r().toFixed(2)+'s"></div>'+
      '</div>'+
      '<div class="legs"><div class="leg pj-'+n+'"></div><div class="leg pj-'+n+'"></div></div>'+
    '</div>';
  avs[n] = a;
  return a;
}
function layout(){
  var list = remaining(), n = list.length;
  if(!n) return;
  var gap = Math.min(170, (1640-280)/Math.max(1, n-1));
  var x0 = 960 - gap*(n-1)/2;
  list.forEach(function(name, i){
    var a = avs[name];
    if(a && a.parentNode === crowd){ a.style.left = (x0 + i*gap - 70)+"px"; a.dataset.x = x0 + i*gap; }
  });
}
function stagePos(el){
  var r = el.getBoundingClientRect(), s = stage.getBoundingClientRect();
  return {x:(r.left-s.left)/scale, y:(r.top-s.top)/scale, w:r.width/scale, h:r.height/scale};
}

/* ---------- the claw ---------- */
var C = {x:960, y:-700, tilt:0};
function applyClaw(){
  claw.style.transform = "translate("+C.x+"px,"+C.y+"px)";
  glove.style.transform = "rotate("+C.tilt+"deg)";
}
var ease = {
  io: function(t){ return t<.5 ? 2*t*t : 1-Math.pow(-2*t+2,2)/2; },
  out: function(t){ return 1-Math.pow(1-t,3); },
  in: function(t){ return t*t*t; },
  lin: function(t){ return t; }
};
function tween(to, dur, e, onT){
  e = e || ease.io;
  return new Promise(function(res){
    var from = {x:C.x, y:C.y, tilt:C.tilt}, t0 = performance.now();
    (function f(now){
      var t = Math.min(1, (now-t0)/dur), k = e(t);
      for(var p in to) C[p] = from[p] + (to[p]-from[p])*k;
      if(onT) onT(t);
      applyClaw();
      if(t < 1) requestAnimationFrame(f); else res();
    })(t0);
  });
}
applyClaw();

var HY = 640;   // hover height: just above everyone's heads

/* Hover back and forth over everyone for ~6 seconds, then settle over the pick. */
async function hover(pick){
  var list = remaining().concat([pick]).filter(function(v,i,a){ return a.indexOf(v) === i; });
  await tween({x:960, y:HY}, 1000, ease.out);
  var pts = [], last = 960;
  for(var i=0;i<6;i++){
    var p, tries = 0;
    do{ p = list[Math.floor(rand()*list.length)]; tries++; }
    while(list.length > 1 && Math.abs(+avs[p].dataset.x - last) < 160 && tries < 20);
    pts.push(p); last = +avs[p].dataset.x;
  }
  pts.push(pick);
  var durs = [500, 560, 620, 700, 780, 880, 1000];
  for(var j=0;j<pts.length;j++){
    var tx = +avs[pts[j]].dataset.x, dir = Math.sign(tx - C.x) || 1;
    await tween({x:tx}, durs[j], ease.io, function(t){
      C.y = HY - Math.sin(t*Math.PI)*40;
      C.tilt = -dir*12*Math.sin(t*Math.PI);
    });
    if(j < pts.length-1 && rand() < .3){          // little "ooh, is it you?" dip
      await tween({y:HY+55}, 170, ease.out);
      await tween({y:HY}, 210, ease.io);
    }
  }
}

async function grab(pick){
  var a = avs[pick];
  a.classList.add("chosen");
  await wait(550);
  var h = stagePos(a.querySelector(".head"));
  await tween({x:h.x + h.w/2, y:h.y + 20}, 650, ease.in);
  claw.classList.add("closed");
  await wait(260);
  a.classList.remove("chosen","enter");
  a.classList.add("held");
  a.style.left = "";
  held.appendChild(a);
  layout();                                          // everyone else shuffles together
}

async function lift(){
  held.classList.add("swing");
  await tween({y:170}, 650, ease.out);
  await tween({x:1250, y:230}, 520, ease.io);
  await tween({x:960, y:120}, 480, ease.io);
  await tween({x:670, y:230}, 480, ease.io);
  await tween({x:960, y:300}, 480, ease.io);
  await tween({x:1660, y:230}, 800, ease.io);
}

async function toss(){
  await tween({x:C.x+90, y:C.y+50}, 380, ease.out);   // wind up
  var whip = tween({x:1200, y:40}, 260, ease.in);
  await wait(170);
  release();
  await whip;
  claw.classList.remove("closed");
  await tween({y:-700}, 700, ease.in);
}
function release(){
  var a = held.querySelector(".av");
  if(!a) return;
  held.classList.remove("swing");
  var p = stagePos(a);
  a.classList.remove("held"); a.classList.add("thrown");
  a.style.left = p.x+"px"; a.style.top = p.y+"px";
  fx.appendChild(a);
  var tx = 260 + rand()*1400, ty = -40 + rand()*180;
  var anim = a.animate([
    {transform:"translate(0,0) rotate(0deg) scale(1)"},
    {transform:"translate("+((tx-p.x)*.5)+"px,-320px) rotate(560deg) scale(.45)", offset:.45},
    {transform:"translate("+(tx-p.x)+"px,"+(ty-p.y)+"px) rotate(1300deg) scale(.03)"}
  ], {duration:1500, easing:"cubic-bezier(.2,.6,.4,1)", fill:"forwards"});
  anim.onfinish = function(){ a.remove(); twinkle(tx+2, ty+5); };
}
function twinkle(x, y){
  var t = document.createElement("div");
  t.className = "twinkle"; t.style.left = x+"px"; t.style.top = y+"px";
  fx.appendChild(t);
  setTimeout(function(){ t.remove(); }, 1000);
}
function confetti(n){
  var cols = ["#FFD60A","#ff2020","#ffffff","#3ddc84","#ff8a1f","#4dc3ff"];
  for(var i=0;i<n;i++){
    var c = document.createElement("div");
    c.className = "confetti";
    c.style.left = (960 + (rand()-.5)*500)+"px"; c.style.top = "380px";
    c.style.background = cols[Math.floor(rand()*cols.length)];
    fx.appendChild(c);
    var dx = (rand()-.5)*1700, dy = -200 - rand()*350;
    c.animate([
      {transform:"translate(0,0) rotate(0)"},
      {transform:"translate("+dx*.5+"px,"+dy+"px) rotate("+rand()*400+"deg)", offset:.35},
      {transform:"translate("+dx+"px,"+(900+rand()*200)+"px) rotate("+rand()*1200+"deg)"}
    ], {duration:2400+rand()*1200, easing:"cubic-bezier(.2,.7,.5,1)", fill:"forwards"})
     .onfinish = (function(el){ return function(){ el.remove(); }; })(c);
  }
}

/* ---------- what's on the screen ---------- */
function setScreen(html){ scr.innerHTML = '<div class="scr">'+html+'</div>'; }
function showStart(){
  var n = remaining().length;
  setScreen('<div class="startTxt">Start?</div>'+
    '<div class="remain"><b>'+n+'</b> '+(n === 1 ? "present" : "presents")+' to go</div>'+
    '<div class="hint">click to summon the claw</div>');
}
function showWho(){ setScreen('<div class="who">WHO’S IT GONNA BE<i>.</i><i>.</i><i>.</i></div>'); }
function showReveal(n){
  setScreen('<div class="chosenLbl">The claw has chosen</div>'+
    '<img class="pfp" src="faces/'+n+'.jpg" alt="">'+
    '<div class="bigName">'+n.toUpperCase()+'</div>'+
    '<div class="line">If you drew <b>'+n+'</b>, it’s go time. 🎁</div>'+
    '<div class="sub">Hand it over. '+n+' opens it right now.</div>'+
    '<div class="next">NEXT ▸</div>');
  confetti(90);
}
var doneAt = 0;
function showDone(){
  setScreen('<div class="done1">THAT’S EVERYBODY!</div><div class="done2">Merry Christmas, Peely</div>' +
            '<div class="hint again">press OK to start over</div>');
  confetti(160);
  doneAt = performance.now();
}
function startOver(){
  try{ localStorage.removeItem(KEY); }catch(err){}
  location.reload();
}

/* ---------- the flow ---------- */
var state = "intro";

async function enter(){
  state = "busy";
  $("intro").classList.add("gone");
  await wait(450);
  $("screen").classList.add("down");
  remaining().forEach(function(n, i){
    var a = makeAv(n);
    a.classList.add("enter");
    a.style.animationDelay = (0.5 + i*0.09)+"s";
    crowd.appendChild(a);
  });
  layout();
  await wait(1500);
  crowd.querySelectorAll(".av").forEach(function(a){ a.classList.remove("enter"); a.style.animationDelay = ""; });
  if(remaining().length){ showStart(); state = "start"; }
  else { showDone(); state = "done"; }
}

async function go(){
  state = "busy";
  var list = remaining();
  var pick = list[Math.floor(rand()*list.length)];
  done.push(pick); save();                           // saved now, so a refresh can't re-pick them
  showWho();
  await hover(pick);
  await grab(pick);
  await lift();
  showReveal(pick);
  state = "reveal";
}

async function next(){
  state = "busy";
  setScreen("");
  await toss();
  if(remaining().length){ showStart(); state = "start"; }
  else { showDone(); state = "done"; }
}

/* ---------- inside the TV menu ---------- */
var IN_TV_MENU = /\/peely\/(index\.html)?$/.test(location.pathname);
function backToMenu(){ location.href = "../index.html"; }
if(IN_TV_MENU){
  // The TV app's Back and Home buttons call Menu.home() on whatever page is showing
  window.Menu = { home: backToMenu, toast: function(){}, resetTiles: function(){} };
  document.addEventListener("keydown", function(e){
    if(e.key === "Escape" || e.key === "Backspace" || e.key === "GoBack"){ e.preventDefault(); backToMenu(); }
  });
}

/* ---------- background music (instrumental Wonderful Christmastime, loops) ---------- */
var song = $("song"), MUSIC_KEY = "peelyClawMusic", VOL = 0.55;
var musicOn = true;
try{ musicOn = localStorage.getItem(MUSIC_KEY) !== "off"; }catch(err){}
function musicLabel(){ $("music").textContent = musicOn ? "♪ music on" : "♪ music off"; }
function startMusic(){
  if(!musicOn || !song.paused) return;
  song.volume = 0;
  var p = song.play();
  if(p && p.catch) p.catch(function(){});
  var t0 = performance.now();
  (function fade(now){
    var k = Math.min(1, (now - t0) / 2500);
    song.volume = VOL * k;
    if(k < 1 && !song.paused) requestAnimationFrame(fade);
  })(t0);
}
function toggleMusic(){
  musicOn = !musicOn;
  try{ localStorage.setItem(MUSIC_KEY, musicOn ? "on" : "off"); }catch(err){}
  if(musicOn) startMusic(); else song.pause();
  musicLabel();
}
musicLabel();
song.addEventListener("error", function(){ musicOn = false; $("music").style.display = "none"; });
$("music").addEventListener("click", function(e){ e.stopPropagation(); toggleMusic(); });

function act(){
  startMusic();   // browsers only allow sound after the first click/key press
  if(state === "intro") enter();
  else if(state === "start") go();
  else if(state === "reveal") next();
  else if(state === "done" && performance.now() - doneAt > 4000) startOver();
}
stage.addEventListener("click", act);
document.addEventListener("keydown", function(e){
  if(e.key === "Enter" || e.key === " " || e.key === "ArrowRight"){ e.preventDefault(); act(); }
  else if(e.key === "m" || e.key === "M") toggleMusic();
});
$("reset").addEventListener("click", function(e){
  e.stopPropagation();
  if(confirm("Start the whole thing over? Everyone comes back on stage.")){
    try{ localStorage.removeItem(KEY); }catch(err){}
    location.reload();
  }
});

/* ---------- snow ---------- */
(function(){
  var cv = $("snow"), ctx = cv.getContext("2d"), flakes = [];
  function make(any){ return {x:rand()*1920, y:any ? rand()*1080 : -10, r:rand()*2.8+1, s:rand()*0.9+0.4, d:rand()*6.28, w:rand()*0.6+0.2}; }
  for(var i=0;i<150;i++) flakes.push(make(true));
  (function frame(){
    ctx.clearRect(0,0,1920,1080);
    ctx.fillStyle = "rgba(255,255,255,.8)";
    for(var i=0;i<flakes.length;i++){
      var f = flakes[i];
      f.y += f.s; f.d += .012; f.x += Math.sin(f.d)*f.w;
      if(f.y > 1090){ flakes[i] = make(false); continue; }
      ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, 6.283); ctx.fill();
    }
    requestAnimationFrame(frame);
  })();
})();

})();

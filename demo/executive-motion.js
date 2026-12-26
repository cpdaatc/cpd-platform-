// Executive motion: opt in only, preserving existing data and language logic.
export const ease = 'cubic-bezier(0.22, 1, 0.36, 1)';
export const variants = Object.freeze({ entrance: 800, exit: 640, stagger: 90 });
export const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const root = document.documentElement;
const ar = () => root.lang === 'ar';
const themeNames = {light:['فاتح','Light'],dim:['كسوف','Eclipse'],dark:['داكن','Dark']};
const names = ['light','dim','dark'];
const t = pair => pair[ar()?0:1];
const key = root.dataset.execThemeKey;
const nextTheme = () => names[(names.indexOf(root.dataset.theme)+1)%3];
const live = document.createElement('span');
live.className = 'exec-sr'; live.setAttribute('aria-live','polite');
document.body.append(live);
function button(cls) {const el=document.createElement('button');el.type='button';el.className=cls;return el;}
function setTheme(name, announce=true) {
  root.dataset.theme=name;
  try {localStorage.setItem(key,name)} catch {}
  sync();
  if(announce) live.textContent = t(themeNames[name]);
}
function sync(){
  const current=root.dataset.theme;
  document.querySelectorAll('.exec-theme').forEach(el=>{
    el.dataset.state=current;
    el.setAttribute('aria-label',ar()?'المظهر الحالي: '+t(themeNames[current])+'، التالي: '+t(themeNames[nextTheme()]):'Current theme: '+t(themeNames[current])+'. Next: '+t(themeNames[nextTheme()]));
    el.title=el.getAttribute('aria-label');
  });
  document.querySelectorAll('.exec-language').forEach(el=>{
    el.dataset.state=ar()?'ar':'en';
    el.setAttribute('aria-label', ar()?'اللغة الحالية العربية، التبديل إلى الإنجليزية':'Current language English, switch to Arabic');
    el.title=el.getAttribute('aria-label');
  });
}
const createTheme = () => {
  const el=button('exec-pill exec-theme');
  el.innerHTML='<span class="exec-thumb" aria-hidden="true"></span><span class="exec-disc" aria-hidden="true"></span><span class="exec-stars" aria-hidden="true">· · ·</span>';
  el.addEventListener('click',()=>setTheme(nextTheme()));
  return el;
};
function createLanguage(){
  const old=document.querySelector('.language-switch');
  if(!old) return null;
  const el=button('exec-pill exec-language');
  el.innerHTML='<span class="exec-lang-thumb" aria-hidden="true"></span><span aria-hidden="true">AR</span><span aria-hidden="true">EN</span>';
  el.addEventListener('click',()=>{
    const target=old.querySelector('[data-lang="'+(ar()?'en':'ar')+'"]');
    if(!target)return;
    target.click();  // preserve original translation function and persisted language
    live.textContent=ar()?'العربية':'English';
    if(!reducedMotion.matches && !document.hidden){
      document.querySelector('main')?.animate([{opacity:.65},{opacity:1}],{duration:180,easing:ease});
    }
  });
  old.hidden=true;
  old.setAttribute('aria-hidden','true');
  old.querySelectorAll('button').forEach(b=>b.tabIndex=-1);
  old.after(el);
  return el;
}
const committee = root.dataset.execProject==='committees';
if(committee){
  const lang=createLanguage();
  if(lang)lang.before(createTheme());
} else {
  for(const selector of ['.login-head','.top-actions']){
    const el=document.querySelector(selector); if(el)el.append(createTheme());
  }
}
// Cross-navigation between the two independent components of the same public demo.
const projectLinks=[];
function addProjectLink(parent, target, labels){
  if(!parent)return;
  const link=document.createElement('a');
  link.className='btn secondary exec-project-link';
  link.href=target;
  link.target='_blank';
  link.rel='noopener noreferrer';
  link.dataset.cpdCompanion='true';
  parent.append(link);
  projectLinks.push({link,labels});
}
if(committee){
  addProjectLink(document.querySelector('#cover .cta-row'),
    'https://cpdaatc.github.io/cpd-platform-/v4.html?release=20261226-2',
    ['المنصة التشغيلية | CPD Platform','Open the CPD Platform']);
}else{
  const framework='https://cpdaatc.github.io/cpd-committees-governance/?lang=ar&release=20261226-2';
  const labels=['إطار حوكمة اللجان','CPD Committees Governance Framework'];
  addProjectLink(document.querySelector('.login-story'),framework,labels);
  addProjectLink(document.querySelector('.top-actions'),framework,labels);
}
function syncProjectLinks(){
  for(const {link,labels} of projectLinks){
    link.textContent=t(labels);
    link.setAttribute('aria-label',t(labels)+(ar()?' (يفتح في تبويب جديد)':' (opens in a new tab)'));
  }
}
sync();
syncProjectLinks();
new MutationObserver(()=>{sync();syncProjectLinks()}).observe(root,{attributes:true,attributeFilter:['lang']});
const bar = document.querySelector('.reading-progress span') || (()=>{const p=document.createElement('div');p.className='reading-progress';p.setAttribute('aria-hidden','true');const s=document.createElement('span');p.append(s);document.body.prepend(p);return s;})();
let raf=0;
function progress(){raf=0;const max=root.scrollHeight-innerHeight;bar.style.transform='scaleX('+(max>0?Math.max(0,Math.min(1,scrollY/max)):0)+')';}
function schedule(){if(!raf)raf=requestAnimationFrame(progress);}
addEventListener('scroll',schedule,{passive:true});addEventListener('resize',schedule,{passive:true});schedule();
function reveal(){
  if(reducedMotion.matches||document.hidden||!('IntersectionObserver'in window))return;
  const selector=committee?'main section:not(#cover) > h2, main section:not(#cover) .card, main section:not(#cover) .tool-card, main section:not(#cover) .ops-kpi':'#login .login-story h1,#login .scope-strip,#login .login-card,.page.active .page-heading h2,.page.active .kpi,.page.active .role-guide';
  document.querySelectorAll(selector).forEach((el,i)=>{
    if(el.dataset.execSeen||!el.getClientRects().length)return;
    el.dataset.execSeen='pending';
    observer.observe(el);
    el.style.setProperty('--exec-delay',Math.min(450,(i%6)*variants.stagger)+'ms');
  });
}
const observer = 'IntersectionObserver'in window ? new IntersectionObserver(entries=>{
  entries.forEach(({target,isIntersecting})=>{
    if(!isIntersecting)return;
    observer.unobserve(target);
    target.dataset.execSeen='yes';
    if(!reducedMotion.matches&&!document.hidden) target.classList.add('exec-reveal');
  });
},{threshold:.15}):null;
if(observer){
  reveal();
  if(!committee)new MutationObserver(reveal).observe(document.getElementById('app'),{subtree:true,attributes:true,attributeFilter:['class']});
}
if(committee && !reducedMotion.matches) root.classList.add('exec-intro');
reducedMotion.addEventListener('change',()=>{if(reducedMotion.matches){root.classList.remove('exec-intro');document.querySelectorAll('.exec-reveal').forEach(el=>el.classList.remove('exec-reveal'));}else reveal();});
document.addEventListener('visibilitychange',()=>{root.classList.toggle('exec-paused',document.hidden);if(!document.hidden)reveal();});

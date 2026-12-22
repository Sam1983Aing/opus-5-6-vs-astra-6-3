// Everything you hear is filtered noise and short clicks. Off until asked for.
import {AIR} from './path.js'
export function makeSound(){
 let ctx,out,low,gains={},last=0,next=0
 function start(){
  ctx=new (window.AudioContext||window.webkitAudioContext)();out=ctx.createGain();out.gain.value=0;low=ctx.createBiquadFilter();low.type='lowpass';low.frequency.value=14000;low.connect(out);out.connect(ctx.destination)
  const n=ctx.sampleRate*3,buf=ctx.createBuffer(2,n,ctx.sampleRate)
  for(let c=0;c<2;c++){const d=buf.getChannelData(c);let b=0;for(let i=0;i<n;i++){const w=Math.random()*2-1;b=.97*b+.03*w;d[i]=w*.45+b*3}for(let i=0;i<4000;i++){const k=i/4000;d[i]=d[i]*k+d[n-4000+i]*(1-k)}}
  const lay=(name,type,f,q,rate)=>{const s=ctx.createBufferSource();s.buffer=buf;s.loop=true;s.loopEnd=3-4000/ctx.sampleRate;s.playbackRate.value=rate;const b=ctx.createBiquadFilter();b.type=type;b.frequency.value=f;b.Q.value=q;const g=ctx.createGain();g.gain.value=0;s.connect(b);b.connect(g);g.connect(low);s.start(0,Math.random()*2);gains[name]={g:g.gain,f:b.frequency,r:s.playbackRate}}
  lay('wind','bandpass',480,.6,.8);lay('tyre','bandpass',170,.9,.7);lay('rain','highpass',5200,.4,1);lay('spray','bandpass',2600,.7,1.1)
 }
 function click(t,v){const o=ctx.createOscillator(),g=ctx.createGain();o.type='square';o.frequency.value=2300+Math.random()*500;g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0001,t+.012);o.connect(g);g.connect(low);o.start(t);o.stop(t+.02)}
 function thud(){const t=ctx.currentTime,o=ctx.createOscillator(),g=ctx.createGain();o.frequency.setValueAtTime(110,t);o.frequency.exponentialRampToValueAtTime(38,t+.2);g.gain.setValueAtTime(.7,t);g.gain.exponentialRampToValueAtTime(.001,t+.38);o.connect(g);g.connect(low);o.start(t);o.stop(t+.4);gains.spray.g.setValueAtTime(.55,t);gains.spray.g.setTargetAtTime(.05,t+.05,.25)}
 let on=false,air=false
 return {get on(){return on},toggle(){if(!ctx)start();on=!on;ctx.resume();out.gain.setTargetAtTime(on?.5:0,ctx.currentTime,.15);if(!on)setTimeout(()=>!on&&ctx.suspend(),700);return on},
  update(s){if(!on)return;const t=ctx.currentTime,k=.08,v=s.v/9,fly=s.u>.2&&s.u<AIR-.1
   gains.wind.g.setTargetAtTime(.05+.24*v*v,t,k);gains.wind.f.setTargetAtTime(300+520*v,t,k);gains.tyre.g.setTargetAtTime(fly?0:.62*v,t,.03);gains.tyre.r.setTargetAtTime(.25+.6*v,t,k);gains.rain.g.setTargetAtTime(.035+.05*(1-s.wood),t,k);if(!air)gains.spray.g.setTargetAtTime(fly?0:.10*v,t,.1)
   low.frequency.setTargetAtTime(260+13800*Math.min(1,s.pace)**1.4,t,.07)
   if(air&&!fly&&s.u>AIR-1.5&&s.u<AIR+3)thud();air=fly
   if(v>.02){const gap=.052/Math.max(.05,v);if(next<t)next=t;while(next<t+.05){click(next,.020*(fly?1.6:1));next+=gap}}}}
}

import {useEffect,useRef,useState} from "react";
import Volume from "@mui/icons-material/VolumeUpRounded";
import Muted from "@mui/icons-material/VolumeOffRounded";
import Close from "@mui/icons-material/CloseRounded";
import {GreetingCard} from "@/styles/dashboard/greeting.styles";
import {greeting} from "@/utils/greeting";

export function voiceScore(voice:Pick<SpeechSynthesisVoice,"name"|"lang"|"default">){
 if(!voice.lang.toLowerCase().startsWith("en"))return -1;
 const rank=["aria","jenny","samantha","zira","hazel","susan","siri female","female"].findIndex(n=>voice.name.toLowerCase().includes(n));
 return rank>=0?100-rank:voice.name==="Google US English"?80:voice.default?10:1;
}
export function spokenScript(name:string|undefined,now=Date.now()){
 const local=new Date(now+28800000),hour=local.getUTCHours();
 const intro=greeting(name,now);
 if(local.getUTCMonth()===11&&local.getUTCDate()===25)return intro+" Wishing you a cozy Christmas, with plenty of joy and a little time to relax. Welcome back to Tidefolio.";
 return intro+(hour>=5&&hour<12
 ? " A fresh day, a fresh start. Welcome back to Tidefolio. Let's take a gentle look at your portfolio."
 :hour>=12&&hour<18
 ? " Hope your day's going well. Welcome back! Take a little breather, and let's check in on your portfolio."
 : " Welcome back to Tidefolio. Time for a little check-in. Take it easy, and review your portfolio at your own pace.");
}
export default function SpokenGreeting({name,privateMode,floating=true}:{name:string,privateMode:boolean,floating?:boolean}){
 const [visible,setVisible]=useState(false);
 const day=new Date(Date.now()+28800000).toISOString().slice(0,10);
 const dismissed="tidefolio.welcome.v3.dismissed."+day;
 useEffect(()=>{setVisible(!floating||sessionStorage.getItem(dismissed)!=="yes")},[floating,dismissed]);
 const [supported,setSupported]=useState(false),[enabled,setEnabled]=useState(true),[status,setStatus]=useState("");
 const enabledRef=useRef(enabled);enabledRef.current=enabled;
 const manual=useRef<()=>void>(()=>{});
 useEffect(()=>{setSupported("speechSynthesis" in window);if(!localStorage.getItem("tidefolio.greetingReset.v3")){localStorage.setItem("tidefolioSpeech","on");localStorage.setItem("tidefolio.greetingReset.v3","yes")}setEnabled(localStorage.tidefolioSpeech!=="off")},[]);
 useEffect(()=>{
 if(!supported||!visible)return;
 const synth=window.speechSynthesis;
 let started=false,disposed=false,utterance:SpeechSynthesisUtterance|null=null;
 const slot=new Date(Date.now()+28800000).toISOString().slice(0,10);
 const seen="tidefolio.greeted.v3."+slot;
 function speak(force=false){
 if(disposed||document.visibilityState!=="visible"||!force&&(!enabledRef.current||started||sessionStorage.getItem(seen)))return;
 
 started=true;
 const speech=new SpeechSynthesisUtterance(spokenScript(privateMode?undefined:name));
 utterance=speech;
 const chosen=synth.getVoices().filter(v=>voiceScore(v)>=0).sort((a,b)=>voiceScore(b)-voiceScore(a))[0];
 if(chosen)speech.voice=chosen;
 speech.lang=chosen?.lang||"en-US";speech.rate=.94;speech.pitch=1.08;speech.volume=.8;
 speech.onstart=()=>{if(disposed||utterance!==speech)return;sessionStorage.setItem(seen,"yes");setStatus("Speaking your welcome")};
 speech.onend=()=>{if(!disposed&&utterance===speech)setStatus("")};
 speech.onerror=()=>{if(disposed||utterance!==speech)return;started=false;setStatus("Click anywhere to hear your welcome")};
 synth.cancel();synth.resume();synth.speak(speech);
 }
 manual.current=()=>speak(true);
 const retry=()=>speak();
 const interaction=()=>{if(!synth.speaking&&!sessionStorage.getItem(seen))started=false;speak()};
 const fallback=setTimeout(()=>{if(!disposed&&!sessionStorage.getItem(seen)&&enabledRef.current){started=false;setStatus("Click anywhere to hear your welcome")}},2500);
 const timer=setTimeout(retry,700);
 synth.addEventListener("voiceschanged",retry);
 document.addEventListener("pointerdown",interaction);
 document.addEventListener("keydown",interaction);
 document.addEventListener("visibilitychange",retry);
 return()=>{disposed=true;clearTimeout(timer);clearTimeout(fallback);synth.removeEventListener("voiceschanged",retry);document.removeEventListener("pointerdown",interaction);document.removeEventListener("keydown",interaction);document.removeEventListener("visibilitychange",retry);if(utterance)synth.cancel();manual.current=()=>{}};
 },[name,privateMode,supported,visible]);
 if(!visible)return null;
 return <GreetingCard onPointerDown={e=>e.stopPropagation()} onKeyDown={e=>e.stopPropagation()} className={floating?"floating":""} role="region" aria-label="Welcome greeting">
 <div className="welcome-logo"><img src="/brand/tidefolio-mark.png" alt="" /></div>
 <div className="welcome-content"><span className="welcome-caption">WELCOME TO TIDEFOLIO</span>
 <h2>{greeting(privateMode?undefined:name)}</h2>
 <p>Take a breath and check in at your own pace.</p>
 {supported&&<div className="welcome-actions">
 <button type="button" className="welcome-play" onClick={()=>{localStorage.setItem("tidefolioSpeech","on");manual.current();setEnabled(true)}}><Volume fontSize="small"/> Play greeting</button>
 {enabled&&<button type="button" title="Mute greetings" aria-label="Mute greetings" onClick={()=>{localStorage.setItem("tidefolioSpeech","off");setEnabled(false);setStatus("");window.speechSynthesis.cancel()}}><Muted fontSize="small"/></button>}
 <small role="status">{status||(enabled?"Automatic voice greeting on":"Voice greetings muted")}</small>
 </div>}</div>
 {floating&&<button className="welcome-close" type="button" aria-label="Dismiss greeting" onPointerDown={e=>e.stopPropagation()} onKeyDown={e=>e.stopPropagation()} onClick={()=>{sessionStorage.setItem(dismissed,"yes");setVisible(false);if(supported)window.speechSynthesis.cancel()}}><Close fontSize="small"/></button>}
 </GreetingCard>;
}

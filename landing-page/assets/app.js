import {requestWaitlist} from "./waitlist-client.js";
"use strict";
const navToggle=document.querySelector(".mobile-toggle"),nav=document.getElementById("navigation");
function closeMenu(){nav.classList.remove("open");navToggle.setAttribute("aria-expanded","false");navToggle.setAttribute("aria-label","Open menu");}
navToggle.addEventListener("click",()=>{if(nav.classList.contains("open"))closeMenu();else{nav.classList.add("open");navToggle.setAttribute("aria-expanded","true");navToggle.setAttribute("aria-label","Close menu");}});
nav.querySelectorAll("a").forEach(a=>a.addEventListener("click",closeMenu));
document.addEventListener("keydown",e=>{if(e.key==="Escape"&&nav.classList.contains("open")){closeMenu();navToggle.focus();}});
document.querySelector(".hero-mic").addEventListener("click",()=>{document.getElementById("experience").scrollIntoView({behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth"});selectScenario("voice");});
if(!matchMedia("(prefers-reduced-motion: reduce)").matches&&"IntersectionObserver" in window){
 document.body.classList.add("motion-enabled");
 const observer=new IntersectionObserver(entries=>entries.forEach(entry=>{if(entry.isIntersecting){entry.target.classList.add("seen");observer.unobserve(entry.target);}}),{threshold:.07,rootMargin:"0px 0px 12px 0px"});
 document.querySelectorAll(".reveal").forEach(el=>observer.observe(el));
}
const sampleTasks=[{name:"Morning gym",time:"8:00 AM",status:"Personal · Reminder on"},{name:"Call Mum",time:"10:00 AM",status:"Personal · Reminder on"},{name:"Review project",time:"12:00 PM",status:"Work · Upcoming"}];
const demoContent=document.getElementById("demo-content"),agenda=document.getElementById("demo-agenda"),title=document.getElementById("demo-title");
let current="voice",tasks=[],step="start",channel=null,otherPerson="Alex",callMode="normal";
const voiceSample="Of course. What time should I remind you? I can put it on your schedule and call you when it is time.";
const reminderSample="Hi Alex. This is Acolyte. Your morning gym session is in five minutes. Are you ready to go?";
const cloneTasks=()=>sampleTasks.map(task=>({...task}));
function node(tag,className,text){const el=document.createElement(tag);if(className)el.className=className;if(text!==undefined)el.textContent=text;return el;}
function message(who,text){const el=node("div",who.startsWith("You")?"chat-user":"chat-ai"),label=node("span","chat-label",who);el.append(label,document.createTextNode(text));demoContent.append(el);}
function listReview(items,heading="Review the sample plan"){const el=node("div","demo-output");el.append(node("strong","",heading));items.forEach(task=>{const row=node("div","");row.append(node("span","",task.name),node("time","",task.time));el.append(row);});demoContent.append(el);}
function actions(items){const el=node("div","demo-actions");items.forEach(([label,action,primary])=>{const btn=node("button",primary?"primary":"",label);btn.type="button";btn.dataset.demoAction=action;el.append(btn);});demoContent.append(el);}
function drawAgenda(){agenda.replaceChildren();if(!tasks.length){agenda.append(node("div","agenda-empty","Your sample tasks will appear here automatically."));return;}tasks.forEach(t=>{const el=node("div","agenda-item");const circle=node("span",t.status==="Completed"?"task-circle checked":"task-circle",t.status==="Completed"?"✓":"");const text=node("div","");text.append(node("strong","",t.name),node("time","",t.time),node("small","",t.status));el.append(circle,text);agenda.append(el);});}
function stopSpeech(){if("speechSynthesis" in window)window.speechSynthesis.cancel();}
function demoTile(icon,heading,sub){const tile=node("div","demo-tile");const text=node("div","");text.append(node("strong","",heading),node("small","",sub));tile.append(node("span","mini-icon",icon),text);demoContent.append(tile);}
function saySample(text){const status=node("div","sample-voice-status","Playing a sample using your device's speech voice (not ElevenLabs).");status.setAttribute("role","status");const old=demoContent.querySelector(".sample-voice-status");if(old)old.remove();demoContent.append(status);if(!("speechSynthesis" in window)||!window.SpeechSynthesisUtterance){status.textContent="Speech playback is not supported here. Read the sample response above.";return;}try{stopSpeech();const speech=new SpeechSynthesisUtterance(text);speech.lang="en-US";speech.rate=.95;speech.onend=()=>{if(status.isConnected)status.textContent="Sample voice playback finished.";};speech.onerror=()=>{if(status.isConnected)status.textContent="Audio playback wasn't available. You can read the sample reply above.";};window.speechSynthesis.speak(speech);}catch{status.textContent="Audio playback wasn't available. You can read the sample reply above.";}}
function callPanel(person="Alex"){const el=node("div","demo-call real-iphone"),screen=node("div","device-screen demo-call-screen");const status=node("div","call-status");status.innerHTML='<span>9:55</span><span class="ios-indicators"><i></i><i></i><i></i></span>';screen.append(status,node("div","incoming-avatar","A"),node("small","",callMode==="inapp"?"Simulated in-app call":"Simulated incoming phone call"),node("strong","","Acolyte"),node("p","","Calling "+person+" · sample only"));const controls=node("div","demo-actions");const reject=node("button","reject","Decline");reject.type="button";reject.dataset.demoAction="decline-call";const accept=node("button","primary","Answer call");accept.type="button";accept.dataset.demoAction="answer-call";controls.append(reject,accept);screen.append(controls,node("span","home-indicator"));el.append(screen);demoContent.append(el);}
function voicePanel(){const panel=node("div","demo-mic-panel");const button=node("button","voice-orb");button.type="button";button.dataset.demoAction="voice-request";button.setAttribute("aria-label","Try a sample voice conversation");const bars=node("div","sound-bars");for(let i=0;i<5;i++)bars.append(node("i",""));button.append(bars);panel.append(button,node("strong","","Talk to Acolyte"),node("p","","Tap to try a scripted voice request"),node("small","","Preview only · microphone not accessed"));demoContent.append(panel);}
const automations={
 whatsapp:{label:"WhatsApp reminder",prompt:"Remind me on WhatsApp at 5 PM to send my client update.",reply:"I’ll prepare a reminder to your connected WhatsApp at 5 PM. Confirm the channel and time.",fields:[["Channel","WhatsApp · connected account (sample)"],["Time","5:00 PM local time"],["Message","Send your client update"]],outcome:"Sample WhatsApp reminder scheduled. No message was sent."},
 email:{label:"Gmail email",prompt:"Email me a summary of tomorrow's plan at 8 AM.",reply:"I’ll prepare an email to your connected address. Review the subject, time and destination first.",fields:[["Channel","Gmail · own address (sample)"],["Time","8:00 AM tomorrow"],["Subject","Your plan for tomorrow"]],outcome:"Sample email reminder prepared. No email was sent."},
 calendar:{label:"Calendar event",prompt:"Schedule a meeting with Maya for Friday at 2 PM.",reply:"I found the details in your request. Confirm the day, time and event before I add it to your calendar.",fields:[["Calendar","Connected Google Calendar (sample)"],["Event","Meeting with Maya"],["When","Friday, 2:00–2:30 PM local time"]],outcome:"Sample calendar event added. No actual calendar was changed."},
 meet:{label:"Google Meet",prompt:"Create a Google Meet for my meeting with Maya on Friday at 2 PM.",reply:"I’ll prepare a calendar event with a Google Meet conference. Review the attendee and time, then decide whether to create it. Invitations are a separate approval.",fields:[["Event","Meeting with Maya"],["When","Friday, 2:00–2:30 PM local time"],["Conference","Sample Google Meet link (not live)"],["Invite","Maya · sample attendee; do not send"]],outcome:"Sample event and Meet conference link prepared. No real link, calendar event or invitation was created."}
};
function render(){demoContent.replaceChildren();drawAgenda();
 if(current==="voice"){title.textContent="Talk to Acolyte";demoTile("≋","Two-way conversation","Read the sample or play a device-generated reply.");
  if(step==="start"){message("Acolyte","Hi Alex, what would you like help with today?");voicePanel();}
  else{message("You · sample spoken input","Remind me to call my client.");message("Acolyte · sample spoken reply",voiceSample);actions([["Play sample reply","play-voice",true],["Continue to planning","goto-plan"],["Reset","reset"]]);}
 }else if(current==="plan"){title.textContent="Plan my day";message("You · sample voice","Today, gym at 8, call Mum at 10, and review my project at noon.");message("Acolyte","All set. I’ve added those three tasks to your sample day.");listReview(tasks,"✓ Three sample tasks created");
  message("Acolyte","Would you like me to schedule a call to Mum at 10, or leave her a message on your behalf?");
  actions([["Schedule a call to Mum","call-mum",true],["Just remind me","goto-remind"],["Change my plans","goto-change"]]);
 }else if(current==="change"){title.textContent="Change my plans";message("You · sample voice","Move my project review to 2 PM. Keep the rest of my day.");message("Acolyte","Done. I’ve moved the project review to 2 PM and kept your other tasks as they were.");listReview([{name:"Project review — before",time:"12:00 PM"},{name:"Project review — updated",time:"2:00 PM"}],"✓ Plans updated");actions([["Try a reminder call","goto-remind",true],["Reset","reset"]]);
 }else if(current==="remind"||current==="other"){const other=current==="other";const mum=otherPerson==="Mum";title.textContent=other?"Call someone else":"AI calls me";message("You",other?(mum?"Call Mum at 10 and tell her I’ll check in later today.":"Call Alex at 5 PM to remind him about our meeting."):"Call my normal phone at 7:55 AM to remind me to go to the gym.");message("Acolyte",other?"I can prepare that call. Confirm the recipient, message, time and their permission before any real call.":"I’ve prepared a sample phone-call reminder for 7:55 AM. Explore what happens when the call arrives.");demoTile("☎",other?("Call "+otherPerson+" at "+(mum?"10 AM":"5 PM")+" · sample"):"Call Alex at 7:55 AM · sample",other?"Fictional recipient · no phone number collected":"Normal phone-call experience · no number collected");
  if(step==="start"){actions([[other?"Confirm sample call with permission":"Schedule sample call","schedule-call",true],...(!other?[["Preview in-app call","inapp-call"]]:[]),["Cancel","cancel-call"]]);}
  else if(step==="ringing"){message("Acolyte","At the scheduled time, the recipient would receive the sample call.");callPanel(other?otherPerson:"Alex");}
  else if(step==="answered"){message("Acolyte · sample call voice",other?(mum?"Hi Mum. Alex asked me to let you know they’ll check in later today.":"Hi Alex. I’m calling with a reminder about your meeting at 5 PM."):reminderSample);actions([["Play sample call voice","play-call",true],...(other?[["End sample call","end-call"]]:[["Mark done","done"],["Snooze 10 min","snooze"],["Dismiss","dismiss"]])]);}
  else if(step==="done"){message("Acolyte","Marked your sample gym task complete. Nice work.");actions([["Try again","reset"]]);}
  else if(step==="snoozed"){message("Acolyte","Sample reminder snoozed for 10 minutes, until 8:05 AM.");actions([["Try again","reset"]]);}
  else if(step==="dismissed"){message("Acolyte","Reminder dismissed. Your gym task remains on the sample list.");actions([["Try again","reset"]]);}
  else if(step==="declined"){message("Acolyte","Sample call declined. No actual call was placed and no task was changed.");actions([["Try again","reset"]]);}
  else if(step==="ended"){message("Acolyte","Sample conversation ended. No real person was contacted.");actions([["Try again","reset"]]);}
  else{message("Acolyte","Cancelled. No call was scheduled or made.");actions([["Try again","reset"]]);}
 }else if(current==="automation"){title.textContent="Connected apps";
  if(step==="start"){message("Acolyte","What would you like to connect or automate? Select an illustrative workflow.");const el=node("div","channel-switch");Object.entries(automations).forEach(([key,item])=>{const button=node("button","",item.label);button.type="button";button.dataset.demoAction="channel-"+key;el.append(button);});demoContent.append(el);}
  else{const item=automations[channel];message("You",item.prompt);message("Acolyte",item.reply);const el=node("div","demo-output");el.append(node("strong","","Review sample action"));item.fields.forEach(([label,value])=>{const row=node("div","channel-row");row.append(node("strong","",label),node("span","",value));el.append(row);});demoContent.append(el);
   if(step==="review"){actions([["Confirm sample action","confirm-automation",true],["Cancel","cancel-automation"]]);}
   else{message("Acolyte",step==="automation-confirmed"?item.outcome:"Cancelled. No external action was taken.");actions([["Try another automation","reset",true]]);}
  }
 }}
function setScenario(s,keepTasks=false){stopSpeech();current=s;step="start";channel=null;callMode="normal";if(!keepTasks)tasks=(s==="plan"||s==="change"||s==="remind")?cloneTasks():[];if(s==="change"){const task=tasks.find(t=>t.name==="Review project");if(task)task.time="2:00 PM";else{tasks=cloneTasks();tasks[2].time="2:00 PM";}}document.querySelectorAll(".scenario").forEach(btn=>{const active=btn.dataset.scenario===s;btn.classList.toggle("active",active);btn.setAttribute("aria-pressed",String(active));});render();}
function selectScenario(s){otherPerson="Alex";setScenario(s);}
document.querySelectorAll(".scenario").forEach(btn=>btn.addEventListener("click",()=>selectScenario(btn.dataset.scenario)));
document.querySelectorAll(".demo-jump").forEach(btn=>btn.addEventListener("click",()=>{selectScenario(btn.dataset.target);document.getElementById("experience").scrollIntoView({behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth"});}));
document.getElementById("reset-demo").addEventListener("click",()=>selectScenario(current));
demoContent.addEventListener("click",event=>{const action=event.target.closest("button[data-demo-action]")?.dataset.demoAction;if(!action)return;if(action==="reset"){selectScenario(current);return;}if(action==="goto-remind"){setScenario("remind",true);return;}if(action==="goto-plan"){selectScenario("plan");return;}if(action==="goto-change"){setScenario("change",true);return;}if(action==="call-mum"){otherPerson="Mum";setScenario("other",true);return;}if(action==="play-voice"){saySample(voiceSample);return;}if(action==="play-call"){saySample(current==="other"?(otherPerson==="Mum"?"Hi Mum. Alex asked me to let you know they’ll check in later today.":"Hi Alex. I’m calling with a reminder about your meeting at 5 PM."):reminderSample);return;}stopSpeech();if(action.startsWith("channel-")){channel=action.slice(8);if(!automations[channel])return;step="review";render();return;}
 switch(action){case"voice-request":step="request";break;case"schedule-call":callMode="normal";step="ringing";break;case"inapp-call":callMode="inapp";step="ringing";break;case"cancel-call":step="cancelled";break;case"answer-call":step="answered";break;case"decline-call":step="declined";break;case"end-call":step="ended";break;
 case"done":tasks[0].status="Completed";step="done";break;case"snooze":tasks[0].status="Snoozed · next reminder 8:05 AM";step="snoozed";break;case"dismiss":tasks[0].status="Reminder dismissed · task pending";step="dismissed";break;case"confirm-automation":step="automation-confirmed";break;case"cancel-automation":step="automation-cancelled";break;default:return;
 }render();});
selectScenario("voice");


const useCases={
 entrepreneur:["Keep client work moving.","Capture what matters during your workday and follow through without another checklist.","Remind me to follow up with my client at 3, then book time to finish the proposal.","I've set up a 3 PM follow-up and a proposal task for your afternoon.","Follow-up reminder + proposal task"],
 professional:["Take back your workday.","Protect your time for the work that matters.","Move my project review to 2 PM and remind me before my meeting.","Your project review is now at 2 PM. I've prepared a reminder before your meeting.","Calendar update + meeting reminder"],
 student:["Stay ahead of deadlines.","Turn a busy week of classes into a manageable plan.","I have a quiz on Friday. Remind me to revise for an hour every evening.","I've planned an hour of revision each evening leading up to Friday.","Daily revision reminders"],
 family:["Make room for the people you love.","Keep family routines and appointments in one place.","Remind me to pick up the kids at 4 and call Mum at 6.","Your pickup and call reminders are on the schedule.","School pickup + family call reminder"],
 fitness:["Show up for yourself.","Build a rhythm that helps you stay consistent.","Call me tomorrow at 7:55 before my 8 AM gym session.","I've prepared your gym reminder call for 7:55 AM tomorrow.","Sample phone-call reminder"],
 life:["Remember the little things.","Keep everyday obligations out of your head.","Remind me to buy groceries after work and email me my plan tomorrow.","I've added a grocery reminder and prepared your morning email.","Errand reminder + sample email"]
};
document.querySelectorAll(".use-select").forEach(button=>button.addEventListener("click",()=>{
 const data=useCases[button.dataset.use];if(!data)return;
 document.querySelectorAll(".use-select").forEach(el=>el.setAttribute("aria-pressed",String(el===button)));
 ["use-title","use-description","use-question","use-response","use-result"].forEach((id,i)=>document.getElementById(id).textContent=data[i]);
}));


// Click-triggered waitlist dialog; native dialog traps focus and supports Escape.
// Preview only. No network calls, storage or email sends.
const earlyDialog=document.getElementById("early-access-dialog");
const earlyForm=document.getElementById("early-dialog-form");
const earlyResult=document.getElementById("early-dialog-result");
let earlyTrigger=null;
document.querySelectorAll("[data-early-access]").forEach(trigger=>trigger.addEventListener("click",event=>{
 if(typeof earlyDialog.showModal!=="function")return; // anchor fallback to bottom form
 event.preventDefault();
 if(earlyDialog.open)return;
 earlyTrigger=trigger;
 earlyForm.reset();earlyResult.textContent="";
 earlyDialog.showModal();
 document.body.classList.add("early-modal-open");
 document.getElementById("early-dialog-email").focus({preventScroll:true});
}));
earlyDialog.querySelector(".early-close").addEventListener("click",()=>earlyDialog.close());
earlyDialog.addEventListener("click",event=>{
 if(event.target!==earlyDialog)return;
 const b=earlyDialog.getBoundingClientRect();
 if(event.clientX<b.left||event.clientX>b.right||event.clientY<b.top||event.clientY>b.bottom)earlyDialog.close();
});
earlyDialog.addEventListener("close",()=>{
 document.body.classList.remove("early-modal-open");
 earlyForm.reset();earlyResult.textContent="";
 if(earlyTrigger&&earlyTrigger.getClientRects().length)earlyTrigger.focus({preventScroll:true});
 else if(navToggle.getClientRects().length)navToggle.focus({preventScroll:true});
 earlyTrigger=null;
});
const waitlistApi = (import.meta.env.VITE_WAITLIST_API_URL || "").trim();
const bottomForm = document.getElementById("waitlist-form");
const bottomResult = document.getElementById("waitlist-result");

function showEnabledWaitlist(form) {
 if (!waitlistApi) return;
 form.querySelector(".form-note").textContent="We'll email you about Acolyte's launch. You can unsubscribe anytime.";
 form.querySelector("button[type=submit]").textContent="Join the waitlist";
}

async function submitWaitlist(event, form, result, source) {
 event.preventDefault();
 if (!form.reportValidity()) return;
 const button = form.querySelector("button[type=submit]");
 if (button.disabled) return;
 result.textContent="";
 if (!waitlistApi) {
   result.textContent="Preview complete! No email was captured or sent.";
   form.reset();
   return;
 }
 const payload={
   email:form.querySelector("input[type=email]").value.trim(),
   consent:form.querySelector("input[type=checkbox]").checked,
   source,
   website:form.querySelector("input[name=website]").value
 };
 const label=button.textContent;
 button.disabled=true;
 button.textContent="Joining…";
 try {
   const response=await requestWaitlist(waitlistApi,payload);
   if (!response.ok) {
     result.textContent=response.status===429?"Too many attempts. Please try again later.":"We couldn't complete your signup right now. Please try again.";
     return;
   }
   result.textContent="You're on the waitlist! We'll keep you posted.";
   form.reset();
 } catch {
   result.textContent="We couldn't connect. Please check your connection and try again.";
 } finally {
   button.disabled=false;
   button.textContent=label;
 }
}

showEnabledWaitlist(bottomForm);
showEnabledWaitlist(earlyForm);
bottomForm.addEventListener("submit",event=>submitWaitlist(event,bottomForm,bottomResult,"landing"));
earlyForm.addEventListener("submit",event=>submitWaitlist(event,earlyForm,earlyResult,"popup"));

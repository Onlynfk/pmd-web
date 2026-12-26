import React, { useEffect, useId, useRef, useState } from "react";
import TaskManager from "./TaskManager.jsx";

const paths = {
  overview: "M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z",
  activity: "M3 12h4l3-7 4 14 3-7h4",
  insights: "M4 19h16M7 15v-4m5 4V7m5 8V4",
  users: "M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2m20 0v-2a4 4 0 0 0-3-3.87M13 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0Zm9 0a4 4 0 0 1-3 3.87",
  plus: "M12 9v6m-3-3h6M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0Z",
  tasks: "M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01",
  clock: "M12 6v6l4 2M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0Z",
  arrow: "m9 18 6-6-6-6",
  logout: "M14 4h4a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-4m-3-12 4 4-4 4m4-4H3",
  search: "m21 21-4.3-4.3M19 11a8 8 0 1 1-16 0 8 8 0 0 1 16 0Z",
};
export function Icon({ name, size=18 }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={paths[name]}/></svg>;
}

export function Brand() {
  return <span className="brand"><span className="mark" aria-hidden="true"><svg width="30" height="30" viewBox="0 0 32 32" fill="none"><path d="M16 1l15 15-15 15L1 16 16 1Z" fill="#854cf7"/><path d="M16 2v7m0 14v7M2 16h7m14 0h7" stroke="#fff" strokeWidth="1.25" opacity=".9"/><path d="m10.8 21 5.2-11 5.2 11m-8.9-3.7c1.9 0 2.2-1.2 3.4-1.2 1.1 0 1.5 1.2 3.6 1.2" stroke="#fff" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round"/></svg></span>Acolyte</span>;
}

const views = [["Overview","overview"],["Users","users"],["Tasks","tasks"],["Activity","activity"],["Insights","insights"]];

const statuses = [
  ["completed","Completed","#8950f7"],
  ["pending","Pending","#eeb400"],
  ["postponed","Postponed","#ff8733"],
  ["cancelled","Cancelled","#f0424c"],
];
const events = {
  signup:["New signup","users"], email_verified:["Email verified","plus"],
  session_started:["Session started","clock"], session_revoked:["Session revoked","logout"],
  task_created:["Task created","tasks"], task_deleted:["Task deleted","tasks"],
  conversation_started:["Conversation started","plus"], usage_charged:["Usage recorded","plus"],
  payment_recorded:["Payment recorded","plus"],
};
const number = new Intl.NumberFormat();
const date = new Intl.DateTimeFormat(undefined,{month:"short",day:"numeric",timeZone:"UTC"});
const dateTime = new Intl.DateTimeFormat(undefined,{month:"short",day:"numeric",year:"numeric",hour:"numeric",minute:"2-digit",timeZone:"UTC"});
const title = value => (value || "").toLowerCase().split(/[_ -]/).filter(Boolean).map(word=>word[0].toUpperCase()+word.slice(1)).join(" ");
const fmt = value => value ? dateTime.format(new Date(value)) : "—";

function PeriodFilter({days,setDays}) {
  return <select className="pill-control" aria-label="Date range" value={days} onChange={event=>setDays(Number(event.target.value))}>
    <option value={7}>Last 7 days</option><option value={30}>Last 30 days</option><option value={90}>Last 90 days</option>
  </select>;
}
function Stat({name,value,detail,icon}) {
  return <article className="panel metric-card"><h2><span className="metric-icon" data-metric={icon}><Icon name={icon} size={17}/></span>{name}</h2><div className="metric-inset"><strong>{number.format(value)}</strong><span>{detail}</span></div></article>;
}
function BarChart({trend,series}) {
  const grad = useId();
  const group = trend.length > 35 ? 7 : 1;
  const bins = [];
  for(let i=0;i<trend.length;i+=group) {
    const block=trend.slice(i,i+group);
    bins.push({day:block[0].day,end:block.at(-1).day,value:block.reduce((sum,d)=>sum+d[series],0)});
  }
  const maximum=Math.max(1,...bins.map(d=>d.value));
  const magnitude = 10 ** Math.floor(Math.log10(maximum));
  const step = Math.max(1,Math.ceil(maximum/(4*magnitude))*magnitude);
  const top=step*4, width=700, height=244, edge=45, plotEnd=687, plotTop=12, plotBottom=207;
  const slot=(plotEnd-edge)/Math.max(bins.length,1), bar=Math.min(34,slot*.58);
  const labels=new Set(Array.from({length:Math.min(7,bins.length)},(_,i)=>Math.round(i*(bins.length-1)/Math.max(1,Math.min(7,bins.length)-1))));
  return <div className="bar-wrap"><svg className="bar-chart" viewBox={`0 0 ${width} ${height}`} role="img" aria-label={`${series==="tasks"?"Tasks created":"New signups"} by ${group===1?"day":"week"}, UTC`}>
    <defs><linearGradient id={grad} x2="0" y2="1"><stop offset="0%" stopColor="#ae86ff"/><stop offset="100%" stopColor="#854cf7"/></linearGradient></defs>
    {[0,1,2,3,4].map(i=>{const y=plotBottom-(plotBottom-plotTop)*i/4;return <g key={i}><line x1={edge} x2={plotEnd} y1={y} y2={y} stroke="#e2dfe8"/><text x={edge-10} y={y+4} textAnchor="end">{number.format(step*i)}</text></g>})}
    {bins.map((d,i)=>{const x=edge+(i+.5)*slot, h=(plotBottom-plotTop)*d.value/top;return <g key={d.day}>
      {d.value>0&&<rect className="chart-bar" x={x-bar/2} y={plotBottom-h} width={bar} height={h} rx={Math.min(4,bar/2,h/2)} fill={`url(#${grad})`} style={{animationDelay:Math.min(i*16,240)+"ms"}}>
        <title>{d.day===d.end?d.day:d.day+" to "+d.end}: {d.value}</title>
      </rect>}
      {labels.has(i)&&<text x={x} y={plotBottom+22} textAnchor="middle">{date.format(new Date(d.day+"T00:00:00Z"))}</text>}
    </g>})}
    {maximum===1&&!bins.some(d=>d.value>0)&&<text x={(edge+plotEnd)/2} y={115} textAnchor="middle" className="zero-label">No activity in this period</text>}
  </svg><div className="chart-key"><span className="dot" style={{background:"#8950f7"}}/>{series==="tasks"?"Tasks created":"New signups"}<span className="muted">· {group===1?"Daily":"Weekly buckets"} (UTC)</span></div></div>;
}
function Donut({metrics}) {
  const total=statuses.reduce((sum,[key])=>sum+metrics[key],0);
  let consumed=0;
  return <><div className="donut">
    <svg viewBox="0 0 220 220" role="img" aria-label={`Task status distribution, ${total} tasks`}>
      <circle cx="110" cy="110" r="80" fill="none" stroke="#f0edf7" strokeWidth="39"/>
      {statuses.map(([key,label,color])=>{
        const n=metrics[key], fraction=total?n/total*100:0, offset=consumed; consumed+=fraction;
        const gap=n===total||fraction<2?0:Math.min(1.1,fraction/4);
        return n>0&&<circle key={key} className="donut-segment" cx="110" cy="110" r="80" pathLength="100" transform="rotate(-90 110 110)" fill="none" stroke={color} strokeWidth="39" strokeDasharray={`${fraction-gap} ${100-fraction+gap}`} strokeDashoffset={-offset}><title>{label}: {n}</title></circle>;
      })}
    </svg><div className="donut-text"><strong>{number.format(total)}</strong><span>Total tasks</span></div></div>
    <div className="legend">{statuses.map(([key,label,color])=><span key={key}><i className="dot" style={{background:color}}/>{label}: <b>{number.format(metrics[key])}</b></span>)}</div></>;
}
function Badge({value}) {return <span className={"badge "+(value||"").toLowerCase().replaceAll(" ","-")}>{title(value)||"—"}</span>;}
function ActivityTable({items}) {
  if (!items.length) return <div className="empty">No recorded activity for this period.</div>;
  return <div className="table-scroll"><table><thead><tr><th>Activity</th><th>User</th><th>Time (UTC)</th></tr></thead><tbody>
    {items.map(item=>{const [label,icon]=events[item.event]||[title(item.event),"clock"];return <tr key={item.event+item.record_id}><td><span className="event-cell"><span className="event-icon"><Icon name={icon} size={15}/></span>{label}</span></td><td>{item.name||"—"}</td><td className="nowrap">{fmt(item.happened_at)}</td></tr>})}
  </tbody></table></div>;
}
function UserTable({items,onSelect}) {
  if (!items.length) return <div className="empty">No matching users.</div>;
  return <div className="table-scroll"><table><thead><tr><th>User</th><th>Account</th><th>Role</th><th>Plan</th><th>Tasks</th><th>Joined (UTC)</th><th>Last session (UTC)</th></tr></thead><tbody>
    {items.map(u=><tr key={u.id}><td><button type="button" className="person user-link" onClick={()=>onSelect(u)}><span className="initial">{(u.name||u.email)[0].toUpperCase()}</span><span><strong>{u.name||"Unnamed user"}</strong><small>{u.email}</small></span></button></td><td><Badge value={u.is_active===false?"Disabled":u.email_verified?"Verified":"Unverified"}/></td><td>{title(u.role)||"—"}</td><td>{u.plan||"—"}</td><td>{number.format(u.task_count)}</td><td className="nowrap">{fmt(u.created_at)}</td><td className="nowrap">{fmt(u.last_session)}</td></tr>)}
  </tbody></table></div>;
}
function TaskTable({items}) {
  if (!items.length) return <div className="empty">No matching tasks.</div>;
  return <div className="table-scroll"><table><thead><tr><th>Task</th><th>Owner</th><th>Created (UTC)</th><th>Scheduled for (UTC)</th><th>Priority</th><th>Reminder</th><th>Status</th></tr></thead><tbody>
    {items.map(t=><tr key={t.id}><td><a className="task-title-link" href={taskHref(t.id)}>{t.name}</a>{t.recurring&&<small>Recurring</small>}</td><td>{t.owner||"—"}</td><td className="nowrap">{fmt(t.created_at)}</td><td className="nowrap">{fmt(t.scheduled_for)}</td><td><Badge value={t.priority}/></td><td>{title(t.reminder_option)||"—"}</td><td><Badge value={t.status}/></td></tr>)}
  </tbody></table></div>;
}
const taskHref = id => "#/tasks/" + encodeURIComponent(id);
function readScreen() {
  const hash = window.location.hash;
  const detail = hash.match(/^#\/tasks\/([0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12})\/?$/i);
  if (detail) return {view:"Tasks",taskId:detail[1]};
  const view = views.find(([name]) => "#/"+name.toLowerCase() === hash)?.[0] ||
    (hash.startsWith("#/tasks/") ? "Tasks" : "Overview");
  return {view,taskId:null};
}

function TaskDetail({taskId, request, onAction, onUnauthorized, revision}) {
  const [task,setTask]=useState(null), [failure,setFailure]=useState(null), [attempt,setAttempt]=useState(0);
  useEffect(()=>{
    let active=true;
    setFailure(null);
    request("/api/admin/tasks/"+encodeURIComponent(taskId)).then(data=>{if(active)setTask(data)}).catch(error=>{
      if(!active)return;
      if([401,403].includes(error.status))onUnauthorized();
      else {setTask(null);setFailure(error.status===404?"missing":"unavailable");}
    });
    return()=>{active=false;};
  },[taskId,revision,attempt]);
  return <>
    <div className="task-detail-heading">
      <a className="pill-control task-back" href="#/tasks"><Icon name="arrow" size={14}/>All tasks</a>
      <div className="view-title"><p className="eyebrow">Acolyte admin · Tasks</p><h1>{task?.name || "Task details"}</h1></div>
      {task&&<div className="task-detail-actions">
        <button type="button" className="pill-control task-remove" onClick={()=>onAction({mode:"delete",task})}>Delete task</button>
        <button type="button" className="pill-control task-primary" onClick={()=>onAction({mode:"edit",task})}>Edit task</button>
      </div>}
    </div>
    {!task&&!failure&&<div className="panel loading" role="status">Loading task…</div>}
    {failure&&<article className="panel table-panel">
      <p role="alert">{failure==="missing"?"This task was deleted or doesn’t exist.":"Couldn’t load this task."}</p>
      {failure!=="missing"&&<button type="button" className="pill-control" onClick={()=>setAttempt(n=>n+1)}>Try again</button>}
    </article>}
    {task&&<div className="task-detail-grid">
      <article className="panel table-panel">
        <div className="panel-heading"><h2>Task details</h2><Badge value={task.status}/></div>
        <dl className="task-detail-list">
          <div><dt>Owner</dt><dd>{task.owner || "—"}</dd></div>
          <div><dt>Scheduled for (UTC)</dt><dd>{fmt(task.scheduled_for)}</dd></div>
          <div><dt>Priority</dt><dd><Badge value={task.priority}/></dd></div>
          <div><dt>Repeat</dt><dd>{task.recurring ? "Recurring" : "One-time"}</dd></div>
          <div><dt>Created (UTC)</dt><dd>{fmt(task.created_at)}</dd></div>
          <div><dt>Last updated (UTC)</dt><dd>{fmt(task.updated_at)}</dd></div>
        </dl>
      </article>
      <article className="panel table-panel">
        <div className="panel-heading"><div><h2>Reminder</h2><p>Current task settings</p></div></div>
        <dl className="task-detail-list">
          <div><dt>Method</dt><dd>{reminderLabel(task.reminder_option)||"—"}</dd></div>
          <div><dt>Lead time</dt><dd>{task.reminder_offset == null ? "—" : number.format(task.reminder_offset)+" min before"}</dd></div>
        </dl>
      </article>
    </div>}
  </>;
}

export default function Dashboard({request,onSignOut,onUnauthorized,signOutBusy,signOutError}) {
  const [{view,taskId},setScreen]=useState(readScreen);
  const screenRef=useRef({view,taskId});
  const [days,setDays]=useState(30), [series,setSeries]=useState("tasks");
  const [search,setSearch]=useState(""), [applied,setApplied]=useState(""), [status,setStatus]=useState(""), [priority,setPriority]=useState(""), [reminder,setReminder]=useState(""), [page,setPage]=useState(1);
  const [selectedUser,setSelectedUser]=useState(null);
  const [taskAction,setTaskAction]=useState(null), [taskNotice,setTaskNotice]=useState("");
  const [response,setResponse]=useState(null), [failure,setFailure]=useState(""), [retry,setRetry]=useState(0);
  const route=taskId?null:view==="Overview"?`dashboard?days=${days}`:view==="Activity"?`activity?days=${days}&page=${page}`:view==="Insights"?`insights?days=${days}`:
    (view==="Users"?"users":"tasks")+"?"+new URLSearchParams({search:applied,page,...(view==="Tasks"?{status,priority,reminder}:{})});
  useEffect(()=>{
    let active=true;
    setFailure("");
    if(!route)return;
    request("/api/admin/"+route).then(data=>{if(active)setResponse({route,data})}).catch(error=>{
      if(!active)return;
      if([401,403].includes(error.status))onUnauthorized();
      else {setResponse(null);setFailure("Couldn’t load this view. Check the backend and try again.");}
    });
    return()=>{active=false;};
  },[route,retry]);
  const data=response?.route===route?response.data:null;
  function syncScreen() {
    const next=readScreen(), previous=screenRef.current;
    if(next.view===previous.view && next.taskId===previous.taskId)return;
    screenRef.current=next;
    setScreen(next);setTaskAction(null);setTaskNotice("");
    if(next.view!==previous.view){
      setSelectedUser(null);setSearch("");setApplied("");setStatus("");setPriority("");setReminder("");setPage(1);setResponse(null);
    }
    window.scrollTo(0,0);
  }
  useEffect(()=>{
    window.addEventListener("popstate",syncScreen);
    window.addEventListener("hashchange",syncScreen);
    return()=>{
      window.removeEventListener("popstate",syncScreen);
      window.removeEventListener("hashchange",syncScreen);
    };
  },[]);
  function navigate(next, replace=false) {
    if(next===view&&!taskId)return;
    history[replace?"replaceState":"pushState"](null,"","#/"+next.toLowerCase());
    syncScreen();
  }
  function range(next) {if(next!==days){setDays(next);setPage(1);}}
  function submitSearch(event){event.preventDefault();setApplied(search.trim());setPage(1);}
  function taskSaved(mode) {
    setTaskAction(null);
    if(mode==="delete"&&taskId)navigate("Tasks",true);
    setTaskNotice({create:"Task created.",edit:"Task updated.",delete:"Task deleted."}[mode]);
    if(mode==="create"){setApplied("");setSearch("");setStatus("");setPriority("");setReminder("");setPage(1);}
    if(mode==="delete"&&page>1&&response?.data?.items?.length===1)setPage(page-1);
    setResponse(null);setRetry(value=>value+1);
  }
  return <main className="dash-wrap">
    <header className="dash-header"><Brand/><nav className="main-nav" aria-label="Dashboard views">
      {views.map(([name,icon])=><button key={name} type="button" aria-current={view===name?"page":undefined} onClick={()=>navigate(name)}><Icon name={icon} size={15}/><span>{name}</span></button>)}
    </nav><button className="signout" onClick={onSignOut} disabled={signOutBusy}><Icon name="logout" size={16}/><span>Sign out</span></button></header>
    {taskId ? <section className="dash-content">
      {(taskNotice||signOutError)&&<div className={signOutError?"error":"task-notice"} role={signOutError?"alert":"status"}>{signOutError||taskNotice}</div>}
      <TaskDetail key={taskId} taskId={taskId} request={request} onUnauthorized={onUnauthorized} revision={retry}
        onAction={action=>{setTaskNotice("");setTaskAction(action);}}/>
    </section> : <section className="dash-content" aria-busy={!data&&!failure}>
      <div className="page-heading"><div key={view} className="view-title"><p className="eyebrow">Acolyte admin</p><h1>{view}</h1></div>{["Overview","Activity","Insights"].includes(view)&&<PeriodFilter days={days} setDays={range}/>}
        {view==="Tasks"&&<button type="button" className="pill-control task-primary task-new" onClick={()=>{setTaskNotice("");setTaskAction({mode:"create"});}}><Icon name="plus" size={16}/>New task</button>}
      </div>
      {view==="Tasks"&&taskNotice&&<div className="task-notice" role="status">{taskNotice}</div>}
      {(signOutError||failure)&&<div className="error" role="alert">{signOutError||failure}{failure&&<button className="secondary" onClick={()=>setRetry(retry+1)}>Retry</button>}</div>}
      {!data&&!failure&&<div className="panel loading" role="status"><span className="loading-ring" aria-hidden="true"/>Loading {view.toLowerCase()}…</div>}
      {view==="Overview"&&data&&<>
        <div className="metrics-grid">
          <Stat name="Total users" value={data.metrics.users} detail="All non-deleted accounts" icon="users"/>
          <Stat name="New signups" value={data.metrics.signups} detail={`Last ${days} days · UTC`} icon="plus"/>
          <Stat name="Total tasks" value={data.metrics.tasks} detail="All non-deleted tasks" icon="tasks"/>
          <Stat name="Overdue tasks" value={data.metrics.overdue} detail="Pending and past scheduled time" icon="clock"/>
        </div>
        <div className="charts-grid">
          <article className="panel chart-panel"><div className="panel-heading"><div><h2>Activity over time</h2><p>Based on the selected date range</p></div><select value={series} onChange={e=>setSeries(e.target.value)} aria-label="Chart metric" className="pill-control"><option value="tasks">Tasks created</option><option value="signups">New signups</option></select></div><BarChart key={series+days} series={series} trend={data.trend}/></article>
          <article className="panel chart-panel status-panel"><div className="panel-heading"><div><h2>Task status distribution</h2><p>All non-deleted tasks</p></div></div><Donut key={days} metrics={data.metrics}/></article>
        </div>
        <OverviewActivation days={days} request={request} onOpen={()=>navigate("Insights")}/>
        <article className="panel table-panel"><div className="panel-heading"><h2>Recent activity</h2><button className="pill-control link-button" onClick={()=>navigate("Activity")}>View activity <Icon name="arrow" size={14}/></button></div><ActivityTable items={data.recent}/></article>
      </>}
      {view==="Insights"&&data&&<InsightsView data={data}/>}
      {view==="Users"&&selectedUser&&<UserDetail key={selectedUser.id} user={selectedUser} request={request} onClose={()=>setSelectedUser(null)} onUnauthorized={onUnauthorized}/>}
      {(view==="Users"||view==="Tasks")&&<article className="panel table-panel">
        <div className="panel-heading"><h2>{view==="Users"?"User directory":"Task list"}</h2><form className="filters" onSubmit={submitSearch}>
          <label className="search-field"><Icon name="search" size={16}/><input aria-label={view==="Users"?"Search names or emails":"Search task titles"} placeholder={view==="Users"?"Name or email":"Task title"} maxLength={100} value={search} onChange={e=>setSearch(e.target.value)}/></label>
          <button type="submit" className="pill-control">Search</button>
          {view==="Tasks"&&<>
            <select className="pill-control" aria-label="Task status" value={status} onChange={e=>{setStatus(e.target.value);setPage(1)}}><option value="">All statuses</option>{statuses.map(([key,label])=><option key={key} value={key.toUpperCase()}>{label}</option>)}</select>
            <select className="pill-control" aria-label="Task priority" value={priority} onChange={e=>{setPriority(e.target.value);setPage(1)}}><option value="">All priorities</option>{["LOW","MEDIUM","HIGH","CRITICAL"].map(key=><option key={key} value={key}>{title(key)}</option>)}</select>
            <select className="pill-control" aria-label="Reminder method" value={reminder} onChange={e=>{setReminder(e.target.value);setPage(1)}}><option value="">All reminders</option><option value="inapp_call">In-app call</option><option value="phone_call">Phone call</option><option value="sms">SMS</option></select>
          </>}
        </form></div>
        {data&&(view==="Users"?<UserTable items={data.items} onSelect={setSelectedUser}/>:<TaskTable items={data.items}/>)}
        {data&&<Pagination page={page} setPage={setPage} hasNext={data.has_next}/>}
      </article>}
      {view==="Activity"&&data&&<article className="panel table-panel"><div className="panel-heading"><h2>Activity log</h2></div><ActivityTable items={data.items}/><Pagination page={page} setPage={setPage} hasNext={data.has_next}/></article>}
    </section>}
    {taskAction&&<TaskManager action={taskAction} request={request} onClose={()=>setTaskAction(null)} onSaved={taskSaved} onUnauthorized={onUnauthorized}/>}
  </main>;
}
function Pagination({page,setPage,hasNext}) {
  return <nav className="pagination" aria-label="Table pages"><button className="pill-control" disabled={page<=1} onClick={()=>setPage(page-1)}>Previous</button><span>Page {page}</span><button className="pill-control" disabled={!hasNext||page>=500} onClick={()=>setPage(page+1)}>Next</button></nav>;
}
function OverviewActivation({days,request,onOpen}) {
  const [activation,setActivation]=useState(null);
  useEffect(()=>{
    let active=true;
    setActivation(null);
    request("/api/admin/insights?days="+days)
      .then(data=>{if(active)setActivation(data.activation);})
      .catch(()=>{});
    return()=>{active=false;};
  },[days]);
  if(!activation)return null;
  return <button className="panel activation-link" onClick={onOpen}>
    <span className="event-icon"><Icon name="plus" size={17}/></span>
    <span><strong>First-task activation</strong><small>{number.format(activation.created)} of {number.format(activation.signed_up)} signups in the last {days} days are verified and have created a task.</small></span>
    <b>{formatPercent(activation.created,activation.signed_up)}</b><Icon name="arrow" size={16}/>
  </button>;
}

function formatPercent(count,total) {
  return total ? new Intl.NumberFormat(undefined,{style:"percent",maximumFractionDigits:1}).format(count/total) : "—";
}
function reminderLabel(method) {
  return ({inapp_call:"In-app call",in_app_call:"In-app call",in_app_calls:"In-app call",phone_call:"Phone call",sms:"SMS",push:"Push notification",unspecified:"Not specified"})[method] || title(method);
}

function InsightsView({data}) {
  const stages=[["Signed up","signed_up"],["Verified email","verified"],["Created a task","created"],["Completed a task","completed"]];
  const a=data.activation, u=data.assistant, reminders=data.reminders;
  const today=reminders.reduce((sum,r)=>sum+r.today,0);
  const week=reminders.reduce((sum,r)=>sum+r.this_week,0);
  return <>
    <div className="charts-grid insights-grid">
      <article className="panel chart-panel">
        <div className="panel-heading"><div><h2>Signup funnel</h2><p>Current progress for accounts created in the last {data.days} days (UTC).</p></div><span className="badge verified">{formatPercent(a.created,a.signed_up)} first-task activation</span></div>
        <ol className="funnel">
          {stages.map(([label,key],i)=><li key={key}>
            <div><strong>{label}</strong><span>{number.format(a[key])} <small>{formatPercent(a[key],a.signed_up)}</small></span></div>
            <div className="funnel-track" aria-hidden="true"><span style={{width:(a.signed_up?100*a[key]/a.signed_up:0)+"%"}}/></div>
            {i>0&&<small>{number.format(a[stages[i-1][1]]-a[key])} fewer than the previous stage</small>}
          </li>)}
        </ol>
        {a.signed_up===0&&<p className="muted small-text">No signups in this period.</p>}
      </article>
      <article className="panel chart-panel">
        <div className="panel-heading"><div><h2>Assistant usage</h2><p>Last {data.days} days (UTC) · counts only</p></div></div>
        <dl className="detail-grid">
          {[["Users who chatted",u.chat_users],["Conversations started",u.conversations],["Messages recorded",u.messages],["Credits charged",u.credits]].map(([label,value])=><div key={label}><dt>{label}</dt><dd>{number.format(value)}</dd></div>)}
        </dl>
      </article>
    </div>
    <article className="panel table-panel">
      <div className="panel-heading"><div><h2>Upcoming reminders</h2><p>Pending tasks with a future time. Scheduled, not delivered. Calendar week is Monday–Sunday (UTC).</p></div></div>
      <div className="reminder-totals"><span><b>{number.format(today)}</b> remaining today</span><span><b>{number.format(week)}</b> remaining this week</span></div>
      {reminders.length? <div className="table-scroll"><table><thead><tr><th>Configured method</th><th>Remaining today</th><th>Remaining this week</th></tr></thead><tbody>{reminders.map(r=><tr key={r.method}><td>{reminderLabel(r.method)}</td><td>{number.format(r.today)}</td><td>{number.format(r.this_week)}</td></tr>)}</tbody></table></div> : <p className="empty">No upcoming reminders this week.</p>}
    </article>
  </>;
}

function UserDetail({user,request,onClose,onUnauthorized}) {
  const [data,setData]=useState(null), [failed,setFailed]=useState(false);
  useEffect(()=>{
    let active=true;
    request("/api/admin/users/"+encodeURIComponent(user.id)).then(value=>{if(active)setData(value);}).catch(error=>{
      if(active){if(error.status===401||error.status===403)onUnauthorized();else setFailed(true);}
    });
    return()=>{active=false;};
  },[user.id]);
  const account=data?.user, t=data?.tasks;
  return <article className="panel table-panel user-detail" aria-label="User details">
    <div className="panel-heading"><div><h2>{account?.name||user.name||"User details"}</h2><p>{account?.email||user.email}</p></div><button type="button" className="pill-control" onClick={onClose}>Close details</button></div>
    {failed&&<p className="error" role="alert">Couldn’t load this user. Close the panel and try again.</p>}
    {!data&&!failed&&<p className="loading" role="status">Loading user details…</p>}
    {data&&<>
      <dl className="detail-grid user-details-grid">
        {[["Total tasks",t.total],["Completed",t.completed],["Pending",t.pending],["Postponed",t.postponed],["Cancelled",t.cancelled],["Credits remaining",account.remaining_credits]].map(([label,value])=><div key={label}><dt>{label}</dt><dd>{value==null?"—":number.format(value)}</dd></div>)}
      </dl>
      <p className="account-meta"><strong>Plan:</strong> {account.plan||"—"} <strong>Last recorded session (UTC):</strong> {fmt(account.last_session)}</p>
      <div className="panel-heading"><div><h2>Recent activity</h2><p>Latest recorded events from the last 90 days</p></div></div>
      <ActivityTable items={data.recent}/>
    </>}
  </article>;
}

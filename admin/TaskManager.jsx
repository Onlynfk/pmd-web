import React, {useEffect, useId, useRef, useState} from "react";

const priorities = ["LOW", "MEDIUM", "HIGH", "CRITICAL"];
const statuses = ["PENDING", "COMPLETED", "POSTPONED", "CANCELLED"];
const methods = {inapp_call:"In-app call", phone_call:"Phone call", sms:"SMS"};
const label = value => value[0] + value.slice(1).toLowerCase();
const initial = {name:"", scheduled_for:"", priority:"MEDIUM", status:"PENDING", reminder_option:"inapp_call", reminder_offset:"10"};
const fromRecord = task => ({
  name:task.name, scheduled_for:new Date(task.scheduled_for).toISOString().slice(0,19),
  priority:task.priority, status:task.status, reminder_option:task.reminder_option,
  reminder_offset:String(task.reminder_offset),
});
const taskPath = id => "/api/admin/tasks/" + encodeURIComponent(id);

function OwnerPicker({request, value, onChange, disabled, onUnauthorized}) {
  const [input,setInput] = useState(""), [results,setResults] = useState(null);
  const [failed,setFailed] = useState(false), [query,setQuery] = useState(null);
  const [busy,setBusy] = useState(false);
  useEffect(() => {
    if (!query) return;
    let active = true;
    request("/api/admin/users?" + new URLSearchParams({search:query.term})).then(data => {
      if (active) setResults(data.items.filter(u => u.is_active === true));
    }).catch(error => {
      if (!active) return;
      if (error.status === 401) onUnauthorized();
      else setFailed(true);
    }).finally(() => {if (active) setBusy(false);});
    return () => { active = false; };
  }, [query]);
  function search() {
    if (!input.trim() || disabled) return;
    onChange(null); setResults(null); setFailed(false); setBusy(true);
    setQuery({term:input.trim()});
  }
  return <fieldset className="task-owner" disabled={disabled}>
    <legend>Task owner</legend>
    <div className="task-owner-search">
      <input aria-label="Find a task owner" value={input} maxLength={100} placeholder="Search by name or email" onChange={e=>setInput(e.target.value)}
        onKeyDown={e=>{if(e.key==="Enter"){e.preventDefault();search();}}}/>
      <button type="button" className="pill-control" disabled={!input.trim() || busy} onClick={search}>Find user</button>
    </div>
    {busy && <small role="status">Searching users…</small>}
    {failed && <small role="alert">Couldn’t search users. Try again.</small>}
    {results?.length === 0 && <small>No active accounts in these results. Try the full email address.</small>}
    {results?.length > 0 && <select aria-label="Task owner" required value={value?.id||""}
      onChange={e=>onChange(results.find(user=>user.id===e.target.value)||null)}>
      <option value="">Select a user</option>
      {results.map(user=><option key={user.id} value={user.id}>{user.name ? user.name+" · " : ""}{user.email}</option>)}
    </select>}
  </fieldset>;
}

export default function TaskManager({action,request,onClose,onSaved,onUnauthorized}) {
  const {mode,task}=action;
  const dialog=useRef(null), saving=useRef(false), heading=useId();
  const [form,setForm]=useState(mode==="create"?initial:null), [baseline,setBaseline]=useState(null);
  const [owner,setOwner]=useState(null), [error,setError]=useState(""), [busy,setBusy]=useState(false);
  useEffect(()=>{
    const node=dialog.current;
    node.showModal();
    return ()=>{ if(node.open) node.close(); };
  },[]);
  useEffect(()=>{
    if(mode!=="edit") return;
    let active=true;
    request(taskPath(task.id)).then(result=>{
      if(active){const values=fromRecord(result);setBaseline(values);setForm(values);}
    }).catch(failure=>{
      if(!active)return;
      if(failure.status===401) onUnauthorized();
      else setError(failure.message==="Request failed"?"Couldn’t load this task. Close the editor and try again.":failure.message);
    });
    return ()=>{active=false;};
  },[mode,task?.id]);
  const change = e => setForm({...form,[e.target.name]:e.target.value});
  async function submit(e) {
    e.preventDefault();
    if(saving.current) return;
    if(mode==="create"&&!owner){setError("Select a task owner first.");return;}
    saving.current=true;setBusy(true);setError("");
    try{
      if(mode==="delete") await request(taskPath(task.id),{method:"DELETE"});
      else {
        const body={};
        for(const [key,value] of Object.entries(form)){
          if(mode==="create" && key==="status")continue;
          if(mode==="edit" && value===baseline[key])continue;
          body[key]=key==="scheduled_for"?new Date(value+"Z").toISOString():key==="reminder_offset"?Number(value):key==="name"?value.trim():value;
        }
        if(mode==="create")body.owner_id=owner.id;
        if(mode==="edit"&&!Object.keys(body).length){onClose();return;}
        if(body.name!==undefined&&body.name.length<3){setError("Enter a title with at least three characters.");return;}
        await request(mode==="create"?"/api/admin/tasks":taskPath(task.id),{method:mode==="create"?"POST":"PATCH",body});
      }
      onSaved(mode);
    }catch(failure){
      if(failure.status===401){onUnauthorized();return;}
      setError(failure.message==="Request failed"?"Couldn’t save the change. Try again.":failure.message||"Couldn’t save the change. Try again.");
    }finally{saving.current=false;setBusy(false);}
  }
  const options=mode==="edit" && baseline?.status!=="PENDING" ? [baseline?.status] : statuses;
  return <dialog ref={dialog} className="task-dialog" aria-labelledby={heading} onCancel={e=>{e.preventDefault();if(!saving.current)onClose();}}>
    <form onSubmit={submit}>
      <div className="task-dialog-header"><div><p className="eyebrow">Task management</p><h2 id={heading}>{mode==="create"?"New task":mode==="edit"?"Edit task":"Delete task?"}</h2></div>
        <button type="button" className="pill-control" disabled={busy} onClick={onClose}>Close</button></div>
      {mode==="delete" ? <p className="task-delete-copy"><strong>{task.name}</strong> will be removed from the dashboard and the owner’s task list.</p> :
        form ? <div className="task-form-fields">
          {mode==="create" && <OwnerPicker request={request} value={owner} onChange={setOwner} disabled={busy} onUnauthorized={onUnauthorized}/>}
          <label>Task title<input name="name" required minLength={3} maxLength={200} value={form.name} onChange={change} disabled={busy}/></label>
          <label>Scheduled time (UTC)<input type="datetime-local" name="scheduled_for" required step="1" value={form.scheduled_for} onChange={change} disabled={busy}/></label>
          <div className="task-form-row">
            <label>Priority<select name="priority" value={form.priority} onChange={change} disabled={busy}>{priorities.map(value=><option key={value} value={value}>{label(value)}</option>)}</select></label>
            {mode==="edit" && <label>Status<select name="status" value={form.status} onChange={change} disabled={busy||options.length===1}>{options.filter(Boolean).map(value=><option key={value} value={value}>{label(value)}</option>)}</select></label>}
          </div>
          <div className="task-form-row">
            <label>Reminder method<select name="reminder_option" value={form.reminder_option} onChange={change} disabled={busy}>
              {!Object.hasOwn(methods,form.reminder_option) && <option value={form.reminder_option}>{form.reminder_option || "Not set"}</option>}
              {Object.entries(methods).map(([value,name])=><option key={value} value={value}>{name}</option>)}
            </select></label>
            <label>Minutes before<input name="reminder_offset" type="number" min="1" max="2147483647" step="1" required value={form.reminder_offset} onChange={change} disabled={busy}/></label>
          </div>
        </div> : !error && <p className="loading" role="status">Loading task…</p>}
      {error && <p className="error" role="alert">{error}</p>}
      <div className="task-dialog-actions"><button type="button" className="pill-control" disabled={busy} onClick={onClose}>Cancel</button>
        <button type="submit" className={"pill-control "+(mode==="delete"?"task-danger":"task-primary")}
          disabled={busy||(mode==="edit"&&!form)||(mode==="create"&&!owner)}>
          {busy?"Saving…":mode==="delete"?"Delete task":mode==="create"?"Create task":"Save changes"}
        </button></div>
    </form>
  </dialog>;
}

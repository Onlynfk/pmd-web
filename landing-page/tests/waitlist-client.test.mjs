import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {requestWaitlist} from "../assets/waitlist-client.js";

for (const source of ["popup", "landing"]) {
  test("posts consented " + source + " signup to the backend", async () => {
    const payload = {email:"sample@example.com",consent:true,source,website:""};
    const response = await requestWaitlist("https://api.acolytee.com/public/waitlist", payload, async (url,options)=>{
      assert.equal(url,"https://api.acolytee.com/public/waitlist");
      assert.equal(options.method,"POST");
      assert.equal(options.credentials,"omit");
      assert.equal(options.headers.Authorization,undefined);
      assert.deepEqual(JSON.parse(options.body),payload);
      return {ok:true,status:202};
    });
    assert.equal(response.status,202);
  });
}
test("both original form bindings and consent controls exist",()=>{
  const html=readFileSync(new URL("../index.html",import.meta.url),"utf8");
  assert.match(html,/id="waitlist-form"/);
  assert.match(html,/id="early-dialog-form"/);
  assert.equal((html.match(/type="checkbox" required/g)||[]).length,2);
  const js=readFileSync(new URL("../assets/app.js",import.meta.url),"utf8");
  assert.match(js,/submitWaitlist\(event,bottomForm,bottomResult,"landing"\)/);
  assert.match(js,/submitWaitlist\(event,earlyForm,earlyResult,"popup"\)/);
});
test("returns provider failure for UI to handle without claiming signup",async()=>{
  const response=await requestWaitlist("https://api.acolytee.com/public/waitlist",{},async()=>({ok:false,status:429}));
  assert.equal(response.ok,false);
});

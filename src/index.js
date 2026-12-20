
const CONFIG_KEY = "seller_config_v1";

const HTML = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>ProductFlow Dashboard</title>
<style>
*{box-sizing:border-box}
body{margin:0;background:#f3f5fa;color:#172033;font:15px Arial,sans-serif}
.layout{display:flex;min-height:100vh}
.sidebar{width:245px;background:#111827;color:white;padding:28px 20px}
.logo{font-size:24px;font-weight:bold}
.logo span{color:#818cf8}
.sidebar p{color:#aab3c2;font-size:13px;line-height:1.7;margin-top:30px}
main{width:100%;max-width:1100px;margin:auto;padding:32px}
header{display:flex;justify-content:space-between;align-items:center;gap:15px}
h1{font-size:27px;margin:0 0 8px}
h2{font-size:18px;margin:0 0 8px}
.sub{color:#718096;margin:0}
.card{background:white;border:1px solid #e3e8f0;border-radius:14px;padding:23px;margin:20px 0}
.field{margin:14px 0}
label{display:block;font-weight:bold;font-size:13px;margin-bottom:7px;color:#475569}
input,textarea{width:100%;padding:12px;border:1px solid #dce3ed;border-radius:8px;font:14px Arial}
textarea{min-height:95px;resize:vertical}
.grid{display:grid;grid-template-columns:1fr 1fr;gap:14px}
button{border:0;border-radius:8px;padding:12px 17px;background:#4f46e5;color:white;font-weight:bold;cursor:pointer}
button.secondary{background:#e9eafe;color:#3730a3}
button.danger{background:#fff0f0;color:#b42318}
button:disabled{opacity:.6;cursor:wait}
.product{border:1px solid #e2e8f0;border-radius:11px;padding:18px;margin:14px 0}
.status{padding:12px;background:#f1f5f9;border-radius:8px;margin-top:14px;white-space:pre-wrap}
.hidden{display:none}
.pill{background:#dcfce7;color:#166534;padding:8px 12px;border-radius:30px;font-size:12px}
@media(max-width:700px){.layout{display:block}.sidebar{width:100%;padding:18px}main{padding:16px}.grid{grid-template-columns:1fr}header{align-items:flex-start;flex-direction:column}}
</style>
</head>
<body>
<div class="layout">
<aside class="sidebar">
<div class="logo">Product<span>Flow.</span></div>
<p>EMAIL DELIVERY SYSTEM</p>
<p>Configure your products, order bumps and automated email delivery.</p>
<p>This dashboard runs inside your own Cloudflare Worker.</p>
</aside>
<main>
<header>
<div>
<h1>Product Email Setup</h1>
<p class="sub">Configure products and automated delivery emails.</p>
</div>
<span class="pill">Dashboard</span>
</header>

<section id="login" class="card">
<h2>Admin Login</h2>
<div class="field">
<label>Admin Password</label>
<input id="password" type="password" placeholder="Enter your admin password">
</div>
<button onclick="login()">Login</button>
<div id="loginStatus" class="status">Please login to continue.</div>
</section>

<section id="dashboard" class="hidden">
<div class="card">
<h2>Main Product</h2>
<p class="sub">Your primary product and its delivery email.</p>
<div class="grid">
<div class="field"><label>Product Name</label><input id="mainName"></div>
<div class="field"><label>Price (INR ₹)</label><input id="mainPrice" type="number" min="1" step="0.01"></div>
</div>
<div class="field"><label>Email Subject</label><input id="mainSubject"></div>
<div class="field"><label>Email Content</label><textarea id="mainBody"></textarea></div>
<div class="field"><label>Product Download URL</label><input id="mainUrl" type="url"></div>
</div>

<div class="card">
<h2>Order Bumps</h2>
<p class="sub">Add optional products purchased with the main product.</p>
<div id="bumps"></div>
<button class="secondary" onclick="addBump()">+ Add Bump</button>
</div>

<div class="card">
<h2>Save Settings</h2>
<p class="sub">Your settings will be stored permanently in your Cloudflare KV namespace.</p>
<button id="saveBtn" onclick="save()">Save Configuration</button>
<button class="secondary" onclick="load()">Reload Saved Data</button>
<div id="status" class="status">Ready.</div>
</div>
</section>
</main>
</div>

<script>
let adminPassword="";

function el(id){return document.getElementById(id)}

async function api(path,options={}){
 const headers=Object.assign({},options.headers||{},{
  "x-admin-password":adminPassword
 });
 return fetch(path,Object.assign({},options,{headers}));
}

async function login(){
 adminPassword=el("password").value;
 if(!adminPassword){el("loginStatus").textContent="Enter password.";return}
 try{
  const r=await api("/api/config");
  if(!r.ok)throw new Error("Login failed. Check password.");
  el("login").classList.add("hidden");
  el("dashboard").classList.remove("hidden");
  await load();
 }catch(e){el("loginStatus").textContent=e.message}
}

function addBump(item={}){
 const box=document.createElement("div");
 box.className="product bump";
 box.innerHTML=
 '<h2>Order Bump</h2>'+
 '<div class="grid">'+
 '<div class="field"><label>Product Name</label><input class="bName"></div>'+
 '<div class="field"><label>Price (INR ₹)</label><input class="bPrice" type="number" min="1" step="0.01"></div>'+
 '</div>'+
 '<div class="field"><label>Email Subject</label><input class="bSubject"></div>'+
 '<div class="field"><label>Email Content</label><textarea class="bBody"></textarea></div>'+
 '<div class="field"><label>Product Download URL</label><input class="bUrl" type="url"></div>'+
 '<button class="danger remove" type="button">Remove Product</button>';

 box.querySelector(".bName").value=item.name||"";
 box.querySelector(".bPrice").value=item.price??"";
 box.querySelector(".bSubject").value=item.subject||"";
 box.querySelector(".bBody").value=item.body||"";
 box.querySelector(".bUrl").value=item.url||"";
 box.querySelector(".remove").onclick=()=>box.remove();
 el("bumps").appendChild(box);
}

function readConfig(){
 const main={
  name:el("mainName").value.trim(),
  price:Number(el("mainPrice").value),
  subject:el("mainSubject").value.trim(),
  body:el("mainBody").value,
  url:el("mainUrl").value.trim()
 };
 const bumps=[...document.querySelectorAll(".bump")].map(box=>({
  name:box.querySelector(".bName").value.trim(),
  price:Number(box.querySelector(".bPrice").value),
  subject:box.querySelector(".bSubject").value.trim(),
  body:box.querySelector(".bBody").value,
  url:box.querySelector(".bUrl").value.trim()
 }));
 return {main,bumps};
}

function showConfig(c){
 const m=c.main||{};
 el("mainName").value=m.name||"";
 el("mainPrice").value=m.price??"";
 el("mainSubject").value=m.subject||"";
 el("mainBody").value=m.body||"";
 el("mainUrl").value=m.url||"";
 el("bumps").innerHTML="";
 (c.bumps||[]).forEach(addBump);
}

async function load(){
 el("status").textContent="Loading saved configuration...";
 try{
  const r=await api("/api/config");
  if(!r.ok)throw new Error(await r.text());
  const data=await r.json();
  showConfig(data.config||{main:{},bumps:[]});
  el("status").textContent="Saved configuration loaded.";
 }catch(e){el("status").textContent="Load failed: "+e.message}
}

async function save(){
 const c=readConfig();
 if(!c.main.name||!Number.isFinite(c.main.price)||c.main.price<=0||!c.main.url){
  el("status").textContent="Please enter Main Product name, valid price and download URL.";
  return;
 }
 if(c.bumps.some(b=>!b.name||!Number.isFinite(b.price)||b.price<=0||!b.url)){
  el("status").textContent="Complete every bump's name, price and download URL.";
  return;
 }
 el("saveBtn").disabled=true;
 el("status").textContent="Saving...";
 try{
  const r=await api("/api/config",{
   method:"POST",
   headers:{"content-type":"application/json"},
   body:JSON.stringify(c)
  });
  if(!r.ok)throw new Error(await r.text());
  el("status").textContent="Configuration saved successfully!";
 }catch(e){el("status").textContent="Save failed: "+e.message}
 finally{el("saveBtn").disabled=false}
}
</script>
</body>
</html>`;

function json(data,status=200){
 return new Response(JSON.stringify(data),{
  status,
  headers:{"content-type":"application/json"}
 });
}

async function validSignature(rawBody,signature,secret){
 if(!signature||!secret)return false;
 try{
  const key=await crypto.subtle.importKey(
   "raw",
   new TextEncoder().encode(secret),
   {name:"HMAC",hash:"SHA-256"},
   false,
   ["verify"]
  );
  if(!/^[a-f0-9]{64}$/i.test(signature))return false;
  const bytes=new Uint8Array(signature.match(/.{2}/g).map(x=>parseInt(x,16)));
  return await crypto.subtle.verify(
   "HMAC",key,bytes,new TextEncoder().encode(rawBody)
  );
 }catch(e){return false}
}

export default {
 async fetch(request,env){
  const url=new URL(request.url);

  if(request.method==="GET"&&url.pathname==="/"){
   return new Response(HTML,{
    headers:{"content-type":"text/html;charset=UTF-8"}
   });
  }

  if(url.pathname==="/api/config"){
   if(!env.ADMIN_PASSWORD||
      request.headers.get("x-admin-password")!==env.ADMIN_PASSWORD){
    return new Response("Unauthorized",{status:401});
   }

   if(request.method==="GET"){
    try{
     const saved=await env.PRODUCT_CONFIG.get(CONFIG_KEY);
     return json({config:saved?JSON.parse(saved):{main:{},bumps:[]}});
    }catch(e){return new Response("KV read failed",{status:500})}
   }

   if(request.method==="POST"){
    try{
     const c=await request.json();
     if(!c.main||!Array.isArray(c.bumps)||c.bumps.length>20){
      return new Response("Invalid configuration",{status:400});
     }
     await env.PRODUCT_CONFIG.put(CONFIG_KEY,JSON.stringify(c));
     return json({success:true});
    }catch(e){return new Response("KV save failed",{status:500})}
   }
   return new Response("Method not allowed",{status:405});
  }

  if(request.method==="POST"){
   const rawBody=await request.text();
   const signature=request.headers.get("x-razorpay-signature");
   const valid=await validSignature(
    rawBody,signature,env.RAZORPAY_WEBHOOK_SECRET
   );
   if(!valid)return new Response("Invalid signature",{status:401});

   try{
    const event=JSON.parse(rawBody);
    if(event.event!=="order.paid")return new Response("Event ignored",{status:200});

    const order=event.payload?.order?.entity||{};
    const payment=event.payload?.payment?.entity||{};

    if(order.status!=="paid"||payment.status!=="captured"||payment.currency!=="INR"){
     return new Response("Payment not captured",{status:200});
    }

    const email=payment.email||order.notes?.email;
    if(!email)return new Response("Customer email missing",{status:200});

    const saved=await env.PRODUCT_CONFIG.get(CONFIG_KEY);
    if(!saved)return new Response("Product configuration missing",{status:200});

    const config=JSON.parse(saved);
    if(!config.main||!Array.isArray(config.bumps))return new Response("Invalid saved configuration",{status:200});

    const products=[config.main,...config.bumps];
    if(products.length>20)return new Response("Too many products",{status:200});

    const paidRupees=payment.amount/100;
    const matches=[];

    // Main product must always be included in a valid purchase.
    // A matching total must identify exactly one product combination.
    const combinations=1<<(products.length-1);
    for(let mask=0;mask<combinations;mask++){
     let total=Number(products[0].price);
     const selected=[products[0]];
     for(let i=1;i<products.length;i++){
      if(mask&(1<<(i-1))){
       total+=Number(products[i].price);
       selected.push(products[i]);
      }
     }
     if(Math.round(total*100)===payment.amount)matches.push(selected);
    }

    if(matches.length!==1){
     console.log("No unique product combination for amount",payment.amount);
     return new Response("No unique product match",{status:200});
    }

    for(const product of matches[0]){
     const mail=await fetch("https://api.resend.com/emails",{
      method:"POST",
      headers:{
       "Authorization":"Bearer "+env.RESEND_API_KEY,
       "Content-Type":"application/json"
      },
      body:JSON.stringify({
       from:env.FROM_EMAIL,
       to:[email],
       subject:product.subject||"Your product is ready",
       text:(product.body||"Thank you for your purchase.")+
        "\n\nDownload your product:\n"+product.url
      })
     });
     if(!mail.ok){
      console.error("Resend failed:",await mail.text());
      return new Response("Email delivery failed",{status:500});
     }
    }

    return new Response("Product emails processed",{status:200});
   }catch(error){
    console.error("Webhook processing error:",error.message);
    return new Response("Webhook processing error",{status:500});
   }
  }

  return new Response("ProductFlow is running",{status:200});
 }
};
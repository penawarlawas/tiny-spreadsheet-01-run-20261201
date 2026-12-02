import{mkdirSync as md,readdirSync as ls,readFileSync as rd,writeFileSync as wr}from'node:fs'
const IN=process.env.MAKEFUN_INPUT_DIR??'/input',OUT=process.env.MAKEFUN_OUTPUT_DIR??'/output'
const TOK=/\s*(?:(\d+(?:\.\d+)?)|("(?:[^"]|"")*")|(\$?[A-Z]\$?[1-9]\d{0,2}(?::\$?[A-Z]\$?[1-9]\d{0,2})?)(?![A-Za-z0-9_.(])|([A-Za-z_][A-Za-z0-9_.]*)|(<>|<=|>=|[-+*/^&=<>%(),]))/y
const err=e=>({e}),V=err('#VALUE!'),D=err('#DIV/0!'),R=err('#REF!'),NA=err('#N/A'),N=err('#NUM!'),C=err('#CIRC!'),G=err('#NAME?')
const pos=s=>[s.charCodeAt()-64,+s.slice(1)],bad=x=>x?.e
function parse(src){
let ts=[],m,i=0
for(TOK.lastIndex=0;(m=TOK.exec(src));)ts.push(m)
const op=x=>ts[i]?.[5]==x
const bin=(next,ops)=>()=>{let a=next();while(ts[i]&&ops.includes(ts[i][5]))a=['b',ts[i++][5],a,next()];return a}
const prim=()=>{
let t=ts[i++]
if(t[1]!=null)return['l',+t[1]]
if(t[2])return['l',t[2].slice(1,-1).replaceAll('""','"')]
if(t[3]){let z=t[3].replaceAll('$','').split(':'),a=pos(z[0]),b=pos(z[1]??z[0]);return['r',Math.min(a[0],b[0]),Math.min(a[1],b[1]),Math.max(a[0],b[0]),Math.max(a[1],b[1]),z.length==1]}
if(t[4]){let w=t[4].toUpperCase(),a=[];if(!op('('))return w=='TRUE'?['l',!0]:w=='FALSE'?['l',!1]:['w'];for(i++;!op(')');){a.push(cmp());if(op(','))i++;else break}i++;return['f',w,a]}
let a=cmp();i++;return a
}
const un=()=>op('-')||op('+')?['u',ts[i++][5],un()]:prim()
const pct=()=>{let a=un();while(op('%'))i++,a=['p',a];return a}
const cmp=bin(bin(bin(bin(bin(pct,['^']),['*','/']),['+','-']),['&']),['=','<>','<','>','<=','>='])
return cmp()
}
const fl=Math.floor
const days=(y,m,d)=>{y-=m<=2;let e=fl(y/400),a=y-e*400;return e*146097+a*365+fl(a/4)-fl(a/100)+fl((153*(m+(m>2?-3:9))+2)/5)+d-1-719468}
const civil=z=>{z+=719468;let e=fl(z/146097),a=z-e*146097,y=fl((a-fl(a/1460)+fl(a/36524)-fl(a/146096))/365),d=a-(365*y+fl(y/4)-fl(y/100)),p=fl((5*d+2)/153),m=p+(p<10?3:-9);return[y+e*400+(m<=2),m,d-fl((153*p+2)/5)+1]}
const ep=days(1899,12,30)
function book(text){
let at=[],fs=[],ans=[]
for(let l of text.split('\n'))if(l){
let q=l.indexOf('\t'),ref=l.slice(0,q),s=l.slice(q+1),[c,r]=pos(ref),x={c,r}
if(s[0]=='=')x.a=parse(s.slice(1)),fs.push(x),ans.push(ref)
else x.v=s[0]=="'"?s.slice(1):s=='TRUE'?!0:s=='FALSE'?!1:/^-?\d+(\.\d+)?$/.test(s)?+s:s
at[r*32+c]=x
}
let dp=[],cc=[]
function refs(n,out){
if(n[0]=='r'){for(let x of fs)if(x.c>=n[1]&&x.c<=n[3]&&x.r>=n[2]&&x.r<=n[4]){let k=x.r*32+x.c;if(!out.includes(k))out.push(k)}}
else if(n[0]=='b')refs(n[2],out),refs(n[3],out)
else if(n[0]=='u'||n[0]=='p')refs(n[2]??n[1],out)
else if(n[0]=='f')for(let x of n[2])refs(x,out)
}
for(let x of fs)refs(x.a,dp[x.r*32+x.c]=[])
function cyc(s0,k0,v=[]){if(v[k0])return!1;v[k0]=1;for(let x of dp[k0])if(x==s0||cyc(s0,x,v))return!0;return!1}
for(let x of fs){let k=x.r*32+x.c;if(cyc(k,k))cc[k]=1}
const rect=n=>n[0]=='r'&&n
const all=q=>{let a=[];for(let r=q[2];r<=q[4];r++)for(let c=q[1];c<=q[3];c++)a.push(get(c,r));return a}
const get=(c,r)=>{let x=at[r*32+c];if(!x)return null;if(!x.a)return x.v;if(cc[r*32+c])return C;if(!('v'in x)){let v=ev(x.a);x.v=v===null?0:v}return x.v}
const num=v=>{if(typeof v=='number')return v;if(v===null)return 0;if(bad(v))return v;if(typeof v=='boolean')return+v;let m=/^\s*([+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?)\s*(%?)\s*$/.exec(v);return m?+m[1]/(m[2]?100:1):V}
const str=v=>typeof v=='string'?v:v===null?'':bad(v)?v:typeof v=='boolean'?(v?'TRUE':'FALSE'):v===0?'0':String(Number(v.toPrecision(15)))
const bool=v=>typeof v=='boolean'||bad(v)?v:v===null?!1:typeof v=='number'?v!=0:v.toUpperCase()=='TRUE'?!0:v.toUpperCase()=='FALSE'?!1:V
const rank=v=>typeof v=='number'?0:typeof v=='string'?1:2
function order(a,b){if(a===null||b===null){if(a===null&&b===null)return 0;if(a===null)a=typeof b=='number'?0:typeof b=='string'?'':!1;else b=typeof a=='number'?0:typeof a=='string'?'':!1}let x=rank(a),y=rank(b);if(x!=y)return x<y?-1:1;if(x==1)a=a.toLowerCase(),b=b.toLowerCase();else a=+a,b=+b;return a<b?-1:a>b?1:0}
const same=(a,b)=>a!==null&&b!==null&&!bad(a)&&!bad(b)&&rank(a)==rank(b)
const int=v=>bad(v)?v:Math.trunc(v),ar=(a,l,h=l)=>a.length>=l&&a.length<=h
const nums=a0=>{let z=[];for(let n of a0){let q=rect(n);if(q)for(let v of all(q)){if(bad(v))return v;if(typeof v=='number')z.push(v)}else{let v=num(ev(n));if(bad(v))return v;z.push(v)}}return z}
const find=(v,a,t)=>{let f=-1;for(let i=0;i<a.length;i++){let x=a[i];if(!same(x,v))continue;let o=order(x,v);if(!t){if(!o)return i}else if(t>0?o<=0:o>=0)f=i;else break}return f}
const fin=x=>Number.isFinite(x)?x:N
function side(a,h){if(!ar(a,1,2))return V;let t=str(ev(a[0]));if(bad(t))return t;let n=a.length>1?int(num(ev(a[1]))):1;if(bad(n))return n;if(n<0)return V;return h?t.slice(0,n):n?t.slice(-n):''}
function part(a,k){if(!ar(a,1))return V;let n=num(ev(a[0]));if(bad(n))return n;n=fl(n);return n<61||n>2958465?N:civil(n+ep)[k]}
function agg(a,k){let x=nums(a);if(bad(x))return x;if(k==1&&!x.length)return D;if(k==2||k==3){let z=x.length?x[0]:0;for(let v of x)if(k==2?v<z:v>z)z=v;return z}let s=0;for(let v of x)s+=v;return fin(k?s/x.length:s)}
const fn={
SUM:a=>agg(a,0),AVERAGE:a=>agg(a,1),MIN:a=>agg(a,2),MAX:a=>agg(a,3),
COUNT:a=>{let n=0;for(let x of a){let q=rect(x);if(q)n+=all(q).filter(v=>typeof v=='number').length;else{let v=ev(x);if(typeof v=='number'||typeof v=='boolean'||typeof v=='string'&&!bad(num(v)))n++}}return n},
IF:a=>{if(!ar(a,2,3))return V;let c=bool(ev(a[0]));return bad(c)?c:c?ev(a[1]):a.length>2?ev(a[2]):!1},
VLOOKUP:a=>{if(!ar(a,3,4))return V;let v=ev(a[0]);if(bad(v))return v;if(v===null)return NA;let q=rect(a[1]);if(!q)return V;let c=int(num(ev(a[2])));if(bad(c))return c;let z=a.length>3?bool(ev(a[3])):!0;if(bad(z))return z;if(c<1)return V;if(c>q[3]-q[1]+1)return R;let k=find(v,all(['r',q[1],q[2],q[1],q[4]]),z?1:0);return k<0?NA:get(q[1]+c-1,q[2]+k)},
INDEX:a=>{if(!ar(a,2,3))return V;let q=rect(a[0]);if(!q)return V;let r=int(num(ev(a[1]))),c=1;if(bad(r))return r;if(a.length>2){c=int(num(ev(a[2])));if(bad(c))return c}else if(q[2]==q[4]&&q[3]>q[1])c=r,r=1;return r<1||c<1?V:r>q[4]-q[2]+1||c>q[3]-q[1]+1?R:get(q[1]+c-1,q[2]+r-1)},
MATCH:a=>{if(!ar(a,2,3))return V;let v=ev(a[0]);if(bad(v))return v;if(v===null)return NA;let q=rect(a[1]);if(!q)return V;let t=1;if(a.length>2){t=int(num(ev(a[2])));if(bad(t))return t;t=Math.sign(t)}if(q[1]!=q[3]&&q[2]!=q[4])return NA;let k=find(v,all(q),t);return k<0?NA:k+1},
CONCAT:a=>{let s='';for(let n of a)for(let v of rect(n)?all(n):[ev(n)]){let t=str(v);if(bad(t))return t;s+=t}return s},
LEFT:a=>side(a,1),RIGHT:a=>side(a,0),LEN:a=>{if(!ar(a,1))return V;let x=str(ev(a[0]));return bad(x)?x:x.length},
DATE:a=>{if(!ar(a,3))return V;let p=[];for(let n of a){let x=int(num(ev(n)));if(bad(x))return x;p.push(x)}let[y,m,d]=p;if(y<1900||y>9999)return N;let z=y*12+m-1,yy=fl(z/12),s=days(yy,z-yy*12+1,1)+d-1-ep;return s<61||s>2958465?N:s},
YEAR:a=>part(a,0),MONTH:a=>part(a,1),DAY:a=>part(a,2)
}
function ev(n){
let k=n[0];if(k=='l')return n[1];if(k=='r')return n[5]?get(n[1],n[2]):V;if(k=='w')return G
if(k=='u'){let v=ev(n[2]);if(n[1]=='+')return v;v=num(v);return bad(v)?v:v===0?0:-v}
if(k=='p'){let v=num(ev(n[1]));return bad(v)?v:v/100}
if(k=='f'){let f=fn[n[1]];return f?f(n[2]):G}
let a=ev(n[2]);if(bad(a))return a;let b=ev(n[3]),o=n[1]
if(o=='&'){a=str(a);if(bad(a))return a;b=str(b);return bad(b)?b:a+b}
if('=<>'.includes(o[0])){if(bad(b))return b;let x=order(a,b);return o=='='?!x:o=='<>'?!!x:o=='<'?x<0:o=='>'?x>0:o=='<='?x<=0:x>=0}
a=num(a);if(bad(a))return a;b=num(b);if(bad(b))return b
if(o=='+')return fin(a+b);if(o=='-')return fin(a-b);if(o=='*')return fin(a*b);if(o=='/')return b===0?D:fin(a/b)
if(a===0&&b===0)return N;if(a===0&&b<0)return D;let x=Math.pow(a,b);return Number.isNaN(x)?N:fin(x)
}
const fmt=v=>bad(v)?v.e:typeof v=='boolean'?(v?'TRUE':'FALSE'):typeof v=='string'?JSON.stringify(v):String(v===0?0:v)
return ans.map(r=>r+'\t'+fmt(get(...pos(r)))+'\n').join('')
}
for(let id of ls(IN).sort()){
md(`${OUT}/${id}`,{recursive:!0})
wr(`${OUT}/${id}/values.txt`,book(rd(`${IN}/${id}/workbook.txt`,'utf8')))
}

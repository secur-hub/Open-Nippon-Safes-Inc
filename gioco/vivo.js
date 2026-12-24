/* Cio' che si muove da solo negli sfondi (acqua, fiamme, insegne, lava, pali dal taxi) e i grandi effetti (esplosione, spruzzi).
   Gli sfondi li disegna WebGL su una tela fra il fondo e i personaggi; i dati vengono da hd/vivo.js. */
(function () {
  'use strict';
  let D = window.VIVO || {}; const tela = document.getElementById('vivo');
  const RUMORE = `
float h1(vec2 p){ p=fract(p*vec2(127.1,311.7)); p+=dot(p,p+34.23); return fract(p.x*p.y); }
float no(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y); }
float fb(vec2 p){ float a=.5,s=0.; for(int i=0;i<4;i++){ s+=a*no(p); p=p*2.03+vec2(17.3,9.1); a*=.5; } return s; }`;
  const FS = `precision highp float;
uniform sampler2D fondo,mappa,luce; uniform vec4 box,vapore,getti[4],luci[6]; uniform vec3 anelli[4],tinte[6],chiaro; uniform vec2 dim,ha,sfera; uniform float t,k,lava,pali,insegna,pista,tubi,bulbi; uniform sampler2D volta,nubi; uniform vec3 aria[4]; uniform vec2 alto; 
#if BAR
uniform vec4 fari[6]; uniform vec3 faric[6],lamp[6],lampi[3]; uniform vec2 pozze[6];
#endif
uniform vec4 semaf[4],vento[8],lampade[20],vetri[2];
${RUMORE}
vec2 uvb(vec2 p){ return clamp((p-box.xy)/box.zw,.001,.999); }
vec3 quadro(vec2 p){ return texture2D(fondo,uvb(p)).rgb; }
vec4 sopra(vec4 a,vec4 b){ return b+a*(1.-b.a); }
void main(){
  vec2 p=vec2(gl_FragCoord.x,dim.y-gl_FragCoord.y)/k; vec4 o=vec4(0.); bool dentro=all(greaterThan(p,box.xy))&&all(lessThan(p,box.xy+box.zw));
#if CIELO
  /* cielo: due strati di nuvole che scorrono piano dietro a tutto, e ogni tanto uno stormo */
  if(p.y<alto.x){ float a=texture2D(volta,vec2(p.x/320.,p.y/alto.x)).r; if(a>.004){
    float v=clamp(p.y/alto.x,0.,.999)*3.; vec3 c=v<1.?mix(aria[0],aria[1],v):v<2.?mix(aria[1],aria[2],v-1.):mix(aria[2],aria[3],v-2.); c+=(fb(vec2(p.x*.035-t*.012,p.y*.16))-.47)*.10;
    vec3 om=mix(c,vec3(.60,.64,.74),.55),lu=mix(vec3(1.),aria[3]*1.12,alto.y); if(alto.y>.1) om=mix(c,vec3(.66,.56,.60),.6);
    vec4 n1=texture2D(nubi,vec2((p.x+t*.62+150.)/370.,p.y/52.+.02)),n2=texture2D(nubi,vec2((p.x+t*1.35)/600.,p.y/82.)); float g1=n1.g*step(p.y,51.)*.55,g2=n2.g*step(p.y,81.)*.96;
    c=mix(c,mix(om,lu,smoothstep(.55,1.,n1.r)),g1); c=mix(c,mix(om,lu,smoothstep(.55,1.,n2.r)),g2);
    float giro=floor(t/37.),u=fract(t/37.)*1.5; if(u<1.&&h1(vec2(giro,2.))>.25){ float ver=h1(vec2(giro,5.))<.5?-1.:1.,X=160.+ver*(u-.5)*370.,Y=9.+h1(vec2(giro,8.))*alto.x*.35+sin(u*9.)*2.;
      for(int i=0;i<5;i++){ float j=float(i),s=j<2.5?-j:j-2.; if(j>2.+3.*h1(vec2(giro,4.))) continue; vec2 b=vec2(X-ver*(abs(s)*6.5+sin(t*.7+j)*.8),Y+s*3.6+sin(t*.9+j*2.)*.6),d=(p-b)/(1.9+.35*h1(vec2(j,giro))); if(abs(d.x)>1.1||abs(d.y)>1.1) continue; float al=sin(t*7.5+j*1.9)*(.35+.65*smoothstep(.35,.6,no(vec2(t*.6,j)))),q=abs(d.x),yy=-al*(q*.95-.45*q*q)+.12*q; float w=smoothstep(.17,.07,abs(d.y-yy)/(1.25-q))*smoothstep(1.05,.9,q); w=max(w,smoothstep(.30,.14,length(d*vec2(.75,1.6)))); c=mix(c,vec3(.13,.15,.21),w*.82); } }
    o=vec4(c*a,a); } }
#endif
#if VENTO
  /* foglie, teli e sacchi mossi da una brezza a folate: il quadro si sposta di poco, sempre in modo diverso */
  if(dentro){ float F=0.; for(int i=0;i<VENTO;i++){ vec2 d=(p-vento[i].xy)/vento[i].zw; F=max(F,1.-dot(d,d)); }
    if(F>0.){ F=smoothstep(0.,.55,F); float raf=.25+1.1*smoothstep(.3,.75,no(vec2(t*.21-p.x*.012,4.))); vec2 w=vec2(no(vec2(p.x*.07-t*.75,p.y*.09))-.5,(no(vec2(p.x*.08+9.,p.y*.08+t*.6))-.5)*.6)*2.5+vec2(no(p*.55+vec2(-t*2.1,3.))-.5,no(p*.55+vec2(7.,t*1.8))-.5)*.75; w*=F*raf;
#if FOGLIE
      /* solo le foglie: tronchi e rami restano fermi, e una foglia non puo' mai trascinarsi dietro un pezzo di ramo */
      float m0=texture2D(luce,uvb(p)).b; w*=m0; w*=min(texture2D(luce,uvb(p+w)).b,texture2D(luce,uvb(p+w*.5)).b); o=sopra(o,vec4(quadro(p+w),1.)*smoothstep(0.,.12,F)*smoothstep(0.,.06,m0));
#else
      o=sopra(o,vec4(quadro(p+w),1.)*smoothstep(0.,.12,F));
#endif
    } }
#endif
#if ACQUA
  if(dentro){
    vec3 M=texture2D(mappa,uvb(p)).rgb; float a=smoothstep(.03,.4,M.r);
    if(a>.003){
      vec2 f=(M.gb-.5)*80.; f*=step(.7,length(f)); float q=smoothstep(.05,1.,M.r),v=lava>.5?.35:1.; vec2 g=vec2(p.x,p.y*(lava>.5?1.2:2.3)),fg=vec2(f.x,f.y*(lava>.5?1.2:2.3));
      vec2 on=vec2(no(g*.33-fg*t*.36+vec2(0.,t*.9*v)),no(g*.33-fg*t*.36+vec2(31.,-t*.8*v)))-.5; on+=.5*(vec2(no(g*.9-fg*t*.8+vec2(t*1.3*v,7.)),no(g*.9-fg*t*.8+vec2(3.,t*1.5*v)))-.5);
      float cerchi=0.; vec2 sp=vec2(0.);
      for(int i=0;i<ANELLI;i++){ vec2 d=(p-anelli[i].xy)*vec2(1.,2.5); float l=length(d); float c=sin(l*1.25-t*7.5)*exp(-l*.11)*smoothstep(0.,2.,l); cerchi+=c*anelli[i].z*.5; sp+=d/(l+.5)*c; }
      vec2 w=on*vec2(3.2,1.5)*q+sp*vec2(1.1,.5)*q; float a0=fract(t*.7*v),a1=fract(t*.7*v+.5),T=1.43/v; vec2 p0=p-f*(a0-.5)*T*v*.62*q+w,p1=p-f*(a1-.5)*T*v*.62*q+w; vec3 fermo=quadro(p+w*.5);
      float m0=smoothstep(.05,.3,texture2D(mappa,uvb(p0)).r),m1=smoothstep(.05,.3,texture2D(mappa,uvb(p1)).r); vec3 c=mix(mix(fermo,quadro(p0),m0),mix(fermo,quadro(p1),m1),abs(1.-2.*a0));
      vec2 r=g*.24-fg*t*.24+on*1.7; float rete=1.-abs(2.*no(r+vec2(t*.33*v,0.))-1.),rete2=1.-abs(2.*no(r*1.55+vec2(-t*.27*v,9.))-1.); float caus=pow(rete*rete2,lava>.5?3.:6.);
      c*=.84+.32*no(g*.07-fg*t*.09+vec2(t*.12,4.)); c+=chiaro*caus*(lava>.5?.75:.55)*q*(.35+dot(c,vec3(.5))); float punta=pow(max(0.,no(g*1.6-fg*t*1.5+vec2(t*2.4,t*1.1))-.62)*2.6,2.); if(lava<.5) c+=punta*q*.30*(.3+dot(c,vec3(.6)));
      c+=chiaro*max(0.,cerchi)*.30*q; c*=1.-max(0.,-cerchi)*.22*q; o=sopra(o,vec4(c*a,a));
    }
  }
#endif
#if GETTI
  for(int i=0;i<GETTI;i++){ vec4 g=getti[i]; bool filo=g.w<0.; g.w=abs(g.w); if(g.w<.1) continue; float y=(p.y-g.y)/(g.z-g.y); vec2 dp=(p-vec2(g.x,g.z))*vec2(1.,2.2); float l=length(dp),s0=float(i)*7.3;
    /* la portata non e' mai costante; un "filo" (tubo che perde) a tratti si riduce a gocce sparse, poi riprende */
    float por=filo?smoothstep(.34,.62,no(vec2(t*.42,s0+2.)))*(.55+.7*no(vec2(t*2.7,s0+5.))):.78+.44*no(vec2(t*.85,s0));
    if(y>-.02&&y<1.03&&por>.02){ float lar=g.w*por*(.75+.55*y)*(1.+.14*sin(p.y*1.7-t*19.)),x=(p.x-g.x+(filo?.10:.18)*sin(p.y*.9-t*13.)+(no(vec2(t*1.3,y*2.+s0))-.5)*.35*y)/lar,s=no(vec2(p.x*2.6/g.w+3.,p.y*.55-t*13.)),z=no(vec2(p.x*5./g.w,p.y*.9-t*19.)); float A=smoothstep(1.,.45,abs(x))*(.45+.5*s)*smoothstep(-.02,.06,y); vec3 c=mix(vec3(.55,.86,.88),vec3(1.),smoothstep(.45,.85,s*.6+z*.5)); o=sopra(o,vec4(c*A,A)); }
    float sch=smoothstep(4.6*g.w/1.5,0.,l)*(.35+.9*no(dp*1.5+vec2(t*5.,-t*7.)))*min(1.,por); sch*=smoothstep(-5.,0.,p.y-g.z+2.); if(sch>.01) o=sopra(o,vec4(vec3(.86,1.,.98)*sch,sch)*.75);
    if(filo){ for(int j=0;j<2;j++){ float q=t*(.83+float(j)*.37)+float(j)*.4,n=floor(q),u=fract(q)*1.7; if(h1(vec2(n,s0+float(j)))<.3||u>1.) continue; vec2 b=vec2(g.x+(h1(vec2(n,3.))-.5)*.7,mix(g.y,g.z,u*u)); float dr=smoothstep(.34,.12,length((p-b)*vec2(1.,.62))); o=sopra(o,vec4(vec3(.85,.96,1.)*dr,dr)*.9); } }
    float gr=filo?.45:1.; vec2 gc=vec2((p.x-g.x)*1.1,p.y-g.z+1.)/gr; for(int j=0;j<6;j++){ float q=t*(1.15+.21*h1(vec2(float(j),s0)))+float(j)*.37,n=floor(q),u=fract(q),e=(h1(vec2(n,float(j)+s0))-.5)*7.,v=3.6+3.4*h1(vec2(n+5.,float(j))); vec2 b=vec2(e*u,-v*u*1.35+v*1.7*u*u); float dr=smoothstep(.42,.1,length(gc-b))*(1.-u)*min(1.,por*1.3); o=sopra(o,vec4(vec3(.9,1.,1.)*dr,dr)*.8); } }
#endif
#if PALI
  /* strada vista all'indietro dal taxi: fuga in (160,99); z = 1 dove il guardrail e' a 144 unita' dal centro. Tutto tocca terra a y = 99+22/z e si allontana alla stessa velocita' */
  if(dentro){ float a=texture2D(mappa,uvb(p)).r; if(a>.004){ vec3 c=quadro(p); float dx=max(abs(p.x-160.),.6),lato=p.x<160.?0.:.47,v=t*.85,px=1./k; vec3 foschia=vec3(.56,.71,.87);
    for(int i=1;i>=0;i--){ float X=i==1?2.5:1.62,z=144.*X/dx,top=i==1?118.:98.,b=99.+22./z,h=(b-p.y)/(top/z); if(h>.006&&h<.99&&z<26.){ vec2 q=vec2((z-v)/1.05+lato+float(i)*.37,(1.-h)*.5); vec4 e=vec4(texture2D(luce,q).rgb,texture2D(luce,q+vec2(0.,.5)).r); e.a=smoothstep(.35,.75,e.a)*(1.-smoothstep(15.,26.,z)); c=mix(c,mix(e.rgb*(i==1?.8:1.),foschia,clamp(z*.05+(i==1?.16:0.),0.,.82)),e.a); } }
    float su=p.y-99.; if(su>.25){ float z=22./su,X=dx*z/144.,q=z-v; float gr=no(vec2(q*9.,X*46.))*.6+no(vec2(q*3.,X*160.))*.4; vec3 erba=mix(vec3(.24,.34,.22),vec3(.40,.50,.30),gr),asf=vec3(.40,.42,.46)*(.86+.22*gr); float w=z*px*1.2/144.; vec3 s=mix(asf,erba,smoothstep(1.03-w,1.03+w,X)); s=mix(s,vec3(.88,.89,.86),smoothstep(.885-w,.885+w,X)*smoothstep(.925+w,.925-w,X)*.85);
      float op=fract((z-v)/1.5+lato),tr=(1.-smoothstep(.0,.045,abs(op-.52)))*step(.9,X)*step(X,1.13); s*=1.-.45*tr; s=mix(s,foschia,clamp(z*.045,0.,.8)); c=mix(c,s,smoothstep(1.66+w,1.62-w,X)*(1.-smoothstep(16.,26.,z))); }
    for(int i=7;i>=0;i--){ float z=.62+(float(i)+fract(v/1.5-lato))*1.5,x=144.*1.09/z,w=3.1/z,d=dx-x,b=99.+22./z,alto=99.-150./z; if(z<11.){ float A=smoothstep(w+px,w-px,abs(d))*step(alto,p.y)*smoothstep(b+px,b-px,p.y),pie=smoothstep(w*1.75+px,w*1.75-px,abs(d))*step(b-3.4/z,p.y)*smoothstep(b+.5/z+px,b+.5/z-px,p.y); float s=(p.x<160.?-1.:1.)*(dx-x)/w; vec3 o1=vec3(.55,.20,.13)*(1.12-.5*smoothstep(-.9,.9,s)+.16*smoothstep(.35,.1,abs(s+.45))); o1*=.9+.2*no(vec2(s*3.,(b-p.y)*z*.16+float(i)*7.)); o1=mix(o1,vec3(.12,.08,.09),smoothstep(w-1.6*px,w,abs(d))*.7*A); if(pie>A) o1=vec3(.52,.52,.53)*(1.05-.35*smoothstep(-1.5,1.5,s)); c=mix(c,mix(o1,foschia,clamp(z*.06-.03,0.,.75)),max(A,pie)*(1.-smoothstep(8.,11.,z))); } }
    { float z=144./dx,h=(99.+22./z-p.y)*z,m=px*z,l=z*z*px/144.; float pf=abs(fract((z-v)/.14)-.5)*.14,pal=smoothstep(.013+l,.013-l*.2,pf)*min(1.,.03/(l+.012)+.12)*smoothstep(-m,m,h)*smoothstep(12.+m,12.-m,h),fas=smoothstep(8.2-m,8.2+m,h)*smoothstep(12.4+m,12.4-m,h),fil=smoothstep(4.-m,4.+m,h)*smoothstep(5.4+m,5.4-m,h); vec3 b=vec3(.90,.92,.94); b*=1.-.28*smoothstep(10.6,9.2,h)*step(8.2,h); b*=1.-.35*smoothstep(1.5*m,0.,min(abs(h-8.2),abs(h-12.4)))*fas; vec3 e=pal>max(fas,fil)?vec3(.74,.77,.81):b; c=mix(c,mix(e,foschia,clamp(z*.05,0.,.75)),max(max(pal,fas),fil)*(1.-smoothstep(12.,20.,z))*step(z,20.)); }
    o=sopra(o,vec4(c*a,a)); } }
#endif
#if BAR
  /* il locale: una sala vera in tre dimensioni (occhio a (160,20), parete di fondo a y 119, pavimento fino a y 200). La palla gira e ogni specchietto manda la sua macchia di luce dove deve cadere */
  if(dentro){ vec3 Q=quadro(p); const vec3 B=vec3(.634,-.0755,2.35); float giro=t*.13;
    float isole=0.; for(int i=0;i<LUCI;i++){ vec2 d=(p-luci[i].xy)/luci[i].z; isole+=exp(-dot(d,d)*1.6); } float buio=.30*(1.-min(1.,isole))*smoothstep(-.1,1.,.55+.45*length((p-vec2(160.,120.))/vec2(170.,110.))); if(p.y>30.||abs(p.x-160.)>62.) o=sopra(o,vec4(vec3(.02,.0,.05)*buio,buio)); 
    /* fari viola: si alzano e si abbassano ognuno per conto suo, oscillano appena, e nel fascio si vede il pulviscolo */
    float nebbia=fb(p*vec2(.055,.075)+vec2(t*.10,-t*.05)); vec3 agg=vec3(0.);
    for(int i=0;i<6;i++){ vec4 F=fari[i]; vec2 d=p-vec2(F.x,8.6); float a=dot(d,F.yz),b=abs(dot(d,vec2(F.z,-F.y)));
      if(a>0.) agg+=faric[i]*smoothstep(1.,.1,b/(2.4+a*.24))*exp(-a/52.)*smoothstep(0.,4.,a)*(.10+.24*nebbia+Q*.55);
      if(p.y>116.){ vec2 e=(p-pozze[i])/vec2(31.,12.); agg+=faric[i]*exp(-dot(e,e)*1.5)*smoothstep(116.,124.,p.y)*(Q*1.05+.03); } }
    /* riflessi della palla */
    float z=p.y>119.?280./(p.y-20.):2.83; vec3 P=vec3((p.x-160.)*z/280.,-(p.y-20.)*z/280.,z),D=P-B; float l=length(D); D/=l; float la=asin(clamp(D.y,-1.,1.)),lo=atan(D.x,D.z)-giro;
    { float r=floor(la/.2417+.5),n=max(4.,floor(26.*cos(r*.2417)+.5)),x=lo/6.28318*n,c=floor(x+.5); float id=mod(c,n); vec2 f=vec2((x-c)*cos(r*.2417)*26./n,la/.2417-r); f+=(vec2(h1(vec2(id,r+20.)),h1(vec2(id+9.,r+31.)))-.5)*.34; float hh=h1(vec2(id+2.,r+11.)); float s=smoothstep(.235,.08,max(abs(f.x),abs(f.y))*.6+length(f)*.4)*step(.30,hh)*(.55+.45*sin(t*.9+hh*40.));
      vec3 col=mix(vec3(1.,.96,1.),hh>.80?vec3(1.,.62,.80):hh>.60?vec3(.62,.72,1.):vec3(.84,.70,1.),.75); agg+=col*s*(Q*1.7+.075)*min(1.25,1.05/(.55+l*.75)); }
    /* pista: si accendono le mattonelle dipinte, ognuna del suo colore, con passaggi morbidi. Il tavolo davanti resta fuori */
    { vec2 e=(p-vec2(157.6,153.4))/vec2(44.6,20.6),m=(p-vec2(168.,182.4))/vec2(24.2,12.); if(dot(e,e)<1.&&dot(m,m)>1.){ float w=10.4+(p.y-136.)*.03,c=floor((p.x-158.)/w+.5),r=p.y<139.5?0.:p.y<147.4?1.:p.y<156.5?2.:p.y<166.1?3.:4.; float h=h1(vec2(c+20.,r+3.)),b=smoothstep(.45,.95,.5+.5*sin(t*(.75+.5*h)+h*40.)); float ma=max(Q.r,max(Q.g,Q.b)),mi=min(Q.r,min(Q.g,Q.b)); vec3 tinta=.5+.5*cos(6.283*(h*3.+t*.05+vec3(0.,.33,.67))),v=mix(Q,Q*tinta*1.5,1.-smoothstep(.1,.35,(ma-mi)/(ma+.01))); agg+=v*b*.62*smoothstep(1.,.93,dot(e,e)); o=sopra(o,vec4(vec3(0.),(1.-b)*.16)); } }
    o.rgb+=agg;
    /* la palla */
    vec2 q=(p-vec2(235.6,29.))/12.35; float rr=dot(q,q); if(rr<1.){ float nz=sqrt(1.-rr); la=asin(clamp(-q.y,-1.,1.)); float r=floor(la/.2417+.5),n=max(4.,floor(26.*cos(r*.2417)+.5)); lo=atan(q.x,-nz)-giro; float x=lo/6.28318*n,c=floor(x+.5),id=mod(c,n); vec2 f=vec2(x-c,la/.2417-r);
      float tl=r*.2417+(h1(vec2(id,r+3.))-.5)*.10,to=c/n*6.28318+giro+(h1(vec2(id+4.,r))-.5)*.10; vec3 N=vec3(sin(to)*cos(tl),sin(tl),cos(to)*cos(tl)),R=reflect(vec3(0.,0.,1.),N);
      vec3 e=mix(vec3(.17,.12,.27),vec3(.50,.42,.72),smoothstep(-.5,.9,R.y+.35*(h1(vec2(id+1.,r+7.))-.5))); e=mix(e,vec3(.62,.34,.20),smoothstep(.35,.95,-R.x)*.45); e=mix(e,vec3(.62,.20,.24),smoothstep(.45,1.,R.x)*.35); e*=.72+.56*h1(vec2(id+6.,r+5.));
      float sp=0.; for(int i=0;i<6;i++) sp+=pow(max(0.,dot(R,lamp[i])),46.);
      e+=vec3(1.,.95,1.)*min(1.4,sp*1.7);
      float bordo=min(1.,.045*13./(.25+nz)),fu=max(smoothstep(.5-.09-.05*(1.-nz),.5-.02,abs(f.x)),smoothstep(.5-.10,.5-.03,abs(f.y))); e=mix(e,vec3(.07,.05,.11),fu*.85); e*=.52+.74*smoothstep(0.,.75,nz); float A=smoothstep(1.,.955,sqrt(rr)); o=sopra(o,vec4(e*A,A)); }
    /* lampi: uno specchietto che per un attimo guarda dritto verso di noi */
for(int i=0;i<3;i++){ vec2 d=abs(p-lampi[i].xy); if(max(d.x,d.y)<9.) o.rgb+=vec3(1.,.97,1.)*lampi[i].z*(exp(-dot(d,d)*1.6)+.8*exp(-d.y*5.5-d.x*.75)+.8*exp(-d.x*5.5-d.y*.75)); }
  }
#endif
#if LUCE
  if(dentro){ vec3 L=texture2D(luce,uvb(p)).rgb;
#if BRUCIA
    /* fuoco dipinto su un'insegna: le lingue salgono e tremolano solo dentro la loro sagoma. Ne' lo spostamento ne' la luce escono dalle fiamme */
    if(L.r>.01){ float a=smoothstep(0.,.5,L.r); vec2 g=vec2(p.x*.42,p.y*.26+t*2.1),h=vec2(p.x*1.1,p.y*.62+t*3.7); vec2 w=vec2(no(g)-.5+.45*(no(h)-.5),no(g+vec2(19.,3.))-.42+.4*(no(h+vec2(5.,11.))-.5))*vec2(2.6,3.4);
      w*=min(texture2D(luce,uvb(p+w)).r,texture2D(luce,uvb(p+w*.5)).r); vec3 q=quadro(p+w); float s=no(vec2(p.x*.34+3.,p.y*.17+t*1.7))*.65+no(vec2(p.x*.85,p.y*.45+t*3.1))*.35; q*=.70+.62*s; q+=q*vec3(.30,.16,.02)*smoothstep(.52,.8,s); o=sopra(o,vec4(q*a,a)); }
#else
    if(L.r>.02){ float c=h1(vec2(floor(p.x/3.2),floor(p.y/22.))),fl=.6+.4*no(vec2(t*7.+c*50.,c*9.)); vec2 w=vec2((no(vec2(t*5.+c*40.,p.y*.35))-.5)*1.5,(no(vec2(t*6.+c*70.,3.))-.35)*1.5); w*=min(L.r,min(texture2D(luce,uvb(p+w)).r,texture2D(luce,uvb(p+w*.5)).r)); vec3 q=quadro(p+w); float a=smoothstep(.05,.45,L.r); q*=.82+.42*fl; o=sopra(o,vec4(q*a,a)); o.rgb+=vec3(1.,.5,.14)*L.r*.22*fl; }
#endif
    if(L.g>.02){ if(pista>.5&&p.y>100.){ vec2 c=floor(vec2((p.x-168.)/(1.+(p.y-150.)*.012)/9.,p.y/5.)); float fa=t*.55+h1(c+7.)*2.,s=h1(c)+(floor(fa)+smoothstep(0.,.45,fract(fa)))*.37; vec3 q=.5+.5*cos(6.283*(s+vec3(0.,.33,.67))); float b=.62+.38*sin(t*1.7+h1(c)*6.); o+=vec4(q*L.g*.36*b,0.); }
      else if(bulbi>.5){ float f=L.b,disco=smoothstep(.47,.60,L.g),alone=L.g*L.g*(1.-disco)*1.6,T=mod(t+bulbi*5.3,17.),u,on;
        /* tre numeri che si alternano, come le insegne vere: la luce che corre, le meta' che si scambiano, tutto acceso con un battito. Il filamento si scalda in fretta e si raffredda piano */
        if(T<8.5){ u=fract(f-t*(.62+.05*bulbi)); on=1.-smoothstep(.70,.86,u)*(1.-smoothstep(.955,1.,u)); } else if(T<12.5){ u=fract(t*.8+floor(f*4.)*.5); on=smoothstep(0.,.07,u)*(1.-smoothstep(.5,.68,u)); on=max(on,.10); } else { u=T-12.5; on=u<1.8?1.-smoothstep(.0,.16,fract(u/.9))*(1.-smoothstep(.34,.42,fract(u/.9))):1.; }
        on*=.95+.05*no(vec2(t*7.,floor(f*4.)*9.));      // uguale su tutto il vetro: niente spicchi
        { float A=disco*(1.-on); vec3 v=quadro(p); v=vec3(dot(v,vec3(.3,.5,.2)))*vec3(.50,.30,.15)+v*vec3(.10,.07,.05); o=sopra(o,vec4(v,1.)*A); o.rgb+=vec3(1.,.72,.34)*(disco*on*.16+alone*on*.40); } }
      else if(tubi>.5){ float s=step(.965,no(vec2(t*13.,1.)))*step(.6,no(vec2(t*.6,5.))); o=sopra(o,vec4(0.,0.,0.,L.g*s*.5)); o.rgb+=vec3(.75,1.,1.)*L.g*(.07+.03*sin(t*90.)*0.+.03*no(vec2(t*4.,2.))); }
      else { float f=fract(L.b+(insegna>.5?floor(p.x/5.2)*.25:0.)-t*(insegna>.5?.95:.23)),on=smoothstep(.0,.08,f)*smoothstep(.55,.44,f); o=sopra(o,vec4(vec3(.05,.02,.0),1.)*L.g*(1.-on)*.42); o.rgb+=vec3(1.,.78,.36)*L.g*on*.5; } } }
#endif
#if LAMPADE
  /* insegna con le lampadine dipinte: ognuna mostra il vetro acceso o quello spento, presi dal disegno, e l'alone cade sulla lamiera attorno */
  if(dentro){ vec3 alone=vec3(0.); for(int i=0;i<LAMPADE;i++){ vec4 b=lampade[i]; vec2 d=(p-b.xy)/b.zw; float l=length(d); if(l>3.2) continue; float f=(mod(float(i),4.)+.5)/4.,T=mod(t+bulbi*5.3,17.),u,on;
      if(T<8.5){ u=fract(f-t*.62); on=1.-smoothstep(.70,.86,u)*(1.-smoothstep(.955,1.,u)); } else if(T<12.5){ u=fract(t*.8+mod(float(i),2.)*.5); on=smoothstep(0.,.07,u)*(1.-smoothstep(.5,.68,u)); } else { u=T-12.5; on=u<1.8?1.-smoothstep(.0,.16,fract(u/.9))*(1.-smoothstep(.34,.42,fract(u/.9))):1.; }
      on*=.95+.05*no(vec2(t*7.,float(i)*5.)); if(i==5) on*=1.-step(.55,no(vec2(t*9.,40.)))*.65;
      float disco=smoothstep(1.04,.94,l); if(disco>0.){ vec3 c=mix(quadro(vetri[1].xy+d*vetri[1].zw),quadro(vetri[0].xy+d*vetri[0].zw)*1.06+vec3(.10,.06,.01)*exp(-l*l*3.),on); o=sopra(o,vec4(c*disco,disco)); }
      alone+=vec3(1.,.60,.20)*on*exp(-max(0.,l-1.)*2.1)*(1.-disco)*.26; }
    o.rgb+=alone; }
#endif
#if CHAN
  /* le tre lampade di Honest Chan: campane sospese a 6 unita' dal muro che puntano in basso. La luce sul muro viene dalla distanza e dall'angolo (da qui gli archi), poi il banco, l'interno e l'aria attorno */
  if(p.x<84.&&p.y>31.&&p.y<145.){ vec3 q=quadro(p),caldo=vec3(1.30,.90,.46); float I=0.,aria2=0.,bocca=0.,cuore=0.;
    for(int i=0;i<3;i++){ vec2 c=i==0?vec2(6.8,43.5):i==1?vec2(31.1,43.4):vec2(55.2,43.6); float s=float(i)*7.3,ac=.94+.06*no(vec2(t*1.7+s,s)); if(i==2) ac*=1.-.30*step(.80,no(vec2(t*11.,3.)))*step(.62,no(vec2(t*.35,9.)));
      vec2 d=p-c+vec2(0.,1.2); float r=sqrt(dot(d,d)+36.); I+=ac*smoothstep(.30,.74,d.y/r)*(6./r)*(15./r); vec2 e=(p-c)/vec2(5.2,1.35); bocca+=ac*smoothstep(1.15,.55,length(e)); cuore+=ac*exp(-dot(p-c+vec2(0.,.35),p-c+vec2(0.,.35))*.55);
      float l=length((p-c)*vec2(1.,1.15)),sotto=.22+.78*smoothstep(-5.,1.5,p.y-c.y); aria2+=ac*sotto*(.24*exp(-l*.30)+.10*exp(-l*.085)); if(d.y>0.) aria2+=ac*.085*smoothstep(1.,.25,abs(d.x)/(5.2+d.y*.80))*exp(-d.y*.045); }
    float muro=smoothstep(59.6,58.6,p.x),cartello=step(60.2,p.x)*step(p.x,71.4)*step(62.8,p.y)*step(p.y,116.4),m=max(muro,cartello*.8); m*=smoothstep(145.,128.,p.y);
    float dentroB=step(13.4,p.x)*step(p.x,43.2)*smoothstep(91.,93.,p.y)*step(p.y,112.),banco=step(13.,p.x)*step(p.x,55.6)*smoothstep(110.,113.,p.y)*smoothstep(124.5,121.5,p.y);
    I+=banco*(.62*exp(-pow((p.x-30.)/15.,2.))+.40*exp(-pow((p.x-53.)/9.,2.)));
    vec3 c=q*(mix(1.,.80,smoothstep(43.,52.,p.y))+caldo*I*1.15)+vec3(.085,.040,.008)*I; c+=dentroB*vec3(1.,.55,.22)*.20*exp(-dot((p-vec2(29.,90.))/vec2(17.,13.),(p-vec2(29.,90.))/vec2(17.,13.)));
    o=sopra(o,vec4(c*m,m)); o.rgb+=vec3(1.,.66,.28)*aria2*(p.x<59.5?1.:.55)+vec3(1.,.74,.36)*bocca*.30+vec3(1.,.93,.74)*cuore*.55; }
#endif
#if SEMAFORI
  for(int i=0;i<SEMAFORI;i++){ vec4 q=semaf[i]; vec2 d=(p-q.xy)/q.z; if(abs(d.x)>2.2||d.y<-2.2||d.y>4.2) continue; int acc=int(q.w+.5);      // 2 verde, 1 giallo, 0 rosso: lo decide il traffico (traffico.js)
    for(int j=0;j<3;j++){ vec2 e=d-vec2(0.,float(j)); float l=length(e),disco=smoothstep(.44,.36,l); vec3 c=j==0?vec3(1.,.13,.06):j==1?vec3(1.,.66,.1):vec3(.1,1.,.62);
      if(j==acc){ o.rgb+=c*(disco*.42+exp(-l*l*2.2)*.34); o.rgb+=vec3(.55)*smoothstep(.22,0.,l); } else o=sopra(o,vec4(vec3(.05,.05,.06),1.)*disco*.72); } }
#endif
#if LUCI
  for(int i=0;i<LUCI;i++){ vec4 l=luci[i]; if(l.z<.5) continue; float d=length((p-l.xy)*vec2(1.,1.12))/l.z; if(d>1.) continue; float s=float(i)*13.7,f=l.w<1.5?.45+.75*no(vec2(t*6.5+s,1.))*no(vec2(t*2.1+s,8.))*1.6:l.w<2.5?.6+.4*sin(t*.7+s):l.w>3.5?.72+.14*sin(t*5.2+s)*no(vec2(t*.5,s))+.14*no(vec2(t*3.,s)):.55+.45*sin(t*2.6+s)*no(vec2(t*3.,s)); o.rgb+=tinte[i]*pow(1.-d,2.)*f; }
#endif
#if VAPORE
  { vec2 d=(p-vapore.xy)/vapore.zw; if(d.y>-1.&&d.y<.18&&abs(d.x)<1.2){ vec2 q=vec2(p.x*.045+sin(t*.23)*.3,p.y*.05+t*.32); float n=fb(q*1.4+vec2(fb(q+t*.07)*1.3,0.)); float a=smoothstep(.42,.86,n)*smoothstep(-1.,-.25,d.y)*smoothstep(.18,-.05,d.y)*smoothstep(1.15,.5,abs(d.x)+max(0.,-d.y)*.2)*.42; o=sopra(o,vec4(vec3(.72,.9,.92)*a,a)); } }
#endif
#if SFERA
  { vec2 d=p-sfera; d.y*=1.15; float l=length(d),an=atan(d.y,d.x)+t*.16; vec2 c=vec2(an*13./6.2832*2.,pow(l,.62)*1.05-0.*t),i=floor(c),f=fract(c)-.5; float s=smoothstep(.30,.10,length(f*vec2(1.,.8)))*step(.35,h1(i))*smoothstep(8.,26.,l)*smoothstep(330.,90.,l); vec3 q=.6+.4*cos(6.283*(h1(i+3.)+vec3(0.,.33,.67))); o.rgb+=q*s*.13*(.7+.3*sin(t*3.+h1(i)*6.)); }
#endif
  gl_FragColor=vec4(o.rgb,o.a);
}`;
  const NOMI = ['fondo', 'mappa', 'luce', 'box', 'vapore', 'getti', 'luci', 'anelli', 'tinte', 'chiaro', 'dim', 'ha', 'sfera', 't', 'k', 'lava', 'pali', 'insegna', 'pista', 'tubi', 'bulbi', 'semaf', 'vento', 'lampade', 'vetri', 'volta', 'nubi', 'aria', 'alto', 'fari', 'faric', 'lamp', 'lampi', 'pozze'];
  function programma(gl, fs, nomi, piano) {
    const s = (t, q) => { const z = gl.createShader(t); gl.shaderSource(z, q); gl.compileShader(z); return z; };
    const P = gl.createProgram(); gl.attachShader(P, s(gl.VERTEX_SHADER, 'attribute vec2 v;void main(){gl_Position=vec4(v,0.,1.);}')); gl.attachShader(P, s(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(P); const fine = () => {
    if (!gl.getProgramParameter(P, gl.LINK_STATUS)) throw new Error('vivo: ' + gl.getProgramInfoLog(P) + gl.getAttachedShaders(P).map(z => gl.getShaderInfoLog(z) || '').join(' '));
    gl.useProgram(P); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); const a = gl.getAttribLocation(P, 'v'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    const U = {}; for (const n of nomi) U[n] = gl.getUniformLocation(P, n); return { gl, U, P }; };
    if (!piano) return fine(); const E = gl.getExtension('KHR_parallel_shader_compile'); let fatto = null; return () => fatto || (E && !gl.getProgramParameter(P, E.COMPLETION_STATUS_KHR) ? null : fatto = fine());      // il gioco intanto va avanti: lo sfondo si anima appena e' pronto
  }
  /* il locale: dove puntano i fari in questo istante, quanto sono forti e di che viola; e i lampi sulla palla */
  const trito = n => { const v = Math.sin(n * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v); }, liscio = (x, s) => { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return trito(i + s * 57) * (1 - u) + trito(i + 1 + s * 57) * u; }, sm = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
  function locale(gl, U, t) {
    const F = [], C = [], P = [], L = [], B = [];
    for (let j = 0; j < 6; j++) {
      const l = j < 3 ? 1 : -1, x = j < 3 ? 9 + j * 18.4 : 274.4 + (j - 3) * 19, an = .80 + .10 * Math.sin(t * .21 + j * 1.9) + .05 * Math.sin(t * .37 + j * 4.1), forza = .30 + .70 * sm(.25, .75, liscio(t * .17, j + 1)), q = sm(.45, .8, liscio(t * .06, j + 9)) * .7, alt = j % 2 ? [1, .36, .72] : [.32, .5, 1];
      F.push(x, l * Math.sin(an), Math.cos(an), forza); C.push(...[.58, .36, 1].map((v, i) => (v * (1 - q) + alt[i] * q) * forza)); P.push(x + l * (82 + j * 3) + 24 * Math.sin(t * .21 + j * 1.9), 146 + 9 * Math.sin(t * .16 + j * 2.3));
      const s = [j < 3 ? -1.95 + j * .24 : 1 + (j - 3) * .2, .55, -.55 + .5 * Math.sin(j * 2.4)], n = Math.hypot(...s); L.push(...s.map(v => v / n)); }
    for (let j = 0; j < 3; j++) { const T = t * .43 + j * .37, m = Math.floor(T), u = (T - m) * 2.2, s = u < 1 ? Math.pow(Math.sin(u * Math.PI), 2) : 0; B.push(235.6 + (trito(m * 3 + j) - .5) * 15, 29 + (trito(m * 5 + j + 40) - .5) * 13, s); }
    gl.uniform4fv(U.fari, F); gl.uniform3fv(U.faric, C); gl.uniform2fv(U.pozze, P); gl.uniform3fv(U.lamp, L); gl.uniform3fv(U.lampi, B);
  }
  let W = null, X = null, rotto = false, perso = false, ascolta = false, qui = null, area = null, ultima = 0, ultimaT = -9, tex = [], pronti = false, vuota = true;
  function prepara() {
    if (W || rotto || perso) return W; try { const gl = tela.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false }); if (!gl) throw new Error('vivo: niente WebGL'); W = { gl, P: {} }; gl.disable(gl.BLEND); } catch (e) { rotto = true; console.warn(e.message); }
    if (W && !ascolta) { ascolta = true; tela.addEventListener('webglcontextlost', e => { e.preventDefault(); perso = true; W = null; qui = null; tex = []; tela.style.display = 'none'; vuota = true; }); tela.addEventListener('webglcontextrestored', () => { perso = false; }); } return W;      // il telefono spegne la grafica 3D quando si va in un'altra app: si riparte quando la ridà
  }
  function stoffa(gl, u, giro) {                                // immagine -> texture; finche' non arriva la scena resta ferma
    const T = gl.createTexture(), i = new Image(); T.ok = !u; const f = (sorg) => { gl.bindTexture(gl.TEXTURE_2D, T); for (const [a, b] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, a, b); if (sorg) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, sorg); else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, 1, 1, 0, gl.RGB, gl.UNSIGNED_BYTE, new Uint8Array([0, 128, 128])); if (giro) { gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.generateMipmap(gl.TEXTURE_2D); const x = gl.getExtension('EXT_texture_filter_anisotropic'); if (x) gl.texParameterf(gl.TEXTURE_2D, x.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(8, gl.getParameter(x.MAX_TEXTURE_MAX_ANISOTROPY_EXT))); } T.ok = true; };
    if (u) { i.onload = () => { if (gl.isTexture(T) || !T.via) f(i); }; i.src = u; } else f(null); return T;
  }
  const riga = (l, n, m) => { const o = new Float32Array(n * m); (l || []).slice(0, n).forEach((q, i) => { for (let j = 0; j < m; j++) o[i * m + j] = q[j] === undefined ? 1 : q[j]; }); return o; };
  /* disegna lo sfondo vivo della stanza "chi" (disco/sfondo), o pulisce se non ce n'e' */
  function sfondo(chi, w, h, t) {
    if (window.VIVO) D = VIVO; const S = chi && D[chi]; if (!S) { if (!vuota) { W && (W.gl.clearColor(0, 0, 0, 0), W.gl.clear(W.gl.COLOR_BUFFER_BIT)); tela.style.display = 'none'; vuota = true; qui = null; } return; }
    if (!prepara()) return; const { gl } = W; const s0 = Math.min(1, 1280 / w), a0 = Math.round(w * s0); if (qui === chi && tela.width === a0 && !vuota && t >= ultimaT && t - ultimaT < .024) return; ultimaT = t;
    if (qui !== chi) {                                    // un programma su misura: ogni scena calcola solo quello che ha, e solo dove serve
      const n = { CIELO: S.cielo && window.NUBI ? 1 : 0, ACQUA: S.m && !S.pali ? 1 : 0, GETTI: (S.getti || []).length, PALI: S.pali ? 1 : 0, LUCE: S.l ? 1 : 0, LUCI: Math.min(6, (S.luci || []).length), VAPORE: S.vapore ? 1 : 0, SFERA: S.sfera ? 1 : 0, SEMAFORI: (S.semafori || []).length, VENTO: Math.min(8, (S.vento || []).length), FOGLIE: S.foglie ? 1 : 0, BRUCIA: S.brucia ? 1 : 0, BAR: S.bar ? 1 : 0, CHAN: S.chan ? 1 : 0, LAMPADE: Math.min(20, (S.lampade || []).length), ANELLI: Math.min(4, (S.anelli || []).length + (S.getti || []).length) }, d = Object.keys(n).map(q => '#define ' + q + ' ' + n[q] + '\n').join('');
      try { X = (W.P[d] || (W.P[d] = programma(gl, d + FS, NOMI, true)))(); if (!X) { if (!vuota) { tela.style.display = 'none'; vuota = true; } qui = null; return; } } catch (e) { if (gl.isContextLost()) { W = null; qui = null; return; } rotto = true; console.warn(e.message); W = null; return; }
      const R = []; if (n.CIELO) R.push([0, 0, 320, S.cielo.y]); if (n.ACQUA || n.PALI || n.LUCE || n.VENTO || n.LAMPADE) R.push([S.b[0], S.b[1], S.b[0] + S.b[2], S.b[1] + S.b[3]]); for (const q of S.getti || []) R.push([q[0] - 12, q[1] - 4, q[0] + 12, q[2] + 8]); for (const q of S.luci || []) R.push([q[0] - q[2], q[1] - q[2], q[0] + q[2], q[1] + q[2]]); if (S.vapore) { const v = S.vapore; R.push([v[0] - v[2] * 1.2, v[1] - v[3], v[0] + v[2] * 1.2, v[1] + v[3] * .2]); } if (S.sfera) R.push([0, 0, 320, 200]); if (S.chan) R.push([0, 31, 84, 145]); for (const q of S.semafori || []) R.push([q[0] - 2.3 * q[2], q[1] - 2.3 * q[2], q[0] + 2.3 * q[2], q[1] + 4.3 * q[2]]);
      area = [Math.max(0, Math.min(...R.map(q => q[0]))), Math.max(0, Math.min(...R.map(q => q[1]))), Math.min(320, Math.max(...R.map(q => q[2]))), Math.min(200, Math.max(...R.map(q => q[3])))]; gl.disable(gl.SCISSOR_TEST); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      qui = chi; for (const T of tex) { T.via = true; gl.deleteTexture(T); } tex = [stoffa(gl, S.q), stoffa(gl, S.m), stoffa(gl, S.st || S.l, !!S.st)]; if (n.CIELO) tex.push(stoffa(gl, S.cielo.m), stoffa(gl, window.NUBI, true)); }
    const U = X.U; gl.useProgram(X.P); if (!tex.every(T => T.ok)) { ultimaT = -9; return; } const s = Math.min(1, 1280 / w), a = Math.round(w * s), b = Math.round(h * s); if (tela.width !== a || tela.height !== b) { tela.width = a; tela.height = b; }
    gl.viewport(0, 0, a, b); tex.forEach((T, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, T); }); gl.uniform1i(U.fondo, 0); gl.uniform1i(U.mappa, 1); gl.uniform1i(U.luce, 2); if (S.cielo) { gl.uniform1i(U.volta, 3); gl.uniform1i(U.nubi, 4); gl.uniform3fv(U.aria, riga(S.cielo.c, 4, 3)); const c = S.cielo.c[3]; gl.uniform2f(U.alto, S.cielo.y, c[0] > c[2] ? 1 : 0); }
    gl.uniform4fv(U.box, S.b || [0, 0, 320, 200]); gl.uniform4fv(U.vapore, S.vapore || [0, 0, 0, 0]); gl.uniform4fv(U.getti, riga(S.getti, 4, 4)); gl.uniform3fv(U.anelli, riga([...(S.anelli || []).map(q => [q[0], q[1], .7]), ...(S.getti || []).map(q => [q[0], q[2], q[3] < 0 ? .8 : 1.6])], 4, 3)); gl.uniform4fv(U.luci, riga((S.luci || []).map(q => [q[0], q[1], q[2], q[4]]), 6, 4)); gl.uniform3fv(U.tinte, riga((S.luci || []).map(q => q[3].map(c => c * q[5])), 6, 3));
    gl.uniform3fv(U.chiaro, S.c || [1, 1, 1]); gl.uniform2f(U.dim, a, b); gl.uniform2f(U.ha, S.m ? 1 : 0, S.l ? 1 : 0); gl.uniform2fv(U.sfera, S.sfera || [0, 0]); gl.uniform1f(U.t, t % 3600); gl.uniform1f(U.k, a / 320); for (const n of ['lava', 'pali', 'insegna', 'pista', 'tubi', 'bulbi']) gl.uniform1f(U[n], S[n] || 0); { const l = S.semafori && window.Traffico && Traffico.luci(); gl.uniform4fv(U.semaf, riga((S.semafori || []).map((q, i) => { const f = (t / 19 + q[3]) % 1; return [q[0], q[1], q[2], l ? l[i] : f < .44 ? 2 : f < .52 ? 1 : 0]; }), 4, 4)); } gl.uniform4fv(U.vento, riga(S.vento, 8, 4)); if (S.bar) locale(gl, U, t % 3600); if (S.lampade) { gl.uniform4fv(U.lampade, riga(S.lampade, 20, 4)); gl.uniform4fv(U.vetri, riga(S.vetri.map(i => S.lampade[i]), 2, 4)); }
    { const z = a / 320, y1 = Math.ceil(area[3] * z), x0 = Math.floor(area[0] * z); gl.enable(gl.SCISSOR_TEST); gl.scissor(x0, b - y1, Math.ceil(area[2] * z) - x0, y1 - Math.floor(area[1] * z)); } gl.drawArrays(gl.TRIANGLES, 0, 3); if (vuota) { tela.style.display = ''; vuota = false; }
  }

  // ---------- esplosione: palla di fuoco e fumo in WebGL, detriti, scintille e polvere a mano
  const FUOCO = `precision highp float; uniform float t,seme; uniform vec2 dim;
${RUMORE}
vec3 corpo(float x){ return clamp(vec3(x*2.6,x*x*2.3,pow(x,4.)*2.2),0.,1.6); }
void main(){ vec2 u=(gl_FragCoord.xy/dim-.5)*2.; float r0=.80*(1.-exp(-t*7.5))+.05*t,sale=.17*t; vec4 o=vec4(0.);
  for(int i=0;i<3;i++){ float z=float(i); vec2 c=u-vec2(.06*sin(z*2.4+seme),sale*(.7+.3*z)-.02); float l=length(c),a=atan(c.y,c.x); vec2 q=c*(2.1+.5*z)/(.42+r0)+vec2(seme+z*7.,-t*(.55+.2*z)); vec2 w=vec2(fb(q+t*.5),fb(q+vec2(5.2,1.3)-t*.35)); float n=fb(q*1.25+w*2.1);
    float den=smoothstep(r0*(.95+.12*z),r0*.18,l+(n-.5)*.85*r0-(w.x-.5)*.25*r0); float caldo=clamp(1.55*exp(-t*(2.3+.5*z))+.35*exp(-t*1.1)-l/r0*.62*(1.-exp(-t*9.))+(n-.42)*1.35,0.,1.25); caldo*=smoothstep(1.55,.45,t); float buchi=smoothstep(.14+t*.13,.44+t*.13,n*.62+w.x*.5-.02); float fumo=den*mix(1.,buchi,smoothstep(.2,.9,t))*(1.-smoothstep(1.2,2.9,t))*.92;
    float volta=clamp((n-fb(q*1.25+w*2.1+vec2(.16,-.22)))*3.4+.42+c.y*.35/r0*.5,0.,1.); vec3 grigio=mix(vec3(.12,.10,.095),vec3(.66,.58,.51),volta*volta*(3.-2.*volta)); vec3 col=grigio*fumo; float f=smoothstep(.12,.55,caldo)*den; col=mix(col,corpo(caldo)*den,f); float al=max(fumo,f*den*.75); o=vec4(col,al)+o*(1.-al); }
  o*=smoothstep(1.,.86,length(u)); gl_FragColor=o; }`;
  let F = null, attivi = [];
  const caso = (a, b) => a + Math.random() * (b - a), sprite = document.createElement('canvas');
  sprite.width = sprite.height = 64; { const e = sprite.getContext('2d'), q = e.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(.4, 'rgba(255,255,255,.45)'); q.addColorStop(1, 'rgba(255,255,255,0)'); e.fillStyle = q; e.fillRect(0, 0, 64, 64); }
  const tinti = {}; function sfumo(c) { if (!tinti[c]) { const q = tinti[c] = document.createElement('canvas'); q.width = q.height = 64; const e = q.getContext('2d'); e.drawImage(sprite, 0, 0); e.globalCompositeOperation = 'source-in'; e.fillStyle = c; e.fillRect(0, 0, 64, 64); } return tinti[c]; }
  /* x, y = centro; terra = dove si fermano i detriti; s = grandezza (1 = la parete della banca) */
  function scoppio(x, y, terra, s, colori) {
    const P = [], n = Math.round(70 * s); colori = colori || ['#a24a2b', '#7d3420', '#c06a40', '#8b8580', '#6a645f'];
    for (let i = 0; i < n; i++) { const a = caso(-Math.PI, 0) + caso(-.25, .25), v = caso(50, 260) * Math.sqrt(s); P.push({ t: 'pezzo', x: x + caso(-9, 9) * s, y: y + caso(-9, 9) * s, vx: Math.cos(a) * v, vy: Math.sin(a) * v * .8 - 25, r: caso(0, 6), vr: caso(-14, 14), g: caso(.7, 3.6) * Math.sqrt(s), q: caso(.45, 1), c: colori[i % colori.length], y0: terra + caso(-7, 11), z: caso(.7, 1.15) }); }
    for (let i = 0; i < 90 * s; i++) { const a = caso(0, 6.283), v = caso(60, 330) * Math.sqrt(s); P.push({ t: 'luce', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 30, d: caso(.35, 1.15) }); }
    for (let i = 0; i < 26 * s; i++) P.push({ t: 'polvere', x: x + caso(-70, 70) * s, y: terra + caso(-10, 6), vx: caso(-26, 26), vy: caso(-9, -2), g: caso(12, 30) * s, da: caso(.12, .7), d: caso(1.6, 3) });
    for (let i = 0; i < 22 * s; i++) P.push({ t: 'cade', x: x + caso(-120, 120) * s, y: caso(-14, 4), vx: 0, vy: caso(6, 30), da: caso(.15, 1.1), g: caso(.4, 1.1), y0: terra + caso(-6, 10) });
    attivi.push({ x, y, s, P, t: 0, seme: caso(0, 50), dura: 3.4, fuoco: true });
  }
  function spruzzo(x, y, s) {
    const P = []; for (let i = 0; i < 70 * s; i++) { const a = caso(-2.5, -.64), v = caso(18, 92) * Math.sqrt(s); P.push({ t: 'goccia', x: x + caso(-4, 4) * s, y, vx: Math.cos(a) * v * .6, vy: Math.sin(a) * v, g: caso(.25, .85), y0: y + caso(-1, 3), da: caso(0, .09) }); }
    for (let i = 0; i < 3; i++) P.push({ t: 'cerchio', x, y, da: i * .16, d: 1.3, g: 24 * s }); attivi.push({ x, y, s, P, t: 0, dura: 1.8 });
  }
  function fuoco(E, lato) {
    if (F === false) return null; if (!F) { try { const c = document.createElement('canvas'); c.width = c.height = 512; const gl = c.getContext('webgl', { alpha: true, premultipliedAlpha: true, depth: false, antialias: false, preserveDrawingBuffer: true }); F = programma(gl, FUOCO, ['t', 'seme', 'dim']); F.c = c; c.addEventListener('webglcontextlost', () => { F = null; }); } catch (e) { F = false; console.warn(e.message); return null; } }
    const d = Math.min(512, Math.max(128, Math.round(lato * .6))); if (F.c.width !== d) F.c.width = F.c.height = d; F.gl.viewport(0, 0, d, d); F.gl.uniform1f(F.U.t, E.t); F.gl.uniform1f(F.U.seme, E.seme); F.gl.uniform2f(F.U.dim, d, d); F.gl.drawArrays(F.gl.TRIANGLES, 0, 3); return F.c;
  }
  /* disegna gli effetti sopra la scena; restituisce lo scossone (in unita' della scena) */
  function effetti(g, k, dt) {
    let scossa = 0; if (!attivi.length) return 0; dt = Math.max(0, Math.min(.05, dt / 1000)); g.save();
    for (const E of attivi) {
      E.t += dt; const t = E.t;
      const morbido = (c, x, y, r, a) => { if (a <= 0) return; g.globalAlpha = Math.min(1, a); g.drawImage(sfumo(c), (x - r) * k, (y - r) * k, 2 * r * k, 2 * r * k); g.globalAlpha = 1; };
      for (const p of E.P) if (p.t === 'polvere' && t > p.da) { const u = (t - p.da) / p.d; if (u < 1) morbido('#a08a76', p.x + p.vx * u * 2, p.y + p.vy * u * 2, p.g * (.5 + u), .30 * Math.sin(Math.PI * Math.min(1, u * 1.15 + .02))); }
      if (E.fuoco) {
        g.globalCompositeOperation = 'lighter'; const L = Math.exp(-t * 2.4); morbido('#ff8a2e', E.x, E.y, 190 * E.s, .55 * L); if (t < .16) { g.fillStyle = 'rgba(255,240,205,' + (.85 * (1 - t / .16)).toFixed(3) + ')'; g.fillRect(0, 0, 320 * k, 200 * k); } g.globalCompositeOperation = 'source-over';
        if (t < 3) { const l = 168 * E.s * k, c = fuoco(E, l); if (c) g.drawImage(c, E.x * k - l / 2, E.y * k - l / 2, l, l); else for (let i = 0; i < 9; i++) morbido(t < .5 ? '#ff9a30' : '#4a4440', E.x + Math.cos(i * 2.4) * 26 * E.s * Math.min(1, t * 5), E.y - t * 9 + Math.sin(i * 2.4) * 22 * E.s * Math.min(1, t * 5), 34 * E.s, .5 * (1 - t / 3)); }
        if (t < .55) { const u = t / .55; g.strokeStyle = 'rgba(255,236,200,' + (.35 * (1 - u) ** 2).toFixed(3) + ')'; g.lineWidth = (7 * (1 - u) + .5) * k; g.beginPath(); g.arc(E.x * k, E.y * k, (20 + 150 * E.s * Math.sqrt(u)) * k, 0, 7); g.stroke(); } scossa += 5.5 * E.s * Math.exp(-t * 3.6);
      }
      g.lineCap = 'round';
      for (const p of E.P) {
        if (p.da && t < p.da) continue;
        if (p.t === 'pezzo') { if (!p.giu) { p.vy += 330 * dt; p.vx *= 1 - .5 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.r += p.vr * dt; if (p.y > p.y0 && p.vy > 0) { p.y = p.y0; p.vy *= -.32; p.vx *= .5; p.vr *= .4; if (Math.abs(p.vy) < 14) p.giu = true; } }
          const a = Math.min(1, (E.dura - t) * 2), w = p.g * 1.7 * k, h = p.g * k * p.q; g.save(); g.globalAlpha = Math.max(0, a); g.translate(p.x * k, p.y * k); g.rotate(p.r); g.fillStyle = p.c; g.fillRect(-w / 2, -h / 2, w, h); g.fillStyle = 'rgba(255,190,120,' + (.55 * Math.exp(-t * 3)).toFixed(3) + ')'; g.fillRect(-w / 2, -h / 2, w, h * .4); g.fillStyle = 'rgba(20,8,6,.35)'; g.fillRect(-w / 2, h * .18, w, h * .32); g.restore(); }
        else if (p.t === 'luce') { const u = t / p.d; if (u >= 1) continue; p.vy += 190 * dt; p.vx *= 1 - 1.6 * dt; p.vy *= 1 - .8 * dt; p.x += p.vx * dt; p.y += p.vy * dt; g.globalCompositeOperation = 'lighter'; g.strokeStyle = 'rgba(255,' + Math.round(225 - 130 * u) + ',' + Math.round(150 - 140 * u) + ',' + (1 - u).toFixed(3) + ')'; g.lineWidth = (.95 - .5 * u) * k; g.beginPath(); g.moveTo(p.x * k, p.y * k); g.lineTo((p.x - p.vx * .024) * k, (p.y - p.vy * .024) * k); g.stroke(); g.globalCompositeOperation = 'source-over'; }
        else if (p.t === 'cade') { if (p.y >= p.y0) continue; p.vy += 260 * dt; p.y += p.vy * dt; g.strokeStyle = 'rgba(150,120,96,.6)'; g.lineWidth = p.g * k; g.beginPath(); g.moveTo(p.x * k, p.y * k); g.lineTo(p.x * k, (p.y - p.vy * .02) * k); g.stroke(); }
        else if (p.t === 'goccia') { if (p.giu) continue; p.vy += 210 * dt; p.x += p.vx * dt; p.y += p.vy * dt; if (p.y > p.y0 && p.vy > 0) { p.giu = true; continue; } g.strokeStyle = 'rgba(226,246,255,.85)'; g.lineWidth = p.g * k; g.beginPath(); g.moveTo(p.x * k, p.y * k); g.lineTo((p.x - p.vx * .02) * k, (p.y - p.vy * .02) * k); g.stroke(); }
        else if (p.t === 'cerchio') { const u = (t - p.da) / p.d; if (u >= 1) continue; g.strokeStyle = 'rgba(225,245,255,' + (.5 * (1 - u)).toFixed(3) + ')'; g.lineWidth = (1.1 - .7 * u) * k; g.beginPath(); g.ellipse(p.x * k, p.y * k, p.g * Math.sqrt(u) * k, p.g * .26 * Math.sqrt(u) * k, 0, 0, 7); g.stroke(); }
      }
    }
    g.restore(); attivi = attivi.filter(E => E.t < E.dura); return scossa;
  }
  window.Vivo = { sfondo, scoppio, spruzzo, effetti, ferma() { attivi = []; }, get attivi() { return attivi.length; }, get scene() { return window.VIVO || D; } };
})();

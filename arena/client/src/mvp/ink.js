// Acabamento de gibi das cenas de MVP: contorno a nanquim, retícula, linhas de velocidade e quadro de impacto, em um passe só sobre a imagem pronta.
import * as THREE from '../../lib/three.module.min.js';

const FRAG = `varying vec2 u;uniform sampler2D a;uniform vec2 p;uniform float t,ink,dots,mono,lines,split,flash,asp,dark;uniform vec3 fc,dc,mc;uniform vec2 ctr;
float L(vec3 c){return dot(c,vec3(.299,.587,.114));}float H(vec2 q){return fract(sin(dot(q,vec2(127.1,311.7)))*43758.5);}
float N(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(H(i),H(i+vec2(1,0)),f.x),mix(H(i+vec2(0,1)),H(i+vec2(1,1)),f.x),f.y);}
float E(vec2 q,vec2 w){float A=L(texture2D(a,q+vec2(-w.x,-w.y)).rgb),B=L(texture2D(a,q+vec2(0.,-w.y)).rgb),C=L(texture2D(a,q+vec2(w.x,-w.y)).rgb),D=L(texture2D(a,q+vec2(-w.x,0.)).rgb),F=L(texture2D(a,q+vec2(w.x,0.)).rgb),G=L(texture2D(a,q+vec2(-w.x,w.y)).rgb),I=L(texture2D(a,q+vec2(0.,w.y)).rgb),J=L(texture2D(a,q+w).rgb);return length(vec2(C+2.*F+J-A-2.*D-G,G+2.*I+J-A-2.*B-C));}
void main(){vec2 r=u-ctr;vec3 c=texture2D(a,u).rgb;if(split>0.){c.r=texture2D(a,u+r*split).r;c.b=texture2D(a,u-r*split).b;}
float e=0.,l=L(c);if(ink>0.||mono>0.)e=E(u,p*max(1.,1./(p.y*900.)));
if(ink>0.){float k=smoothstep(.34,.95,e+N(u*vec2(asp,1.)*90.)*.12);c=mix(c,c*(1.-k)+vec3(.05,.03,.09)*k,ink);}
if(dots>0.){float s=132.;vec2 g=mat2(.7071,.7071,-.7071,.7071)*(u*vec2(asp,1.))*s;float d=length(fract(g)-.5),b=1.-l,w=smoothstep(.06,-.06,d-b*.56);c=mix(vec3(l),c,1.+.28*dots);vec3 z=floor(c*6.+.5)/6.;c=mix(c,mix(z*1.07+.015,z*.62+dc*.16,w*.55),dots);}
if(lines>0.){vec2 v=r*vec2(asp,1.);float g=atan(v.y,v.x),q=length(v),f=floor(t*16.)*3.7,s=N(vec2(g*34.,f))*.6+N(vec2(g*90.,f+9.))*.4,m=smoothstep(.56,.76,s+q*.12-.05)*smoothstep(.3,.8,q);c=mix(c,fc,m*min(1.,lines));}
if(mono>0.){float b=smoothstep(.36,.42,l+.1*N(u*vec2(asp,1.)*40.));if(mono>1.5)b=1.-b;b=max(b-smoothstep(.3,.7,e)*(mono>1.5?-1.:1.),0.);vec2 v=r*vec2(asp,1.);float g=atan(v.y,v.x),s=smoothstep(.6,.66,N(vec2(g*24.,floor(t*20.)))+length(v)*.18);b=mix(b,mono>1.5?0.:1.,s*smoothstep(.22,.5,length(v)));c=mix(vec3(.03,.02,.05),mc,clamp(b,0.,1.));}
vec2 v=u-.5;c*=1.-dot(v,v)*.55;c=mix(c,fc,flash)*(1.-dark);gl_FragColor=vec4(c,1.);}`;
export function inkPass() {
  const v = x => ({ value: x }), m = new THREE.ShaderMaterial({ vertexShader: 'varying vec2 u;void main(){u=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: FRAG, depthTest: false, depthWrite: false, toneMapped: false,
    uniforms: { a: v(null), p: v(new THREE.Vector2()), t: v(0), ink: v(0.35), dots: v(0), mono: v(0), lines: v(0), split: v(0), flash: v(0), asp: v(1.6), dark: v(1), fc: v(new THREE.Vector3(1, 1, 1)), dc: v(new THREE.Vector3(0.2, 0.1, 0.3)), mc: v(new THREE.Vector3(1, 1, 1)), ctr: v(new THREE.Vector2(0.5, 0.5)) } });
  return m;
}
/** Cor de tela (sem conversão): o passe trabalha sobre a imagem já convertida. */
export const flatColor = (v, hex) => { const n = new THREE.Color(hex).getHex(); return v.set((n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255); };

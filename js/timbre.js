/* 声澜：主页卡片与开场共用这片光场。丝带只表达音色，不采样音频。 */
(() => {
  'use strict';
  const PI = Math.PI, tau = 2 * PI, { sin, cos } = Math;
  const tint = (rgb, a) => `rgba(${rgb},${a})`;
  const paper = '#070a12';
  // Look.java 里的八对预设色。后两项决定画面中丝带的弯曲和间距。
  const inks = [
    ['79,227,224','140,247,184',1,.86], ['255,143,168','255,192,138',.84,1.24],
    ['111,155,255','189,139,255',1.2,1.55], ['255,93,108','255,157,77',1.32,.74],
    ['116,197,255','211,241,255',.72,1.48], ['255,146,84','255,211,122',.78,.83],
    ['69,212,154','196,236,124',.65,1.12], ['133,147,166','194,204,216',.18,.45]
  ];
  function stops(gradient, list) {
    for (const [n, color] of list) gradient.addColorStop(n, color);
    return gradient;
  }
  function circle(g, x, y, radius, style) {
    g.fillStyle = style; g.beginPath(); g.arc(x,y,radius,0,tau); g.fill();
  }
  function glow(g, x, y, w, h, color, alpha) {
    g.save();g.translate(x,y);g.scale(w,h);
    circle(g,0,0,1,stops(g.createRadialGradient(0,0,0,0,0,1),[[0,tint(color,alpha)],[.42,tint(color,alpha*.46)],[1,tint(color,0)]]));g.restore();
  }
  function logo(g, r) {
    g.save();g.scale(r/28,r/28);g.translate(-12,-12);g.lineCap='round';g.lineWidth=2.4;
    g.strokeStyle='#f3fffe';g.beginPath();
    for(const [x,y,u,v] of [[2,14,3,10],[6,18,9,6],[10,21,14.5,3],[15,18,18,6],[21,14,22,10]]) {g.moveTo(x,y);g.lineTo(u,v);}
    g.stroke();g.restore();
  }
  // 光丝以贝塞尔曲线交织；不使用逐像素的滤镜。
  function silk(g, t, k, fine, strength) {
    const [a,b,amp,spread] = inks[k];
    const n=fine?16:26;
    for(let j=0;j<3;j++) {
      const phase=t*(.54+j*.064)+j*2.14;
      const grad=stops(g.createLinearGradient(-2.8,0,2.8,0),[[0,tint(a,.26)],[.28,tint(j===1?b:a,.84)],[.46,tint(a,.39)],[.66,tint(b,.78)],[1,tint(a,.35)]]);
      g.strokeStyle=grad;
      for(let i=0;i<=n;i++) {
        const u=i/n-.5, lean=u*spread, high=amp*(.89+.28*sin(phase));
        const l=sin(phase+u*2.7),m=cos(phase-u*1.3),y=.23*j-.12;
        g.globalAlpha=strength*(i===0||i===n?.66:.17+.12*(u+.5));
        g.lineWidth=(i%8===0?.009:.0045);
        g.beginPath();g.moveTo(-8,1+lean);
        g.bezierCurveTo(-4,-.2+lean,-3,high*l*1.45+lean,-2.25,y+.73*l+lean*.67);
        g.bezierCurveTo(-1.2,y+1.35*l-lean*.23,-1.3,high*m+lean,.05,.12+lean*.21);
        g.bezierCurveTo(1.25,-high*m-lean,1.44,y-high*l+lean,2.42,y-.84*l+lean*.5);
        g.bezierCurveTo(3.65,y-.5*m-lean*.45,4.5,.46*m-lean,8,lean);g.stroke();
      }
    }
    g.globalAlpha=1;
  }
  function pearl(g, t, k, pulse) {
    const [a,b]=inks[k];g.save();
    glow(g,0,0,1.47,1.47,a,.54);
    circle(g,0,0,1,stops(g.createRadialGradient(-.33,-.64,.04,0,0,1.04),[[0,tint(a,.99)],[.24,'#163e57'],[.56,'#0a1730'],[.87,'#081326'],[1,tint(a,1)]]));
    g.save();g.beginPath();g.arc(0,0,1,0,tau);g.clip();g.globalCompositeOperation='screen';
    glow(g,.25,.83,.95,.54,b,.84);glow(g,-.66,.42,.7,.69,a,.59);
    g.save();g.rotate(-.43+.13*sin(t*.6));g.scale(.52,.63);silk(g,t+1.4,k,true,.95);g.restore();
    g.save();g.rotate(.65+cos(t*.48)*.21);g.scale(.4,.52);silk(g,-t*.7,k,true,.6);g.restore();
    g.globalCompositeOperation='source-over';
    circle(g,0,0,1,stops(g.createRadialGradient(0,0,0,0,0,1),[[0,'#07172bbd'],[.48,'#05122b57'],[.77,'#ffffff00'],[.92,tint(b,.22)],[.975,tint(a,.64)],[1,'#f5ffffee']]));
    g.save();g.translate(-.37+.08*sin(t*.5),-.66);g.rotate(-.4);glow(g,0,0,.52,.17,'233,255,255',.8);g.restore();
    g.fillStyle=stops(g.createLinearGradient(0,-1,0,.14),[[0,'#ffffff6e'],[1,'#ffffff00']]);g.beginPath();g.ellipse(-.19,-.41,.76,.45,-.38,0,tau);g.fill();
    for(const [rr,start,end,alpha,lw] of [[.973,3.38,4.87,.9,.013],[.9,.49,1.71,.58,.012],[.946,3.82,4.46,.75,.006],[.84,5.5,6.04,.55,.008]]) {
      g.beginPath();g.arc(0,0,rr,start+.08*sin(t),end+.08*sin(t));g.strokeStyle=tint('250,255,255',alpha);g.lineWidth=lw;g.stroke();
    }
    g.restore();logo(g,1+.055*pulse);g.restore();
  }
  function layout(w,h,card=false) {
    const wide=card?w/h>1.35:w>=h;
    if(card) return wide?[w*.712,h*.375,Math.min(w*.218,h*.43)]:[w*.5,h*.19,Math.min(w*.293,h*.258)];
    return wide?[w*.716,h*.496,Math.min(h*.302,w*.191)]:[w*.5,h*.304,Math.min(w*.324,h*.184)];
  }
  function make() {
    const dust=Array.from({length:83},(_,i)=>[i*2.39996,1.13+((i*37)%91)/32, .003+((i*57)%43)/5100]);
    // context 已缩放到 CSS 像素；先画在边框内，再让玻璃球探出上沿。
    return function paint(g,w,h,t,k,pos,clip,split=0,pulse=0) {
      const [x,y,r]=pos, [a,b]=inks[k], swell=1+sin(t*1.27)*.014+pulse*.03;
      g.save();if(clip) g.clip(clip);
      g.fillStyle=paper;g.fillRect(0,0,w,h);
      g.translate(x,y);g.scale(r,r);
      glow(g,0,0,3,2.8,a,.19);glow(g,1.05,-.3,2.35,2.45,b,.13);
      g.globalCompositeOperation='screen';
      for(const [angle,rho,s] of dust) {
        const v=angle+t*.036;circle(g,rho*cos(v),rho*sin(v),s,tint(angle%2>1?a:b,.53+.32*sin(t+angle)));
      }
      g.save();g.translate(0,.51+split*.68);g.rotate(-.16);silk(g,t,k,false,1);g.restore();
      for(let j=0;j<4;j++) {
        const f=(t*.16+j/4)%1;g.strokeStyle=tint(a,.4*(1-f)**2);g.lineWidth=.006;g.beginPath();g.arc(0,0,1.05+1.75*f,0,tau);g.stroke();
      }
      g.restore();g.save();g.translate(x,y);g.scale(r,r);
      const angles=[-1.84,-.37,1.29,2.83];
      for(let j=0;j<4;j++){
        const theta=angles[j]+.16*sin(t*.7+j*3)+split*.55, rho=1.21+.19*(j%2)+split*.37;
        const px=cos(theta)*rho,py=sin(theta)*rho,rad=[.051,.092,.036,.075][j]*(1+split*.5);
        glow(g,px,py,rad*2.2,rad*2.2,b,.32);
        circle(g,px,py,rad,stops(g.createRadialGradient(px-rad*.28,py-rad*.52,0,px,py,rad),[[0,'#fff'],[.3,tint(a,.98)],[.78,'#113445'],[1,tint(b,.89)]]));
      }
      g.scale(swell,swell);pearl(g,t,k,pulse);
      const theta=t*.45+4.1;glow(g,cos(theta),sin(theta),.12,.12,'255,255,255',.87);
      g.restore();
    };
  }
  window.Timbre={make,layout,paper,inks};
})();

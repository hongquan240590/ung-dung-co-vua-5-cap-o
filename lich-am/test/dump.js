// In lịch 1900–2100 ra JSON để check.py đối chiếu với thư viện thiên văn ephem
const L=require('../lunar.js'),o=[];
for(let j=L.jd(1,2,1900);j<=L.jd(31,12,2100);j++){const s=L.fromJd(j),l=L.toLunar(s.d,s.m,s.y),b=L.toSolar(l.d,l.m,l.y,l.leap);
 if(!b||L.jd(b.d,b.m,b.y)!==j)throw Error('Đổi ngược sai '+JSON.stringify([s,l,b]));
 if(l.leap&&L.leapMonth(l.y)!==l.m)throw Error('nhuận '+l.y);
 const i=L.info(s.d,s.m,s.y);o.push([j,l.d,l.m,l.y,+l.leap,i.tietStart?i.tiet:''])}
console.log(JSON.stringify(o));

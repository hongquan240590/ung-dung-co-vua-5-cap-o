// node test/voice.js : thử phần hiểu câu nói, coi hôm nay là 27/12/2026 (19/11 âm)
global.Lunar=require('../lunar.js');const hieu=require('../voice.js'),L=Lunar,today=L.jd(27,12,2026);
const evs=[{name:'Giỗ ông nội',t:'am',d:19,m:12},{name:'Sinh nhật mẹ',t:'duong',d:5,m:3}];
const T=[
['Hôm nay bao nhiêu âm?','27/12/2026'],['hôm nay là ngày mấy âm lịch','27/12/2026'],['Ngày mai là ngày bao nhiêu âm','28/12/2026'],['ngày kia','29/12/2026'],['hôm qua âm lịch là ngày nào','26/12/2026'],['hôm kia','25/12/2026'],
['Rằm tháng Giêng năm sau là ngày nào?','20/2/2027'],['rằm tháng bảy','16/8/2027'],['Còn mấy ngày nữa đến Tết','6/2/2027'],['còn bao nhiêu ngày đến tết nguyên đán','6/2/2027'],['tết dương lịch','1/1/2027'],['Tết 2028'.replace('2028','năm 2028'),'26/1/2028'],
['bao giờ đến trung thu','15/9/2027'],['giỗ tổ hùng vương năm 2027 vào thứ mấy','16/4/2027'],['Giao thừa là ngày nào','5/2/2027'],['quốc khánh','2/9/2027'],['ông Công ông Táo','30/1/2027'],
['19 tháng Chạp là ngày bao nhiêu dương','26/1/2027'],['ngày 19 tháng 12 âm lịch là ngày nào','26/1/2027'],['đổi ngày 27/1/2027 sang âm lịch','27/1/2027'],['30/4/2027 là ngày bao nhiêu âm','30/4/2027'],['10 tháng 3 là ngày nào dương lịch','16/4/2027'],
['mùng một tháng mười năm 2027','29/10/2027'],['mười lăm tháng tám âm','15/9/2027'],['hai mươi ba tháng chạp','30/1/2027'],['mùng 8 tháng 3','8/3/2027'],['mùng 5 tháng 5','9/6/2027'],['ngày hai mươi tháng mười','20/10/2027'],
['ngày 18 tháng 5 nhuận năm 2028','10/7/2028'],['rằm tới','22/1/2027'],['mùng một tới là ngày nào','8/1/2027'],['rằm tháng sau','22/1/2027'],['ngày 20 tháng sau','20/1/2027'],['10 ngày nữa là ngày bao nhiêu','6/1/2027'],['hai tuần nữa','10/1/2027'],
['thứ bảy tuần sau','2/1/2027'],['thứ 6 tuần sau là ngày mấy âm','1/1/2027'],['thứ hai tới','28/12/2026'],['chủ nhật','27/12/2026'],['khi nào giỗ ông nội','26/1/2027'],['sinh nhật mẹ còn bao nhiêu ngày','5/3/2027'],
['mở tháng 3 năm 2027','T3/2027'],['xem lịch tháng sau','T1/2027'],['xem tháng chạp','T1/2027'],['tháng mười năm 2027','T10/2027'],
['Thêm giỗ ông ngoại ngày 19 tháng Chạp','+Giỗ ông ngoại|am|19/12'],['thêm giỗ bà Lan 5 tháng 3','+Giỗ bà Lan|am|5/3'],['Thêm sinh nhật con Minh Anh ngày 12 tháng 8','+Sinh nhật con Minh Anh|duong|12/8'],['Tạo sự kiện họp lớp ngày mai','+Họp lớp|duong|28/12'],
['nhắc tôi nộp báo cáo ngày 15 tháng 1','+Nộp báo cáo|duong|15/1'],['Thêm ngày cưới anh Hai vào mùng 6 tháng Giêng','+Cưới anh Hai|am|6/1'],['thêm sinh nhật bố 10/2 âm lịch','+Sinh nhật bố|am|10/2'],['Thêm giỗ cụ Năm','+Giỗ cụ Năm|am|?'],['ghi giỗ cụ Mai ngày rằm tháng bảy','+Giỗ cụ Mai|am|15/7'],
['bật nhạc lên','null'],['ngày 32 tháng 1','null'],['ngày 31 tháng 2','null'],['',"null"]];
let bad=0;for(const [q,w] of T){const r=hieu(q,{today,evs});const g=!r?'null':r.act==='go'?(s=>`${s.d}/${s.m}/${s.y}`)(L.fromJd(r.j)):r.act==='month'?`T${r.m}/${r.y}`:`+${r.name}|${r.t}|${r.ok?r.d+'/'+r.m:'?'}`;if(g!==w){bad++;console.log('SAI',q,'→',g,'cần',w)}}
console.log(T.length,'câu, sai',bad);process.exit(bad?1:0);

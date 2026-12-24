// Excel: таблица листа рисуется целиком — у каждой ячейки рамка (и у пустых), ряд на всю ширину объединён,
// рамка таблицы и линия под шапкой — толстые, внутренние линии — тонкие, текст вне таблицы — без рамок.
const L=require('./lib'),cp=require('child_process'),fs=require('fs');
(async()=>{const{page,ok,done}=await L.open({});
 const b64=await page.evaluate(async()=>{const W=1000,H=1400,R=[],h=(y,t)=>R.push({x0:100,y0:y,x1:900,y1:y,t}),v=(x,y0,y1,t)=>R.push({x0:x,y0,x1:x,y1,t});
   h(200,6);h(260,2);h(320,6);h(400,2);h(480,2);h(560,6);v(100,200,560,6);v(900,200,560,6);for(const x of[160,600,750])v(x,260,560,2);
   const ln=(t,x,base,b)=>({t,x,y:base-20,w:t.length*12,h:26,fs:26,base,off:.835,sx:1,b:!!b});
   const o={W,H,rules:R,lines:[ln('Заголовок над таблицей',100,150),ln('Магазин, адрес, телефон',120,240),ln('Товар',170,300,1),ln('Кол-во',610,300,1),ln('Цена',760,300,1),
     ln('Гипсокартон',170,350),ln('12 листов',170,385),ln('7',610,350),ln('151,55',760,350),ln('Профиль',170,430),ln('29,40',760,430),ln('Примечание под таблицей',100,620)]};
   const z=ocrXlsx([{ocr:o,txt:''}]),u=new Uint8Array(await z.arrayBuffer());let s='';for(const c of u)s+=String.fromCharCode(c);return btoa(s)});
 const f=L.path.join(L.DATA,'grid.xlsx');fs.writeFileSync(f,Buffer.from(b64,'base64'));
 const r=JSON.parse(cp.execFileSync('python3',['-c',`
import openpyxl,json,sys
ws=openpyxl.load_workbook(sys.argv[1]).active
g=lambda c:[c.border.left.style,c.border.right.style,c.border.top.style,c.border.bottom.style]
rows=[[ (str(c.value) if c.value is not None else '') for c in r] for r in ws.iter_rows()]
tab=[r for r in ws.iter_rows() if any(x.border.top.style for x in r)]
print(json.dumps({'rows':rows,'merged':[str(m) for m in ws.merged_cells.ranges],'nt':len(tab),'allb':all(all(x.border.top.style and x.border.bottom.style for x in r) for r in tab),
 'e':g(ws['B5']),'tl':g(ws['A2']),'hdr':g(ws['B3']),'out':[g(ws['A1']),g(ws['A7'])],'v':ws['D4'].value,'wrap':ws['B4'].value}))`,f]).toString());
 ok('5 рядов таблицы (последний пустой), у всех ячеек рамка сверху и снизу (и у пустых)',r.nt===5&&r.allb,JSON.stringify(r.rows));
 ok('пустая ячейка таблицы тоже обведена',r.e.every(Boolean),JSON.stringify(r.e));
 ok('ряд на всю ширину — объединённая ячейка A2:D2',r.merged.includes('A2:D2'),JSON.stringify(r.merged));
 ok('рамка таблицы толстая (верх и левый край)',r.tl[0]==='medium'&&r.tl[2]==='medium',JSON.stringify(r.tl));
 ok('под шапкой толстая линия, между колонками тонкая',r.hdr[3]==='medium'&&r.hdr[0]==='thin',JSON.stringify(r.hdr));
 ok('текст вне таблицы без рамок',r.out.every(b=>b.every(x=>!x)),JSON.stringify(r.out));
 ok('числа — числами, две строки в ячейке сохранены',r.v===151.55&&/Гипсокартон\n12 листов/.test(r.wrap),r.v+' '+JSON.stringify(r.wrap));
 await done()})();

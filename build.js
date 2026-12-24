const fs=require('fs'),d=__dirname+'/';fs.writeFileSync(d+'index.html',fs.readFileSync(d+'ui.html','utf8').replace('//ENGINE//',()=>fs.readFileSync(d+'engine.js','utf8')));

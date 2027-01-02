const fs=require('fs'),d=__dirname+'/',doc=f=>fs.readFileSync(d+f,'utf8');
const phan={'//ENGINE//':'engine.js','//PUZZLES//':'puzzles.js','//HOC//':'hoc.js'};
fs.writeFileSync(d+'index.html',doc('ui.html').replace(/\/\/(ENGINE|PUZZLES|HOC)\/\//g,k=>doc(phan[k])));

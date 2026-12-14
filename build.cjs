// Build the portable double-click edition using only Node's standard library.
const fs = require('node:fs');
const path = require('node:path');
const read = file => fs.readFileSync(path.join(__dirname, file),'utf8');
const inline = process.argv.includes('--embed-music');
const previews = fs.readdirSync(path.join(__dirname,'art')).filter(name=>/^track-\d+\.webp$/.test(name));
const pics = Array.from({length:previews.length}, (_,i) =>
  'data:image/webp;base64,' + fs.readFileSync(path.join(__dirname,'art','track-'+i+'.webp')).toString('base64'));
const page = read('index.html')
  .replace(/<link rel="stylesheet" href="([\w-]+\.css)">/g,(_,file) =>
    '<style>\n'+read(file).replace(/art\/(lobby|collection)\.webp/g,img=>
      'data:image/webp;base64,'+fs.readFileSync(path.join(__dirname,img)).toString('base64'))+'\n</style>')
  .replace(/<script src="([^"]+)"><\/script>/g,(_,file) => {
    let src = read(file);
    if(file==='radio.js' && inline){
      const tracks={};
      for(const name of fs.readdirSync(path.join(__dirname,'music'))){
        if(name.endsWith('.mp3')){
          const key='music/'+name;
          tracks[key]=fs.readFileSync(path.join(__dirname,key)).toString('base64');
        }
      }
      src='window.RaceAudioData='+JSON.stringify(tracks)+';\n'+src;
    }
    if(file==='game.js'){
      src = 'const previews='+JSON.stringify(pics)+';\n'+src.replace("'url(\"art/track-'+i+'.webp\")'", "'url(\"'+previews[i]+'\")'");
      if(src.includes('art/track-'))throw Error('Failed to embed previews');
    }
    if(file==='vendor/three.min.js')src='/*\n'+read('vendor/LICENSE')+'*/\n'+src;
    return '<script>\n'+src.replace(/<\/script/gi,'<\\/script')+'\n</script>';
  });
fs.writeFileSync(path.join(__dirname,inline?'逐风竞速-音乐版.html':'逐风竞速.html'),page);
console.log('Built offline game ('+Buffer.byteLength(page)+' bytes)');

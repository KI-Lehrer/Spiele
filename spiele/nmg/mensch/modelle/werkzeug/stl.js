const fs=require('fs');
exports.readStl=f=>{const b=fs.readFileSync(f);const n=b.readUInt32LE(80);const pos=new Float32Array(n*9);for(let i=0;i<n;i++){const o=84+i*50+12;for(let k=0;k<9;k++)pos[i*9+k]=b.readFloatLE(o+k*4);}return pos;};

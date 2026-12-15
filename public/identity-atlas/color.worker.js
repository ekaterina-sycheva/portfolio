import { extractPalette } from './color.js';
self.onmessage=e=>{try{self.postMessage({id:e.data.id,result:extractPalette(new Uint8ClampedArray(e.data.buffer),e.data.k)});}catch(error){self.postMessage({id:e.data.id,error:error.message});}};

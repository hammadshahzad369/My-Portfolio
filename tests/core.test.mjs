import {test} from 'node:test';
import assert from 'node:assert/strict';
import {youtubeId,safeImage,readingTime,validatePost,imageLine,safeLink} from '../blog/core.js';
test('YouTube URLs are restricted to real HTTPS YouTube hosts and IDs',()=>{
 for(const url of ['https://youtu.be/dQw4w9WgXcQ','https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=5','https://youtube.com/shorts/dQw4w9WgXcQ'])assert.equal(youtubeId(url),'dQw4w9WgXcQ');
 for(const url of ['javascript:alert(1)','https://youtube.com.evil.test/watch?v=dQw4w9WgXcQ','http://youtu.be/dQw4w9WgXcQ','https://youtu.be/invalid'])assert.equal(youtubeId(url),'');
});
test('unsafe cover URLs are rejected',()=>{assert.equal(safeImage('javascript:alert(1)'),'');assert.equal(safeImage('data:text/html,test'),'');assert.equal(safeImage('https://example.com/image.jpg'),'https://example.com/image.jpg');});
test('post validation catches invalid article data',()=>{
 const p={title:'Hello',excerpt:'Summary',body:'Article',category:'Code',coverUrl:'',youtubeUrl:'',status:'draft'};
 assert.equal(validatePost(p),p);
 for(const patch of [{title:''},{body:''},{status:'private'},{youtubeUrl:'https://evil.test/a'},{coverUrl:'http://example.com/x'},{excerpt:'a'.repeat(401)}])assert.throws(()=>validatePost({...p,...patch}));
});
test('reading time rounds up',()=>assert.equal(readingTime('word '.repeat(201)),2));
test('image lines need an HTTPS URL',()=>{
 assert.deepEqual(imageLine('![With a friend](https://example.com/a.webp)'),{caption:'With a friend',src:'https://example.com/a.webp'});
 for(const l of ['![x](javascript:alert(1))','![x](http://example.com/a.jpg)','text ![x](https://example.com/a.jpg)','plain line'])assert.equal(imageLine(l),null);
});
test('uploaded photo references are accepted, lookalikes are not',()=>{
 assert.equal(safeImage('img:AbC123xyz'),'img:AbC123xyz');
 for(const bad of ['img:','img:../x','img:a b','img:'+'a'.repeat(41)])assert.equal(safeImage(bad),'');
 assert.deepEqual(imageLine('![Team](img:AbC123)'),{caption:'Team',src:'img:AbC123'});
 const p={title:'Hello',excerpt:'Summary',body:'Article',category:'Code',coverUrl:'img:AbC123',youtubeUrl:'',status:'draft'};
 assert.equal(validatePost(p),p);
});
test('links must be https or mailto',()=>{
 assert.equal(safeLink('https://unsak.vercel.app/'),'https://unsak.vercel.app/');
 assert.equal(safeLink('mailto:a@b.com'),'mailto:a@b.com');
 for(const bad of ['javascript:alert(1)','http://x.com','data:text/html,x'])assert.equal(safeLink(bad),'');
});

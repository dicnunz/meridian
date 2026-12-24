import {createRequire} from 'node:module'
import {writeFileSync, readFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
const {chromium}=createRequire(new URL('../meridian2/package.json',import.meta.url))('playwright')
const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--disable-background-networking','--disable-extensions']})
try{
const page=await browser.newPage({viewport:{width:1050,height:755}})
const list=['flight','cover','rails','piano','trains','pair','whalelight','wild','arch','pond','lucent','pat']
await page.setContent('<style>body{margin:0;background:#16313b;display:grid;grid-template-columns:repeat(3,1fr);color:white}img{width:100%}span{position:absolute;padding:.3em;background:#091821}</style>'+list.map(f=>'<div><span>'+f+'</span><img src="data:image/jpeg;base64,'+readFileSync('../meridian2/guide/plates/'+f+'.jpg','base64')+'"></div>').join(''))
await page.screenshot({path:'reference.jpg',fullPage:true})
}finally{await browser.close()}

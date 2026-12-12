import {readFileSync} from 'node:fs'
import {stripTypeScriptTypes} from 'node:module'
import assert from 'node:assert/strict'
const {fresh,stats,blank}=await import('data:text/javascript;base64,'+Buffer.from(stripTypeScriptTypes(readFileSync('model.ts','utf8'))).toString('base64'))
const p=fresh()
const set=(kg,reps,extra={})=>({...blank(),done:true,kg,reps,...extra})
const check=(id,...sets)=>stats({items:[{id,sets}]},p)
assert.equal(check(0,set(40,12),set(45,10),set(50,8),set(70,5,{warm:true}),set(30,5,{done:false})).volume,1330)
assert.equal(check(11,set(0,60)).seconds,60)
assert.equal(check(6,set(5,8)).volume,80)
assert.equal(check(16,set(20,5,{body:60})).volume,200)
assert.equal(check(15,set(5,5,{body:60})).volume,325)
console.log('Volume and exercise modes passed')

import {registerHooks} from 'node:module'
import {readFileSync} from 'node:fs'
registerHooks({load(url,ctx,next){if(/\/(mine-cards|mine-life)\.js$/.test(url))return {shortCircuit:true,format:'module',source:readFileSync('../lead-c/'+url.split('/').pop(),'utf8')};return next(url,ctx)}})

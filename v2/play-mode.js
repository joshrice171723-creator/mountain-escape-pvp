export const soloMode=globalThis.document?.documentElement?.dataset?.mode==='solo'
export const devSlot=soloMode&&new URLSearchParams(globalThis.location?.search).get('profile')==='dev'
export const normalKey='wilds-save-v2'
export const soloKey=devSlot?normalKey+'-dev':normalKey

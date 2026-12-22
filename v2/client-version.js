export const clientVersion=typeof __CLIENT_VERSION__==='string'?__CLIENT_VERSION__:'source'
export const releaseLabel=clientVersion==='source'?'Source':'V.'+clientVersion.split('.').at(-1)
export const clientStamp=typeof __PRIVATE_BUILD__==='string'?__PRIVATE_BUILD__.slice(0,8):'source'

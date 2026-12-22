"""Bundle the server beside an unchanged private client. Run on the pinned Linux build host."""
import hashlib
import re
import subprocess
import sys
import tempfile
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
VERSION = 'node-v24.22.3-win-x64'
# https://nodejs.org/dist/v24.22.3/SHASUMS256.txt
RUNTIME_HASH = 'e612af99f626ab415ea225af6bce5c971feb448cb5cae250bb1c3fa50c5f7d9f'
CMD = """@echo off
setlocal
title Mountain Escape PvP{title}
set "NODE_OPTIONS="
set "NODE_PATH="
"%~dp0app\\node.exe" "%~dp0app\\launch.mjs"{flag}
if errorlevel 1 (
  echo {hint}
  pause
  exit /b 1
)
"""
RECOVERY = """@echo off
setlocal
title Mountain Escape PvP - Save Recovery
set "NODE_OPTIONS="
set "NODE_PATH="
"%~dp0app\\node.exe" "%~dp0app\\recovery.mjs"
set "result=%errorlevel%"
pause
exit /b %result%
"""

def digest(data):
    return hashlib.sha256(data).hexdigest()

def write_notices(archive, runtime):
    archive.writestr('app/Node-LICENSE.txt',runtime.read(VERSION+'/LICENSE'))
    archive.write(HERE/'Notices.txt','Notices.txt')
    for name in ('Earcut-ISC.txt','Apache-2.0.txt'):
        archive.write(HERE/'Notices'/name,'Notices/'+name)
    for source, destination in (
        ('ws/LICENSE', 'app/ws-LICENSE.txt'),
        ('three/LICENSE', 'Notices/Three-MIT.txt'),
        ('@fontsource/cinzel/LICENSE', 'Notices/Cinzel-OFL.txt'),
        ('@fontsource/barlow-condensed/LICENSE', 'Notices/Barlow-Condensed-OFL.txt'),
        ('esbuild/LICENSE.md', 'Notices/esbuild-MIT.txt')
    ):
        archive.write(ROOT/'node_modules'/source,destination)

def package(stage, runtime, output):
    if output.suffix != '.zip' or output.exists():
        raise ValueError('Choose an unused .zip output path.')
    if digest(runtime.read_bytes()) != RUNTIME_HASH:
        raise ValueError('Unexpected Node runtime hash.')
    client = (stage/'Riftmarch.html').read_bytes()
    revision = (stage/'private-build.txt').read_bytes().strip()
    if not re.fullmatch(rb'[0-9a-f-]{36}', revision) or revision not in client:
        raise ValueError('Missing or mismatched game revision.')
    with tempfile.TemporaryDirectory(dir=output.parent) as temp:
        bundle = Path(temp)/'server.mjs'
        subprocess.run([ROOT/'node_modules/.bin/esbuild', 'server.mjs', '--bundle', '--platform=node',
                        '--target=node24', '--format=esm', '--minify-whitespace', '--legal-comments=inline',
                        '--banner:js=import {createRequire} from "node:module";const require=createRequire(import.meta.url);',
                        '--outfile='+str(bundle)], cwd=ROOT, check=True)
        subprocess.run(['node','--check',bundle],check=True)
        archive = Path(temp)/'portable.zip'
        with ZipFile(runtime) as node, ZipFile(archive, 'w', compression=ZIP_DEFLATED, compresslevel=2, strict_timestamps=False) as z:
            cmd = CMD.replace('\n','\r\n')
            z.writestr('Mountain Escape PvP.cmd', cmd.format(title='', flag='',
                       hint='Check that no other copy is running and local port 43188 is available.'))
            z.writestr('Second local test player.cmd', cmd.format(title=' - Player 2', flag=' --player-two',
                       hint='Keep the first game open while testing a second player.'))
            z.writestr('Save Recovery.cmd', RECOVERY.replace('\n','\r\n'))
            z.write(HERE/'recovery.mjs','app/recovery.mjs')
            z.writestr('app/node.exe',node.read(VERSION+'/node.exe'))
            write_notices(z,node)
            z.write(HERE/'launch.mjs','app/launch.mjs')
            z.write(HERE/'Play.txt','Play.txt')
            z.write(bundle,'app/server.mjs')
            z.write(ROOT/'sunset.webp','app/sunset.webp')
            for asset in sorted((ROOT/'studio').glob('*.glb')):
                if asset.is_symlink() or not re.fullmatch(r'studio-[a-z0-9-]+[.]glb', asset.name):
                    raise ValueError('Unexpected studio file.')
                z.write(asset,'app/studio/'+asset.name)
            z.writestr('app/stage/Riftmarch.html',client)
            z.writestr('app/stage/private-build.txt',revision)
        with ZipFile(archive) as z:
            if z.testzip() is not None:
                raise ValueError('Archive verification failed.')
        archive.rename(output)
    print('Revision',revision.decode(), 'client SHA256', digest(client))
    print('Package SHA256',digest(output.read_bytes()),output)

if __name__ == '__main__':
    if len(sys.argv)!=4:
        raise SystemExit('Usage: python3 desktop/package.py STAGE NODE_WIN_X64_ZIP OUTPUT_ZIP')
    package(*(Path(arg).resolve() for arg in sys.argv[1:]))

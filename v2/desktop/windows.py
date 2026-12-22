"""Create a private, offline Windows depot. Does not upload or call Steam."""
import hashlib, json, re, subprocess, sys, tempfile
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
from package import HERE, ROOT, digest, RUNTIME_HASH, VERSION

ELECTRON='45.8.2'
WINDOWS_SHA='995589212d0daceb6e37e828dcc565765c343aba9bf2b7acbc4f912c8b1be3b3'
def build(stage, portable, node, runtime, output, tools):
    if output.exists() or output.suffix!='.zip':
        raise ValueError('Select an unused archive path')
    if digest(runtime.read_bytes())!=WINDOWS_SHA or digest(node.read_bytes())!=RUNTIME_HASH:
        raise ValueError('Unverified runtime')
    subprocess.run(['node','--check',HERE/'windows.cjs'],check=True)
    rev=(stage/'private-build.txt').read_bytes().strip()
    if rev not in (stage/'Riftmarch.html').read_bytes():
        raise ValueError('Bad stage')
    match=re.search(rb'<!-- private-release: (\d+) -->\s*$',(stage/'Riftmarch.html').read_bytes())
    if not match:
        raise ValueError('Missing release number')
    number=match[1].decode()
    with tempfile.TemporaryDirectory(dir=output.parent) as temp, ZipFile(runtime) as electron, ZipFile(portable) as game, ZipFile(node) as official:
        if game.read('app/node.exe')!=official.read(VERSION+'/node.exe'):
            raise ValueError('Bad bundled Node')
        if game.read('app/stage/Riftmarch.html')!=(stage/'Riftmarch.html').read_bytes() or game.read('app/stage/private-build.txt').strip()!=rev:
            raise ValueError('Wrong portable build')
        # Brand the original unsigned Windows executable. Keep the third-party notices.
        work=Path(temp)
        (work/'electron.exe').write_bytes(electron.read('electron.exe'))
        subprocess.run(['node',HERE/'brand.cjs',work/'electron.exe',tools/'mountain.ico',
                        work/'game.exe',tools,number],check=True)
        with ZipFile(output,'x',compression=ZIP_DEFLATED,compresslevel=3) as depot:
            for file in electron.namelist():
                if file.endswith('/') or file=='resources/default_app.asar':
                    continue
                dst='Mountain Escape PvP.exe' if file=='electron.exe' else file
                depot.writestr(dst,(work/'game.exe').read_bytes() if file=='electron.exe' else electron.read(file))
            for file in game.namelist():
                if file in ('app/launch.mjs','app/recovery.mjs','Play.txt') or file.endswith('.cmd'):
                    continue
                data=game.read(file)
                dst=file.replace('app/','resources/game/',1) if file.startswith('app/') else file
                if file=='Notices.txt':
                    data=data.replace(b'app/',b'resources/game/')+b'\nElectron 45.8.2 license in LICENSE. Chromium notices in LICENSES.chromium.html.\n'
                depot.writestr(dst,data)
            depot.write(HERE/'recovery.mjs','resources/game/recovery.mjs')
            depot.writestr('Backup and Restore.cmd','\r\n'.join([
                '@echo off',
                'setlocal DisableDelayedExpansion',
                'title Mountain Escape PvP - Backup and Restore',
                'echo Close both game windows before continuing.',
                'echo 1. Main player',
                'echo 2. Second player',
                'echo Q. Cancel',
                'choice /C 12Q /N /M "Select player: "',
                'if errorlevel 3 exit /b',
                'if errorlevel 2 goto second',
                'if not errorlevel 1 exit /b',
                '"%~dp0resources\\game\\node.exe" "%~dp0resources\\game\\recovery.mjs" --windows',
                'goto done',
                ':second',
                '"%~dp0resources\\game\\node.exe" "%~dp0resources\\game\\recovery.mjs" --second-player',
                ':done',
                'set "result=%errorlevel%"',
                'pause',
                'exit /b %result%',
                ''
            ]))
            depot.write(HERE/'windows.cjs','resources/app/windows.cjs')
            depot.write(tools/'shortcut-256.png','resources/app/shield.png')
            depot.writestr('resources/app/package.json',json.dumps({
                'name':'mountain-escape-pvp','version':'0.'+number+'.0','main':'windows.cjs',
                'productName':'Mountain Escape PvP','private':True
            }))
    with ZipFile(output) as check:
        names=set(check.namelist())
        required={'Mountain Escape PvP.exe','LICENSE','LICENSES.chromium.html','resources/app/windows.cjs',
          'resources/game/server.mjs','resources/game/stage/Riftmarch.html','resources/game/node.exe',
          'resources/game/recovery.mjs','Backup and Restore.cmd'}
        if len({n.casefold() for n in names})!=len(check.namelist()):
            raise ValueError('Duplicate installation path')
        if required-names or check.testzip() is not None or any((n.lower().endswith('.cmd') and n!='Backup and Restore.cmd') or n.endswith(('.sqlite','.log','.pem')) or 'test-player' in n for n in names):
            raise ValueError('Unexpected or missing depot content')
        print(rev.decode(),len(names),'files',output.stat().st_size,'bytes')
    print(hashlib.file_digest(output.open('rb'),'sha256').hexdigest(),output)

if __name__=='__main__':
    build(*(Path(a).resolve() for a in sys.argv[1:]))

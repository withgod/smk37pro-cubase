#!/usr/bin/env python3
"""Install only this MIDI Remote driver; archive the conflicting GUI driver."""
import argparse
import datetime
import hashlib
import json
import os
from pathlib import Path
import shutil


def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--root',type=Path,default=Path.home()/'Documents/Steinberg/Cubase/MIDI Remote')
    parser.add_argument('--dry-run',action='store_true')
    parser.add_argument('--restore',type=Path,help='Restore a backup manifest, refusing modified destinations')
    args=parser.parse_args()
    root=args.root.expanduser().resolve()
    if not (root/'Driver Scripts').is_dir():
        parser.error('Driver Scripts does not exist; open MIDI Remote in Cubase first')
    if args.restore:
        backup=args.restore.expanduser().resolve()
        manifest=json.loads((backup/'manifest.json').read_text())
        if manifest['root']!=str(root):parser.error('Backup belongs to a different root')
        # Preflight all files before changing anything.
        for entry in manifest['files']:
            target=root/entry['target']
            if target.is_symlink():parser.error('Refusing symlink: '+str(target))
            allowed={entry['installedSha256']} if entry.get('installedSha256') else set()
            if entry.get('backup'):allowed.add(digest(backup/entry['backup']))
            # Also accept untouched originals after an interrupted installation,
            # or files already restored by a previous restoration attempt.
            if target.exists() and digest(target) not in allowed:
                parser.error('Destination changed since installation: '+str(target))
        for entry in reversed(manifest['files']):
            target=root/entry['target']
            print('RESTORE',target)
            if args.dry_run:continue
            if entry.get('backup'):
                target.parent.mkdir(parents=True,exist_ok=True)
                shutil.copy2(backup/entry['backup'],target)
            elif target.exists():target.unlink()
        print('Restart Cubase normally or Reload Scripts; no Cubase process was stopped.')
        return
    source=Path(__file__).resolve().parents[1]/'src'
    target=root/'Driver Scripts/Local/MWAVE/SMK37Pro'
    legacy=root/'Driver Scripts/Local/MWAVE/SMK37 Pro/MWAVE_SMK37 Pro.json'
    plan=[]
    for name in ['MWAVE_SMK37Pro.js','config.js']:
        src=source/name; dst=target/name
        if not src.is_file():parser.error('Missing source '+str(src))
        if dst.is_symlink():parser.error('Refusing symlink '+str(dst))
        if not dst.exists() or digest(src)!=digest(dst):plan.append((src,dst))
    if legacy.is_symlink():parser.error('Refusing symlink '+str(legacy))
    if not plan and not legacy.exists():
        print('Already installed; no files changed.');return
    for src,dst in plan:print('INSTALL',dst)
    if legacy.exists():print('ARCHIVE conflicting GUI surface',legacy)
    if args.dry_run:return
    stamp=datetime.datetime.now(datetime.timezone.utc).strftime('%Y%m%dT%H%M%S%fZ')
    backup=root/'SMK37Pro Backups'/stamp
    backup.mkdir(parents=True,exist_ok=False)
    manifest={'root':str(root),'files':[]}
    for src,dst in plan:
        entry={'target':str(dst.relative_to(root)),'installedSha256':digest(src)}
        if dst.exists():
            save=Path('files')/dst.relative_to(root)
            (backup/save).parent.mkdir(parents=True,exist_ok=True)
            shutil.copy2(dst,backup/save);entry['backup']=str(save)
        manifest['files'].append(entry)
    if legacy.exists():
        save=Path('files')/legacy.relative_to(root)
        (backup/save).parent.mkdir(parents=True,exist_ok=True)
        shutil.copy2(legacy,backup/save)
        manifest['files'].append({'target':str(legacy.relative_to(root)),'backup':str(save)})
    # Persist rollback data BEFORE mutating any target.
    (backup/'manifest.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+'\n')
    for src,dst in plan:
        dst.parent.mkdir(parents=True,exist_ok=True)
        temp=dst.with_name(dst.name+'.install-tmp')
        with temp.open('xb') as out:out.write(src.read_bytes())
        os.replace(temp,dst)
    if legacy.exists():legacy.unlink()  # recoverable exact copy above, outside Driver Scripts
    print('Backup:',backup)
    print('Installed. Reload Scripts or restart Cubase normally. Do not create a second surface on the same port.')


if __name__=='__main__':main()

import importlib.util
import json
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest

PACKAGE=Path(__file__).resolve().parents[1]
INSTALL=PACKAGE/'scripts/install.py'


class Installation(unittest.TestCase):
    def test_backup_idempotence_and_restore(self):
        with tempfile.TemporaryDirectory() as directory:
            root=Path(directory)
            legacy=root/'Driver Scripts/Local/MWAVE/SMK37 Pro/MWAVE_SMK37 Pro.json'
            legacy.parent.mkdir(parents=True)
            legacy.write_text('{"original":true}')
            settings=root/'User Settings/old.json'
            settings.parent.mkdir();settings.write_text('unchanged')
            command=[sys.executable,str(INSTALL),'--root',str(root)]
            subprocess.run(command+['--dry-run'],check=True,capture_output=True)
            self.assertTrue(legacy.exists())
            subprocess.run(command,check=True,capture_output=True)
            self.assertFalse(legacy.exists())
            driver=root/'Driver Scripts/Local/MWAVE/SMK37Pro/MWAVE_SMK37Pro.js'
            self.assertEqual(driver.read_bytes(),(PACKAGE/'src/MWAVE_SMK37Pro.js').read_bytes())
            backups=list((root/'SMK37Pro Backups').iterdir());self.assertEqual(len(backups),1)
            result=subprocess.run(command,check=True,capture_output=True,text=True)
            self.assertIn('Already installed',result.stdout)
            self.assertEqual(len(list((root/'SMK37Pro Backups').iterdir())),1)
            self.assertEqual(settings.read_text(),'unchanged')
            original=driver.read_bytes();driver.write_text('user modification')
            result=subprocess.run(command+['--restore',str(backups[0])],capture_output=True)
            self.assertNotEqual(result.returncode,0)
            self.assertEqual(driver.read_text(),'user modification')
            driver.write_bytes(original)
            subprocess.run(command+['--restore',str(backups[0])],check=True,capture_output=True)
            self.assertEqual(legacy.read_text(),'{"original":true}')
            self.assertFalse(driver.exists())
            self.assertEqual(settings.read_text(),'unchanged')
            subprocess.run(command+['--restore',str(backups[0])],check=True,capture_output=True)
            self.assertEqual(legacy.read_text(),'{"original":true}')

    def test_preserves_previous_custom_driver(self):
        with tempfile.TemporaryDirectory() as directory:
            root=Path(directory);target=root/'Driver Scripts/Local/MWAVE/SMK37Pro'
            target.mkdir(parents=True);(target/'config.js').write_text('previous config')
            cmd=[sys.executable,str(INSTALL),'--root',str(root)]
            subprocess.run(cmd,check=True,capture_output=True)
            backup=next((root/'SMK37Pro Backups').iterdir())
            subprocess.run(cmd+['--restore',str(backup)],check=True,capture_output=True)
            self.assertEqual((target/'config.js').read_text(),'previous config')


class PresetInspection(unittest.TestCase):
    def test_rejects_unknown_files(self):
        spec=importlib.util.spec_from_file_location('inspector',PACKAGE/'scripts/inspect-preset.py')
        inspector=importlib.util.module_from_spec(spec);spec.loader.exec_module(inspector)
        with tempfile.TemporaryDirectory() as directory:
            path=Path(directory)/'unknown.smk37';data=bytes(18915);path.write_bytes(data)
            with self.assertRaises(ValueError):inspector.inspect(path)
            self.assertEqual(path.read_bytes(),data)


if __name__=='__main__':unittest.main()

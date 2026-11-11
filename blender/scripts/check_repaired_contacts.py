from pathlib import Path
f=Path(__file__).with_name('check_connections.py')
exec(compile(f.read_text().split('failures=[]')[0],str(f),'exec'))
failures=[]
for suffix in ['', '-head', '-wide', '-multi']:
 for accent in (['scalloped-u-cut'] if suffix else ['pave','micro-pave','shared-prong','channel','bar','bezel-accents','flush-accents','scalloped-u-cut']):
  failures+=check(['components/fitted/vintage-'+accent+suffix+'.glb','components/accents-'+accent+suffix+'.glb'])
 failures+=check(['components/fitted/knife-edge-channel'+suffix+'.glb','components/accents-channel'+suffix+'.glb'])
if failures:raise RuntimeError(str(failures))
print('ALL_REPAIRED_CONTACTS_PASS')

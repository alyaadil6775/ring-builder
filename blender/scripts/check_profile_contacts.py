from pathlib import Path
f=Path(__file__).with_name('check_connections.py')
exec(compile(f.read_text().split('failures=[]')[0],str(f),'exec'))
failures=[]
for profile in ['flat','soft-square','wide','reverse-tapered','vintage','knife-edge']:
 for accent in ['pave','micro-pave','shared-prong','channel','bar','bezel-accents','flush-accents','scalloped-u-cut']:
  failures+=check(['components/fitted/'+profile+'-'+accent+'.glb','components/accents-'+accent+'.glb'])
if failures:raise RuntimeError(str(failures))
print('ALL_PROFILE_CONTACTS_PASS')

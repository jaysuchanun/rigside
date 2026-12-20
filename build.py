"""Bundle src/ into one self-contained page, and copy it into the iPhone app."""
import pathlib
r=pathlib.Path(__file__).parent;s=r/'src'
js='\n'.join((s/f).read_text() for f in['catalog.js','proto.js','sim.js','device.js','ui.js']).replace('</script','<\\/script')
out=(s/'index.html').read_text().replace('/*CSS*/',(s/'style.css').read_text()).replace('/*JS*/',js)
for d in['docs','dist','ios/Rigside.swiftpm/Resources']:
  (r/d).mkdir(parents=True,exist_ok=True);(r/d/'index.html').write_text(out)
(r/'docs/sw.js').write_text((s/'sw.js').read_text())
print(len(out)//1024,'KB')

s=open('src/shell.html').read()
for k,f in [('US','us.js'),('DATA','data.js'),('LES','lessons.js'),('APP','app.js')]:
    s=s.replace('/*%s*/'%k, open('src/'+f).read())
open('index.html','w').write(s)
# "Where to Deliver" tool: loaded by the atlas tab, also opens on its own
open('deliver.html','w').write(open('src/deliver.html').read())

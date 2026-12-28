const run=require('./narrow.cjs');
for(const hz of [30,60])for(const off of [0,.4,.5,.52,.54,.55,.56,.57,.58,.6,-.56])for(const deg of [45,60])console.log(JSON.stringify(run('ogre',hz,deg,.7,off,90)));
for(const kind of ['posts','straight'])for(const flags of ['','&r27nar=0'])for(const k of ['ogre','igolem','yeti'])console.log(JSON.stringify(run(k,30,45,.56,0,30,flags,kind)));

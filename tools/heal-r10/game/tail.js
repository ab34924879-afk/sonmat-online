}catch(e){say('멈춤:',String(e&&e.stack||e));res.push(['멈춤',false])}
say('페이지 오류',errs,'정식 서버 요청',live);say(`${res.filter(x=>x[1]).length}/${res.length} 통과`);fs.writeFileSync(OUT,log.join('\n')+'\n');await br.close();

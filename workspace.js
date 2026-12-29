const frame=document.getElementById('partsFrame');
function workspace(parts){
 document.body.classList.toggle('partsMode',parts);
 document.getElementById('colorTab').classList.toggle('active',!parts);
 document.getElementById('partsTab').classList.toggle('active',parts);
 if(parts&&!frame.getAttribute('src'))frame.src='parts.html';
 frame.hidden=!parts;
 if(!parts)requestAnimationFrame(()=>resize());
}
document.getElementById('colorTab').onclick=()=>workspace(false);
document.getElementById('partsTab').onclick=()=>workspace(true);

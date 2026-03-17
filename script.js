const COLS = 10, ROWS = 20, SIZE = 36;
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const nextCanvas = document.getElementById('next');
const nextCtx = nextCanvas.getContext('2d');
const scoreEl = document.getElementById('score');
const linesEl = document.getElementById('lines');
const levelEl = document.getElementById('level');
const msgEl = document.getElementById('msg');
const startBtn = document.getElementById('startBtn');
canvas.width = COLS * SIZE; canvas.height = ROWS * SIZE;

const colors = {
  I:'#22d3ee', O:'#facc15', T:'#a78bfa', S:'#4ade80', Z:'#fb7185', J:'#60a5fa', L:'#fb923c'
};
const shapes = {
  I:[[1,1,1,1]],
  O:[[1,1],[1,1]],
  T:[[0,1,0],[1,1,1]],
  S:[[0,1,1],[1,1,0]],
  Z:[[1,1,0],[0,1,1]],
  J:[[1,0,0],[1,1,1]],
  L:[[0,0,1],[1,1,1]],
};

let board, current, next, score, lines, level, dropCounter, dropInterval, lastTime, gameOver, paused, anim;

function resetGame(){
  board = Array.from({length: ROWS}, () => Array(COLS).fill(null));
  score = 0; lines = 0; level = 1;
  dropCounter = 0; dropInterval = 800; lastTime = 0; gameOver = false; paused = false;
  current = spawnPiece(); next = spawnPiece();
  updateHud(); setMsg('开局顺利。先别急着把长条喂歪。');
  cancelAnimationFrame(anim); anim = requestAnimationFrame(update);
}
function setMsg(t){ msgEl.textContent = t; }
function updateHud(){ scoreEl.textContent = score; linesEl.textContent = lines; levelEl.textContent = level; drawNext(); }
function randomType(){ return Object.keys(shapes)[Math.floor(Math.random()*7)]; }
function spawnPiece(){ const type = randomType(); const shape = shapes[type].map(r=>[...r]); return {type, shape, x: Math.floor(COLS/2) - Math.ceil(shape[0].length/2), y: 0}; }
function collide(piece = current){
  return piece.shape.some((row,y)=>row.some((v,x)=>v && ((board[piece.y+y]?.[piece.x+x]) !== null && (board[piece.y+y]?.[piece.x+x]) !== undefined || piece.x+x < 0 || piece.x+x >= COLS || piece.y+y >= ROWS)));
}
function merge(){ current.shape.forEach((row,y)=>row.forEach((v,x)=>{ if(v) board[current.y+y][current.x+x]=current.type; })); }
function rotate(shape){ return shape[0].map((_,i)=>shape.map(r=>r[i]).reverse()); }
function playerRotate(){ const old = current.shape; current.shape = rotate(current.shape); if(collide()){ current.shape = old; } else draw(); }
function move(dir){ current.x += dir; if(collide()) current.x -= dir; else draw(); }
function softDrop(){ current.y++; if(collide()){ current.y--; lockPiece(); } dropCounter = 0; draw(); }
function hardDrop(){ while(!collide()) current.y++; current.y--; lockPiece(); draw(); }
function lockPiece(){ merge(); clearLines(); current = next; next = spawnPiece(); if(collide()){ gameOver = true; setMsg('结束了。方块堆得像今天的情绪。点开始重来。'); } }
function clearLines(){ let cleared = 0; outer: for(let y = ROWS-1; y >= 0; y--){ for(let x=0;x<COLS;x++){ if(!board[y][x]) continue outer; } const row = board.splice(y,1)[0].fill(null); board.unshift(row); cleared++; y++; }
  if(cleared){ lines += cleared; score += [0,100,300,500,800][cleared] * level; level = Math.floor(lines/10)+1; dropInterval = Math.max(120, 800 - (level-1)*60); setMsg(cleared >= 4 ? 'Tetris！这一把像开挂。' : `消了 ${cleared} 行，还挺顺。`); updateHud(); }
}
function drawCell(x,y,color,context=ctx,size=SIZE){ const px=x*size, py=y*size; context.fillStyle=color; roundRect(context,px+2,py+2,size-4,size-4,10); context.fillStyle='rgba(255,255,255,.2)'; roundRect(context,px+7,py+7,size-14,size-14,7); }
function roundRect(c,x,y,w,h,r){ c.beginPath(); c.moveTo(x+r,y); c.arcTo(x+w,y,x+w,y+h,r); c.arcTo(x+w,y+h,x,y+h,r); c.arcTo(x,y+h,x,y,r); c.arcTo(x,y,x+w,y,r); c.closePath(); c.fill(); }
function draw(){
  const bg = ctx.createLinearGradient(0,0,0,canvas.height); bg.addColorStop(0,'#0b1226'); bg.addColorStop(1,'#111827'); ctx.fillStyle = bg; ctx.fillRect(0,0,canvas.width,canvas.height);
  for(let y=0;y<ROWS;y++) for(let x=0;x<COLS;x++){
    ctx.fillStyle='rgba(255,255,255,.04)'; roundRect(ctx,x*SIZE+3,y*SIZE+3,SIZE-6,SIZE-6,10);
    if(board[y][x]) drawCell(x,y,colors[board[y][x]]);
  }
  if(!gameOver){ current.shape.forEach((row,y)=>row.forEach((v,x)=>v && drawCell(current.x+x,current.y+y,colors[current.type]))); }
}
function drawNext(){ nextCtx.clearRect(0,0,nextCanvas.width,nextCanvas.height); nextCtx.fillStyle='#0f172a'; nextCtx.fillRect(0,0,nextCanvas.width,nextCanvas.height); if(!next) return; const s = 28; const ox = (nextCanvas.width - next.shape[0].length*s)/2; const oy = (nextCanvas.height - next.shape.length*s)/2; next.shape.forEach((row,y)=>row.forEach((v,x)=>{ if(v){ nextCtx.fillStyle=colors[next.type]; roundRect(nextCtx,ox+x*s+2,oy+y*s+2,s-4,s-4,8); nextCtx.fillStyle='rgba(255,255,255,.2)'; roundRect(nextCtx,ox+x*s+6,oy+y*s+6,s-12,s-12,5); } })); }
function update(time=0){ const delta = time - lastTime; lastTime = time; if(!paused && !gameOver){ dropCounter += delta; if(dropCounter > dropInterval) softDrop(); draw(); } anim = requestAnimationFrame(update); }

document.addEventListener('keydown', e => {
  if(['ArrowLeft','ArrowRight','ArrowDown','ArrowUp',' ','p','P'].includes(e.key)) e.preventDefault();
  if(e.key === 'p' || e.key === 'P'){ paused = !paused; setMsg(paused ? '暂停了。让方块冷静一下。' : '继续。别让缝隙变成遗憾。'); return; }
  if(gameOver || paused) return;
  if(e.key === 'ArrowLeft') move(-1);
  else if(e.key === 'ArrowRight') move(1);
  else if(e.key === 'ArrowDown') softDrop();
  else if(e.key === 'ArrowUp') playerRotate();
  else if(e.key === ' ') hardDrop();
});
startBtn.addEventListener('click', resetGame);
resetGame();
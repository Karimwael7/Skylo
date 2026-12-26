// Runs first, so the page never flashes white for someone in dark mode
try{const m=localStorage.getItem('skylo-mode')||localStorage.getItem('skylo-mode-last');if(m?m==='dark':matchMedia('(prefers-color-scheme:dark)').matches)document.documentElement.classList.add('night')}catch(e){}

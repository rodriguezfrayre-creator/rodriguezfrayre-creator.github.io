// Runs before the first paint: titles stay hidden until they are fitted.
document.documentElement.classList.add('js');
setTimeout(()=>document.documentElement.classList.add('ready'),2500);

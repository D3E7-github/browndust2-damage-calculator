<!doctype html>
<html lang="ru">
<head>
<meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Brown Dust II — Калькулятор урона</title>
<meta name="theme-color" content="#10111e">
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Cpath fill='%23ecca88' d='M16 0 29 16 16 32 3 16Z'/%3E%3Cpath fill='%23101320' d='M16 5 24 16 16 27 8 16Z'/%3E%3C/svg%3E">
<style>/*STYLE*/</style>
</head>
<body>
<div id="sky" aria-hidden="true"></div>
<header><div class="wrap top">
<div class="brand"><svg viewBox="0 0 56 56" fill="none" stroke="currentColor"><path d="M28 2 47 28 28 54 9 28Z M28 10 41 28 28 46 15 28Z"/><path fill="currentColor" d="M28 5 31 16 28 38 25 16Z M1 14 19 21 24 29 11 24Z M7 26 21 31 25 38 14 33Z M55 14 37 21 32 29 45 24Z M49 26 35 31 31 38 42 33Z"/></svg><span>BrownDust <b>II</b></span></div>
<nav id="nav"></nav><button data-a="help" class="ghost help" id="help"></button>
</div></header>
<section class="wrap" id="library" hidden></section>
<main class="wrap">
<div id="storageNotice" role="status" hidden></div>
<div class="title"><h1>Калькулятор урона</h1><div id="actions"></div></div>
<div id="turnNav"></div>
<section id="squad"></section>
<div class="layout"><section class="panel" id="editor"></section><aside id="result"></aside></div>
<footer>Brown Dust 2 · Неофициальный калькулятор <button data-a="help">Методика и источники</button></footer>
</main>
<dialog id="modal" aria-labelledby="modalTitle"></dialog>
<div id="toast" role="status"></div>
<input type="file" id="restore" accept=".json,application/json" hidden>
<script>
const gameRanges=/*RANGES*/;
const catalog=/*DATA*/;
const pictures=/*ART*/;
/*ENGINE*/
/*UI*/
</script>
</body></html>

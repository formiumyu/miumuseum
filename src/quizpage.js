// The quiz's whole page. It is kept in a module because publishing carries index.html, src and assets, but no second page:
// the exhibition shows it in a frame, and quiz.html opens it on its own.
export const QUIZ_PAGE = `<!doctype html>
<html lang="ko">
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no,viewport-fit=cover,interactive-widget=resizes-content" />
<title>누구 코스게?</title>
<style>
  :root { --h: 100vh; --serif: "Noto Serif KR", "Batang", "AppleMyungjo", serif; --edge: max(18px, env(safe-area-inset-left), env(safe-area-inset-right)); }
  * { box-sizing: border-box; -webkit-tap-highlight-color: transparent; } [hidden] { display: none !important; }
  html, body { margin: 0; height: 100%; overflow: hidden; overscroll-behavior: none; background: #8f452c; color: #3a2a20; font-family: "Malgun Gothic", "Apple SD Gothic Neo", "Noto Sans KR", sans-serif; word-break: keep-all; user-select: none; -webkit-user-select: none; }
  button { font: inherit; color: inherit; border: 0; cursor: pointer; touch-action: manipulation; } button:focus-visible, input:focus-visible { outline: 3px solid #ffe3a8; outline-offset: 2px; }
  #room { position: fixed; left: 0; right: 0; top: 0; height: var(--h); display: grid; grid-template-rows: auto 1fr auto; background: radial-gradient(ellipse 52% 66% at 50% 34%, #c98063 0, #a9593d 62%, #8f452c 100%); overflow: hidden; }
  #bar { z-index: 2; min-height: 50px; padding: env(safe-area-inset-top) var(--edge) 0; display: grid; grid-template-columns: 1fr auto 1fr; align-items: center; gap: 10px; font-weight: 700; font-size: 17px; background: linear-gradient(#efe6d6, #d9ccb6 78%, #b5a68e); box-shadow: 0 5px 14px #0005; }
  .guest #bar { padding-right: 72px; }
  #bar > :last-child { justify-self: end; } #left { justify-self: start; } #bar button { background: none; padding: 10px 4px; font-weight: 700; } #mid button { font-size: 14px; color: #6b5545; }
  #right { font-variant-numeric: tabular-nums; } #right.hurry { color: #a3261a; }
  #floor { height: calc(22px + env(safe-area-inset-bottom)); background: linear-gradient(#e6dac6, #cbbca3); }
  #stage { min-height: 0; padding: 12px var(--edge); display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 14px; overflow: hidden; }
  .big { margin: 0; font: 700 clamp(34px, 6vw, 62px)/1.15 var(--serif); color: #fff4e0; text-shadow: 0 3px 12px #0006; text-align: center; } .lite { margin: 0; color: #ffeed8; font-size: 17px; text-align: center; }
  .modes { display: flex; gap: 16px; margin: 12px 0 6px; } .card { background: #f5f0e6; border-radius: 3px; box-shadow: 0 3px 7px #0005; font-weight: 700; }
  .modes .card { width: 200px; padding: 26px 10px; font-size: 24px; } .modes small { display: block; font-weight: 400; font-size: 14px; margin-top: 7px; color: #6b5545; } .modes b { display: block; font-size: 13px; margin-top: 9px; color: #8a5a1e; } .modes b:empty { display: none; }
  .pill { color: #fff4e0; background: none; border: 1.5px solid #fff4e0aa; border-radius: 24px; padding: 11px 20px; font-weight: 700; font-size: 16px; } .pill.on { background: #fff4e0; color: #7a3a22; border-color: #fff4e0; } .pill:disabled { opacity: .45; cursor: default; }
  .line { display: flex; flex-wrap: wrap; justify-content: center; gap: 10px; }
  .frame { flex: none; background: linear-gradient(135deg, #6d4a32, #40281a); padding: 9px; box-shadow: 0 12px 26px #0007, inset 0 0 0 1px #0006; } .mat { background: #f3efe7; padding: 12px; box-shadow: inset 0 0 6px #0005; }
  .crop { position: relative; overflow: hidden; background: #ddd4c5; } .crop img { position: absolute; max-width: none; pointer-events: none; -webkit-user-drag: none; }
  #ask { display: flex; align-items: center; justify-content: center; gap: 40px; width: 100%; } #ask .crop { --side: min(46vw, 560px, calc(var(--h) - 150px)); width: var(--side); height: var(--side); } #ask .crop img { transition: width .5s, left .5s, top .5s; } #ask .crop.still img { transition: none; }
  #reply { width: min(330px, 36vw); display: grid; gap: 12px; } #opts { display: grid; gap: 11px; } #opts .card { min-height: 54px; padding: 8px 10px; font-size: 19px; }
  #hint { width: 100%; margin-top: 6px; } #type { display: grid; gap: 11px; } #type input { font: 700 20px "Malgun Gothic", "Apple SD Gothic Neo", "Noto Sans KR", sans-serif; width: 100%; padding: 14px; text-align: center; border: 0; border-radius: 3px; background: #f5f0e6; color: #3a2a20; box-shadow: inset 0 1px 4px #0005; user-select: text; -webkit-user-select: text; } #type .line { flex-wrap: nowrap; } #type button { flex: 1; padding: 11px 8px; }
  #answer { display: flex; align-items: center; justify-content: center; gap: 44px; width: 100%; } #whole { display: flex; } #whole img { display: block; height: 100%; min-width: 0; flex: 1; object-fit: cover; -webkit-user-drag: none; pointer-events: none; }
  #said { display: grid; gap: 16px; justify-items: center; max-width: 360px; } #said .big { font-size: clamp(30px, 5vw, 50px); }
  .plate { background: linear-gradient(100deg, #a9793a, #d9b06a 45%, #b0803d); color: #33210f; padding: 10px 24px; text-align: center; font: 700 24px var(--serif); box-shadow: 0 3px 8px #0006; border-radius: 2px; } .plate small { display: block; font: 400 14px "Malgun Gothic", "Apple SD Gothic Neo", "Noto Sans KR", sans-serif; margin-top: 3px; }
  #wall { display: flex; flex-wrap: wrap; justify-content: center; align-content: flex-start; gap: 14px; max-width: 760px; max-height: calc(var(--h) - 330px); overflow-y: auto; padding: 6px 10px 16px; touch-action: pan-y; } #wall .frame { padding: 5px; box-shadow: 0 5px 11px #0006; } #wall .mat { padding: 5px; } #wall .crop { width: 88px; height: 88px; }
  @media (max-aspect-ratio: 1/1) {
    .big { font-size: 38px; } .lite { font-size: 15px; } .modes { flex-direction: column; gap: 11px; } .modes .card { width: min(290px, 78vw); padding: 14px 8px; font-size: 21px; } .modes small { font-size: 13px; margin-top: 3px; } .modes b { margin-top: 4px; }
    .frame { padding: 7px; } .mat { padding: 8px; }
    #ask { flex-direction: column; gap: 16px; } #ask .crop { --side: min(80vw, 560px, calc(var(--h) - 330px)); } #ask.typing .crop { --side: min(80vw, 560px, max(120px, calc(var(--h) - 300px))); }
    #reply { width: min(88vw, 560px); } #hint { order: -1; width: auto; justify-self: center; margin: 0; } #opts { grid-template-columns: 1fr 1fr; gap: 9px; } #opts .card { font-size: 16px; min-height: 52px; padding: 6px 4px; }
    #answer { flex-direction: column; gap: 14px; } #said { display: contents; } #said .big { order: -2; font-size: 32px; } #gain { order: -1; margin-top: -10px; } .plate { font-size: 20px; padding: 8px 18px; }
    #wall { gap: 9px; max-height: calc(var(--h) - 390px); } #wall .crop { width: 64px; height: 64px; }
  }
  @media (max-height: 460px) and (min-aspect-ratio: 1/1) {
    #stage { gap: 7px; padding-block: 6px; } #floor { height: calc(8px + env(safe-area-inset-bottom)); } #bar { min-height: 42px; font-size: 15px; } #bar button { padding: 6px 4px; } .big { font-size: 32px; } .modes { margin: 4px 0; } .modes .card { padding: 11px 8px; font-size: 20px; } .pill { padding: 8px 16px; font-size: 15px; } .frame { padding: 6px; } .mat { padding: 7px; }
    #ask .crop { --side: min(46vw, max(100px, calc(var(--h) - 92px))); } #opts { gap: 7px; } #opts .card { min-height: 44px; font-size: 16px; } #reply { gap: 7px; } #said { gap: 9px; } #said .big { font-size: 28px; } .plate { font-size: 19px; padding: 6px 18px; } #wall { max-height: calc(var(--h) - 215px); } #wall .crop { width: 58px; height: 58px; } #type input { padding: 9px; font-size: 17px; }
  }
  @media (prefers-reduced-motion: no-preference) { #answer .frame { animation: hang .28s ease-out; } @keyframes hang { from { opacity: 0; transform: translateY(-14px); } } }
</style>
<div id="room">
  <div id="bar"><div id="left"></div><div id="mid"></div><div id="right"></div></div>
  <main id="stage"></main>
  <div id="floor"></div>
</div>
<script type="module" src="./src/quiz.js"></script>
</html>
`;

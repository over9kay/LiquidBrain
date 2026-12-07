/* ------------------------------------------------------------------
   STARTING OVER ON A TOUCH SCREEN — the hidden way to forget the game.
   Three fingers held on the screen for a few seconds ask, in a few
   inked words over a pale wash, whether to start over. "Start over"
   forgets everything and begins a new game, "Keep playing" (or a tap
   beside the words) goes back to the game as it was.
   Nothing on the screen points to it: like the ?reset address
   (progress.js) it is for the owner and for whoever is told of it.

   One finger held down shows the steering stick and two fingers zoom
   (scene.js); three are never needed for either, so the hold does
   not get in their way.
------------------------------------------------------------------- */

/* fingers: how many fingers must lie on the screen together; hold: how long they must stay there (ms) before the question
   comes; deaf: how long the answers ignore a touch after the question has come (ms), so that fingers lifted from the screen
   just then cannot answer it by mistake */
const RESET = { fingers: 3, hold: 3000, deaf: 500 };

const ask = (words, onYes) => {
  const box = document.createElement("dialog");
  box.className = "again";
  box.setAttribute("aria-labelledby", "again-q");
  box.tabIndex = -1;
  box.innerHTML = `<div class="words"><p id="again-q" class="q">${words.question}</p><p class="why">${words.why}</p>` +
    `<div class="answers"><button type="button" class="yes">${words.yes}</button><button type="button" class="no">${words.no}</button></div></div>`;
  document.body.append(box);
  const opened = performance.now();
  const heard = () => performance.now() - opened > RESET.deaf;
  const close = () => { box.close(); box.remove(); };
  box.querySelector(".yes").addEventListener("click", () => { if (heard()) { close(); onYes(); } });
  box.querySelector(".no").addEventListener("click", () => { if (heard()) close(); });
  // a tap on the wash around the words is a no, as Escape is
  box.addEventListener("click", e => { if (e.target === box && heard()) close(); });
  box.addEventListener("cancel", () => box.remove());
  box.showModal();
  box.focus();   // the question itself takes the focus, not an answer: no ring drawn round a word, and Enter answers nothing by chance
};

/* listen for the three-finger hold on the game's picture. onReset: what starting over does (scene.js forgets the saved game
   and loads the page again) */
const makeReset = (surface, onReset) => {
  const down = new Set();   // the fingers on the picture just now
  let timer = 0;
  const wait = () => {
    if (down.size >= RESET.fingers && !timer) {
      timer = setTimeout(() => {
        timer = 0;
        if (down.size < RESET.fingers || document.querySelector("dialog.again")) return;
        ask({ question: "Start over from the beginning?", why: "Everything found so far will be forgotten.", yes: "Start over", no: "Keep playing" }, onReset);
      }, RESET.hold);
    } else if (down.size < RESET.fingers && timer) {
      clearTimeout(timer);
      timer = 0;
    }
  };
  surface.addEventListener("pointerdown", e => { if (e.pointerType === "touch") { down.add(e.pointerId); wait(); } });
  // a finger may be lifted anywhere, not only over the picture
  const lift = e => { if (down.delete(e.pointerId)) wait(); };
  addEventListener("pointerup", lift);
  addEventListener("pointercancel", lift);
};

export { RESET, makeReset };

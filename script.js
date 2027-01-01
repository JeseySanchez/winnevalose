// ============================================
// SCRIPT.JS: makes things HAPPEN on the page.
// Lines starting with // are comments (notes for humans).
// ============================================


// ---------- MOBILE MENU ----------

// 1. FIND the things we need on the page.
//    document.querySelector('.menu-toggle') = "find the element with class menu-toggle"
//    "const" saves it in a named box so we can use it later
const menuButton = document.querySelector('.menu-toggle');
const nav = document.querySelector('.nav');
const menuLinks = document.querySelectorAll('.nav-links a');   // ALL the menu links


// 2. A FUNCTION is a reusable set of instructions with a name.
//    This one opens or closes the menu.
//    "shouldOpen" is true (open it) or false (close it)
function setMenu(shouldOpen) {
  // Add or remove the class "is-open" on the nav.
  // The CSS does the actual showing and hiding based on that class
  nav.classList.toggle('is-open', shouldOpen);

  // Stop the page behind the menu from scrolling while the menu is open
  document.body.classList.toggle('menu-open', shouldOpen);

  // Keep the button's info right for screen readers
  menuButton.setAttribute('aria-expanded', shouldOpen);
  menuButton.setAttribute('aria-label', shouldOpen ? 'Close menu' : 'Open menu');
}


// 3. LISTEN for events (things the visitor does) and react.

// When the ☰ button is clicked: if the menu is open, close it, and if it's closed, open it.
// ! means "not", so !isOpen flips true to false and false to true
menuButton.addEventListener('click', function () {
  const isOpen = nav.classList.contains('is-open');
  setMenu(!isOpen);
});

// When any menu link is clicked: close the menu (the page then slides to that section)
menuLinks.forEach(function (link) {
  link.addEventListener('click', function () {
    setMenu(false);
  });
});

// When the Escape key is pressed: close the menu
document.addEventListener('keydown', function (event) {
  if (event.key === 'Escape') {
    setMenu(false);
  }
});


// ---------- BACKGROUND VIDEO ----------
// The video itself is in index.html (so it starts loading right away).
// This part decides when to show it, and loops it when it ends.

// The second in the video when its first real shot appears (the RECORDING sign).
// Before that it's black, and YouTube flashes its pause icon. So we only show the
// video from this point on. Until then, the poster (the same shot) is showing
const REVEAL_AT = 4.2;

const heroVideoBox = document.querySelector('.hero-video');
let player;        // will hold the YouTube player once it's ready
let bufferTimer;   // a short wait before dipping to dark while the video loads


// Connect to the video that's already on the page
function connectToVideo() {
  player = new YT.Player('hero-video-player', {
    host: 'https://www.youtube-nocookie.com',   // must match the video's link in index.html
    events: {
      onReady: startWatching,
      onStateChange: onPlayerStateChange
    }
  });
}

// YouTube's API script (loaded in index.html) calls this function by name when it's ready.
// "window." makes the function available to that other script
window.onYouTubeIframeAPIReady = connectToVideo;

// The API script loads at the same time as this one. If it already finished first,
// it won't call the function above, so we connect right now instead
if (window.YT && window.YT.loaded) {
  connectToVideo();
}


// Ten times a second: is the video playing AND past the black intro?
// Yes = show it. No = keep showing the poster.
// This one rule handles the first start AND every loop
function startWatching() {
  setInterval(function () {
    const playing = player.getPlayerState() === YT.PlayerState.PLAYING;
    const pastIntro = player.getCurrentTime() >= REVEAL_AT;

    if (playing && pastIntro) {
      heroVideoBox.classList.add('is-playing');
    } else if (!pastIntro) {
      heroVideoBox.classList.remove('is-playing');
    }
  }, 100);
}


// YouTube tells us whenever the video changes state (playing, paused, ended...)
function onPlayerStateChange(event) {
  // PLAYING: if we had dipped to dark for loading, come back
  if (event.data === YT.PlayerState.PLAYING) {
    clearTimeout(bufferTimer);
    heroVideoBox.classList.remove('is-buffering');
  }

  // BUFFERING (loading more of the video) in the MIDDLE of playing: if it lasts more than
  // a quarter second, dip to the dark background so YouTube's spinning circle never shows
  if (event.data === YT.PlayerState.BUFFERING && heroVideoBox.classList.contains('is-playing')) {
    clearTimeout(bufferTimer);
    bufferTimer = setTimeout(function () {
      heroVideoBox.classList.add('is-buffering');
    }, 250);
  }

  // ENDED: the whole video played, end cards and all. Show the poster and start over.
  // (The black intro hides YouTube's pause icon again, then the video fades back in)
  if (event.data === YT.PlayerState.ENDED) {
    heroVideoBox.classList.remove('is-playing');
    player.seekTo(0, true);   // jumping back also starts it playing again
  }

  // PAUSED (for example by the browser to save power): just keep playing
  if (event.data === YT.PlayerState.PAUSED) {
    player.playVideo();
  }
}


// ---------- SOUND BUTTON ----------

const soundButton = document.querySelector('.sound-toggle');
const soundText = document.querySelector('.sound-text');

// Remembers whether the sound is on. "let" (instead of const) means this value can change
let soundIsOn = false;

soundButton.addEventListener('click', function () {
  // If the YouTube player hasn't loaded yet, do nothing
  if (!player || !player.unMute) return;

  soundIsOn = !soundIsOn;   // flip it: on becomes off, off becomes on

  // The text always shows what the sound is doing RIGHT NOW
  if (soundIsOn) {
    player.unMute();
    player.setVolume(100);
    player.playVideo();   // just in case the browser paused it
    soundText.textContent = 'Sound On';
    soundButton.setAttribute('aria-label', 'Turn sound off');
  } else {
    player.mute();
    soundText.textContent = 'Sound Off';
    soundButton.setAttribute('aria-label', 'Turn sound on');
  }

  // aria-pressed tells screen readers whether the sound is on.
  // The CSS also uses it: when it's "true", the button turns red and the bars bounce
  soundButton.setAttribute('aria-pressed', soundIsOn);
});


// ---------- MAGNIFY EFFECT (menu + social icons) ----------
// Like the dock on a Mac: as your cursor slides along a list, the item under it
// grows the most, its neighbors grow a little, and it follows your cursor like a wave.

// listSelector = the list, itemSelector = each thing in it,
// maxMag = how big the closest item gets (1.4 = 140%),
// reach = how far (in pixels) from the cursor an item still grows
function addMagnify(listSelector, itemSelector, maxMag, reach) {
  const list = document.querySelector(listSelector);
  const items = list.querySelectorAll(itemSelector);

  // When the cursor moves over the list...
  list.addEventListener('mousemove', function (event) {
    items.forEach(function (item) {
      // ...measure the distance from the cursor to the MIDDLE of each item (up/down only)
      const box = item.getBoundingClientRect();
      const itemMiddle = box.top + box.height / 2;
      const distance = Math.abs(event.clientY - itemMiddle);

      // Close = big, far = normal size.
      // "closeness" goes from 1 (right on it) down to 0 (at "reach" pixels away or more)
      const closeness = Math.max(0, 1 - distance / reach);

      // Smooth the curve so it feels like a wave instead of a straight ramp
      const eased = closeness * closeness * (3 - 2 * closeness);

      // Set the --mag variable on this item. The CSS uses it to set the size
      item.style.setProperty('--mag', 1 + (maxMag - 1) * eased);
    });
  });

  // When the cursor leaves the list, everything goes back to normal size
  list.addEventListener('mouseleave', function () {
    items.forEach(function (item) {
      item.style.setProperty('--mag', 1);
    });
  });
}

// Only turn it on for devices with a real mouse (phones can't hover),
// and NOT for people who turned on "reduce motion" in their settings
const hasMouse = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
const wantsLessMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

if (hasMouse && !wantsLessMotion) {
  addMagnify('.nav-links', 'a', 1.4, 90);      // menu: up to 140%, reaches ~90px around the cursor
  addMagnify('.hero-socials', 'img', 1.45, 90); // icons: up to 145%, reaches ~90px (like the menu)
}


// ---------- "YOU ARE HERE" (highlights the menu link of the section you're looking at) ----------

// For each menu link, find the section it points to (href="#music" → the element with id="music")
const navLinks = document.querySelectorAll('.nav-links a');
const sections = [];
navLinks.forEach(function (link) {
  const section = document.querySelector(link.getAttribute('href'));
  if (section) sections.push(section);
});

// Light up one link (or none, when you're back at the top in the hero)
function setActiveLink(id) {
  navLinks.forEach(function (link) {
    link.classList.toggle('is-active', link.getAttribute('href') === '#' + id);
  });
}

// An IntersectionObserver tells us when an element scrolls into or out of an area of the screen.
// rootMargin shrinks that area to a thin band across the MIDDLE of the screen,
// so a section counts as "here" once it reaches the middle
const sectionWatcher = new IntersectionObserver(function (entries) {
  entries.forEach(function (entry) {
    if (entry.isIntersecting) {
      setActiveLink(entry.target.id);
    }
  });
}, { rootMargin: '-45% 0px -50% 0px' });

sections.forEach(function (section) {
  sectionWatcher.observe(section);
});

// Back up in the hero (the video)? Then no link is lit
const heroWatcher = new IntersectionObserver(function (entries) {
  if (entries[0].isIntersecting) setActiveLink(null);
}, { rootMargin: '-45% 0px -50% 0px' });
heroWatcher.observe(document.querySelector('.hero'));


// ---------- LOGO (home button) ----------

// Add "is-scrolled" to the <body> once you scroll down a bit, and remove it at the top.
// The CSS uses it to shrink the logo (and on phones, fade in a dark band behind it)
function checkScroll() {
  document.body.classList.toggle('is-scrolled', window.scrollY > 60);
}
// "passive: true" tells the browser this won't block scrolling, so scrolling stays smooth
window.addEventListener('scroll', checkScroll, { passive: true });
checkScroll();   // check once right away, in case the page loads already scrolled

// Clicking the logo:
//   - scrolled down the page → glide back to the top (the link's normal job, href="#")
//   - already at the top (on the main video) → reload the page
document.querySelector('.hero-logo a').addEventListener('click', function (event) {
  // On phones, if the menu is open, close it
  setMenu(false);

  const atTheTop = window.scrollY < 60;   // the same point where the logo shrinks
  if (atTheTop) {
    event.preventDefault();   // skip the normal "go to the top" (we're already there)
    // Load the page fresh. We use the address WITHOUT any #section on the end,
    // otherwise the reloaded page would jump straight to that section
    window.location.href = window.location.pathname + window.location.search;
  }
});


// ---------- SUBSCRIBE FORM (newsletter) ----------

const subscribeForm = document.querySelector('.subscribe-form');
const subscribeNote = document.querySelector('.subscribe-note');

// Show a message under the form. type = 'success' or 'error'
function showSubscribeNote(message, type) {
  subscribeNote.textContent = message;
  subscribeNote.classList.remove('is-success', 'is-error');
  if (type) subscribeNote.classList.add('is-' + type);
}

// "async" lets us use "await" below: wait for the newsletter service to answer
subscribeForm.addEventListener('submit', async function (event) {
  event.preventDefault();   // stop the browser from leaving the page

  // The newsletter service's address, from data-endpoint="..." in index.html
  const endpoint = subscribeForm.dataset.endpoint;

  // Not connected to a service yet? Say so honestly, instead of pretending (and losing the email)
  if (!endpoint) {
    showSubscribeNote("Signups aren't switched on yet. Check back soon!", 'error');
    return;
  }

  showSubscribeNote('Signing you up...');

  try {
    // Send the email address to the newsletter service
    const response = await fetch(endpoint, {
      method: 'POST',
      body: new FormData(subscribeForm),
      headers: { Accept: 'application/json' }
    });

    // Kit answers with a little message like {"status": "success"}. Read it
    // (if it can't be read, "catch" gives us an empty one instead of crashing)
    const answer = await response.json().catch(function () { return {}; });

    if (response.ok && answer.status !== 'failed') {
      subscribeForm.reset();   // clear the box
      // Kit emails new subscribers a "confirm your subscription" link, so tell them to check
      showSubscribeNote("Almost there! Check your inbox to confirm. 🔥", 'success');
    } else {
      showSubscribeNote('Something went wrong. Please try again.', 'error');
    }
  } catch (error) {
    // No internet, or the service didn't answer
    showSubscribeNote('Something went wrong. Please try again.', 'error');
  }
});


// ---------- SUBSCRIBE POP-UP ----------

const subscribePopup = document.querySelector('#subscribe-popup');

// Clicking "Subscribe" in the menu opens the pop-up instead of scrolling anywhere
document.querySelectorAll('.open-subscribe').forEach(function (link) {
  link.addEventListener('click', function (event) {
    event.preventDefault();       // don't jump to "#subscribe"
    setMenu(false);               // on phones, close the full-screen menu first
    subscribePopup.showModal();   // showModal() = open it ON TOP of everything, page behind is blocked
    document.querySelector('#subscribe-email').focus();   // put the cursor in the email box, ready to type
  });
});

// The ✕ button closes it
document.querySelector('.popup-close').addEventListener('click', function () {
  subscribePopup.close();
});

// Clicking the dark area AROUND the box closes it too.
// We check where the click landed: outside the box's edges = close.
// (Just checking "was the pop-up clicked" isn't enough: clicking the empty
// space INSIDE the box counts as a click on the pop-up too)
subscribePopup.addEventListener('click', function (event) {
  // Clicks on things INSIDE the box (the input, the button) never close it.
  // This matters: pressing Enter in the email box "clicks" the button at position 0,0
  if (event.target !== subscribePopup) return;

  const box = subscribePopup.getBoundingClientRect();
  const outside =
    event.clientX < box.left || event.clientX > box.right ||
    event.clientY < box.top  || event.clientY > box.bottom;
  if (outside) {
    subscribePopup.close();
  }
});
// (The Escape key closes it automatically: <dialog> does that for free)


// ---------- SHOWS (dates, past shows, sorting, "no dates yet") ----------

const showsList = document.querySelector('.shows-list');
const showsCount = document.querySelector('.shows-count');
const showsNote = document.querySelector('.shows-note');
const showsEmpty = document.querySelector('.shows-empty');

// Midnight today, so a show happening TODAY still counts as upcoming
const today = new Date();
today.setHours(0, 0, 0, 0);

// Turn datetime="2026-12-12" into a real date.
// (Adding "T00:00" makes it local time, so the day doesn't shift in some time zones)
function showDateOf(show) {
  return new Date(show.querySelector('time').getAttribute('datetime') + 'T00:00');
}

// Go through every show...
showsList.querySelectorAll('.show').forEach(function (show) {
  const date = showDateOf(show);

  // ...remove it if it already happened...
  if (date < today) {
    show.remove();
    return;
  }

  // ...otherwise fill the stub with the month, the day, and the weekday.
  // toLocaleDateString writes dates in words: { month: 'short' } → "Dec", { weekday: 'short' } → "Sat"
  show.querySelector('time').innerHTML =
    '<span class="show-month">' + date.toLocaleDateString('en-US', { month: 'short' }) + '</span>' +
    '<span class="show-day">' + String(date.getDate()).padStart(2, '0') + '</span>' +   // 5 → "05"
    '<span class="show-weekday">' + date.toLocaleDateString('en-US', { weekday: 'short' }) + '</span>';
});

// Sort what's left by date (soonest first), then put them back in that order
const upcoming = Array.from(showsList.querySelectorAll('.show'));
upcoming.sort(function (a, b) { return showDateOf(a) - showDateOf(b); });
upcoming.forEach(function (show) { showsList.appendChild(show); });

// No upcoming shows? Hide the list and show the "No dates announced yet" message instead
if (upcoming.length === 0) {
  showsList.hidden = true;
  showsNote.hidden = true;
  showsCount.hidden = true;
  showsEmpty.hidden = false;
} else {
  showsCount.textContent = upcoming.length + (upcoming.length === 1 ? ' show' : ' shows');
}


// ---------- VIDEO SECTION (the stage + the grid) ----------

const videoStage = document.querySelector('.video-stage');
const videoCards = document.querySelectorAll('.video-card');

// Put a YouTube player on the stage and start it.
// autoplay=1 is allowed here WITH sound, because the visitor clicked to start it
function playOnStage(videoId) {
  videoStage.innerHTML =
    '<iframe src="https://www.youtube-nocookie.com/embed/' + videoId + '?autoplay=1&rel=0&playsinline=1"' +
    ' title="Win video" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe>';

  // Mark which card is playing (and un-mark the rest)
  videoCards.forEach(function (card) {
    card.classList.toggle('is-playing', card.dataset.video === videoId);
  });

  // If the hero's background video has its sound ON, turn it off,
  // so two songs never play at the same time
  if (soundIsOn) {
    soundButton.click();
  }
}

// Clicking the big cover plays the featured video
document.querySelector('.video-cover').addEventListener('click', function () {
  playOnStage(this.dataset.video);
});

// Clicking a card plays THAT video on the stage, and scrolls up so you can see it
videoCards.forEach(function (card) {
  card.addEventListener('click', function () {
    playOnStage(card.dataset.video);
    videoStage.scrollIntoView({ behavior: 'smooth', block: 'center' });
  });
});


// ---------- SOUND ON FROM THE START (when the browser allows it) ----------
// The video starts MUTED (mute=1 in index.html), because every browser allows that,
// so it always plays. Then we test whether this browser allows SOUND by trying to play
// a tiny silent sound clip:
//   - allowed → turn the music on right away
//   - blocked → keep it muted, and turn the sound on at the visitor's first click

// Make the sound bars match: true = "Sound On" (red, bouncing), false = "Sound Off"
function setSoundBars(on) {
  soundIsOn = on;
  soundText.textContent = on ? 'Sound On' : 'Sound Off';
  soundButton.setAttribute('aria-label', on ? 'Turn sound off' : 'Turn sound on');
  soundButton.setAttribute('aria-pressed', on);
}

// A silent sound clip, a tiny fraction of a second long, written right into the code
const silentClip = new Audio('data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=');

// Wait until YouTube is connected, then run the test
const soundTestWait = setInterval(function () {
  if (!player || !player.unMute) return;   // not connected yet
  clearInterval(soundTestWait);

  // .play() gives back a "promise": .then runs if it was allowed, .catch if it was blocked
  silentClip.play()
    .then(function () {
      // Sound is allowed: turn the music on
      player.unMute();
      player.setVolume(100);
      setSoundBars(true);
    })
    .catch(function () {
      // Sound is blocked for now: wait for the visitor's first click
      setSoundBars(false);
      listenForFirstClick();
    });
}, 250);


// The visitor's FIRST click (or tap, or key press) anywhere turns the sound on.
// A click counts as permission for the browser, so now the sound is allowed
function listenForFirstClick() {
  document.addEventListener('click', soundOnFirstInteraction);
  document.addEventListener('keydown', soundOnFirstInteraction);
}

function stopListening() {
  document.removeEventListener('click', soundOnFirstInteraction);
  document.removeEventListener('keydown', soundOnFirstInteraction);
}

function soundOnFirstInteraction(event) {
  // The Escape key doesn't count as permission in browsers, so ignore it
  if (event.key === 'Escape') return;

  stopListening();   // only ever do this once

  // Leave it alone if the visitor is using the sound bars themselves,
  // or starting a different video in the Video section (two songs at once = bad)
  if (event.target.closest && event.target.closest('.sound-toggle, .video-stage, .video-card, .releases')) return;

  // Sound already on? Nothing to do
  if (soundIsOn) return;

  player.unMute();
  player.setVolume(100);
  player.playVideo();
  setSoundBars(true);
}


// ---------- FREEZE WATCHDOG (keeps the hero video moving) ----------
// Sometimes a video can get stuck: the browser paused it in a background tab,
// or refused to play it with sound. Once a second, check that the time is still moving.
// If it's stuck for 3 seconds: nudge it to play again. If it's STILL stuck after that,
// the browser is probably blocking the sound, so play it muted (the next click brings sound back).

let lastVideoTime = -1;
let stuckSeconds = 0;

setInterval(function () {
  // Skip if YouTube isn't connected yet, or if the tab is hidden (browsers pause hidden tabs on purpose)
  if (!player || !player.getCurrentTime || document.hidden) return;

  const now = player.getCurrentTime();
  const state = player.getPlayerState();
  const moving = Math.abs(now - lastVideoTime) > 0.1;
  lastVideoTime = now;

  // Moving, or ended (the loop takes care of that): all good
  if (moving || state === YT.PlayerState.ENDED) {
    stuckSeconds = 0;
    return;
  }

  stuckSeconds++;

  // Stuck for 3 seconds: try playing again
  if (stuckSeconds === 3) {
    player.playVideo();
  }

  // Still stuck after 6 seconds: play it muted (always allowed),
  // and let the visitor's next click turn the sound back on
  if (stuckSeconds === 6) {
    player.mute();
    player.playVideo();
    setSoundBars(false);
    listenForFirstClick();
    stuckSeconds = 0;
  }
}, 1000);

// Coming back to this tab (after looking at another one): make sure the video is playing
document.addEventListener('visibilitychange', function () {
  if (!document.hidden && player && player.playVideo) {
    player.playVideo();
    stuckSeconds = 0;
  }
});


// ---------- RELEASES (the 3D carousel) ----------

const applePlayer = document.querySelector('.apple-player');
const nowTitle = document.querySelector('.music-now-title');
const releaseStage = document.querySelector('.release-stage');
const releaseCards = Array.from(document.querySelectorAll('.release-card'));
const tickerTrack = document.querySelector('.release-ticker-track');

// Start on whichever release is already in the player (Project Mayhem)
let front = releaseCards.findIndex(function (card) {
  return card.dataset.embed === applePlayer.getAttribute('src');
});
if (front < 0) front = 0;

// Put every cover in its place around the front one
function layoutReleases() {
  const total = releaseCards.length;

  releaseCards.forEach(function (card, i) {
    // How many steps from the front? 0 = front, 1 = next, -1 = previous.
    // The % math makes it a loop, so the last cover sits right before the first
    let step = (i - front + total) % total;
    if (step > total / 2) step -= total;
    const far = Math.abs(step);
    const side = Math.sign(step);   // -1 = left, 0 = front, 1 = right

    card.style.setProperty('--x', side * (45 + far * 45) + '%');
    card.style.setProperty('--turn', side * -48 + 'deg');
    card.style.setProperty('--back', far * -110 + 'px');
    card.style.zIndex = 10 - far;
    card.style.opacity = far > 2 ? 0 : 1;            // the one at the very back is hidden
    card.style.pointerEvents = far > 2 ? 'none' : '';
    card.tabIndex = far > 2 ? -1 : 0;
    card.classList.toggle('is-front', step === 0);
  });

  // Caption, glow and giant title all follow the front cover
  const card = releaseCards[front];
  const title = card.dataset.title;
  document.querySelector('.release-caption-title').textContent = title;
  document.querySelector('.release-caption-meta').textContent = card.querySelector('.release-year').textContent;
  document.querySelector('.release-glow').style.backgroundImage = 'url("' + card.querySelector('img').getAttribute('src') + '")';

  // An even number of copies, so the endless strip loops without a jump
  tickerTrack.textContent = '';
  for (let n = 0; n < 12; n++) {
    const word = document.createElement('span');
    word.textContent = title;
    tickerTrack.appendChild(word);
  }
}

function turnReleases(step) {
  front = (front + step + releaseCards.length) % releaseCards.length;
  layoutReleases();
}

// Load the front release into the Apple Music player
function playFrontRelease() {
  const card = releaseCards[front];
  if (applePlayer.getAttribute('src') !== card.dataset.embed) applePlayer.src = card.dataset.embed;
  nowTitle.textContent = card.dataset.title;
  if (soundIsOn) soundButton.click();   // quiet the hero video, so two songs never overlap
  applePlayer.scrollIntoView({ behavior: 'smooth', block: 'center' });
}

let swiped = false;   // true right after a swipe, so the swipe doesn't also count as a click

releaseCards.forEach(function (card, i) {
  card.addEventListener('click', function () {
    if (swiped) return;
    if (i === front) {
      playFrontRelease();
    } else {
      front = i;
      layoutReleases();
    }
  });
});

document.querySelector('.release-play').addEventListener('click', playFrontRelease);
document.querySelectorAll('.release-arrow').forEach(function (arrow) {
  arrow.addEventListener('click', function () { turnReleases(Number(arrow.dataset.step)); });
});

// Left and right arrow keys, while something in the carousel is selected
document.querySelector('.releases').addEventListener('keydown', function (event) {
  if (event.key === 'ArrowLeft') turnReleases(-1);
  if (event.key === 'ArrowRight') turnReleases(1);
});

// Swipe or drag sideways
let dragStart = null;
releaseStage.addEventListener('dragstart', function (event) { event.preventDefault(); });
releaseStage.addEventListener('pointerdown', function (event) { dragStart = event.clientX; swiped = false; });
window.addEventListener('pointercancel', function () { dragStart = null; });
window.addEventListener('pointerup', function (event) {
  if (dragStart === null) return;
  const moved = event.clientX - dragStart;
  dragStart = null;
  if (Math.abs(moved) > 40) {
    swiped = true;
    turnReleases(moved < 0 ? 1 : -1);
    setTimeout(function () { swiped = false; }, 50);
  }
});

layoutReleases();

// Pressing play INSIDE the Apple Music player: we can't see that click (it's another site),
// but our page loses focus to the player. That's our cue to quiet the hero video
window.addEventListener('blur', function () {
  setTimeout(function () {
    if (document.activeElement === applePlayer && soundIsOn) soundButton.click();
  }, 0);
});


// ---------- SCROLL EFFECTS (title echoes, the Shows glow, blocks sliding in) ----------

// Titles and the Shows glow: add "is-seen" the first time they're on screen
const seenWatcher = new IntersectionObserver(function (entries) {
  entries.forEach(function (entry) {
    if (!entry.isIntersecting) return;
    entry.target.classList.add('is-seen');
    seenWatcher.unobserve(entry.target);
  });
}, { threshold: 0.35, rootMargin: '99999px 0px 0px 0px' });
document.querySelectorAll('.section-title, .shows-empty').forEach(function (el) { seenWatcher.observe(el); });

// Blocks slide up as they arrive, each a beat after its neighbor.
// The huge top margin counts everything ABOVE the screen as seen too, so a block
// you jumped past (with a menu link) is never left hidden.
// Skipped for people who asked for less motion
if (!wantsLessMotion) {
  const revealWatcher = new IntersectionObserver(function (entries) {
    let order = 0;
    entries.forEach(function (entry) {
      if (!entry.isIntersecting) return;
      const el = entry.target;
      revealWatcher.unobserve(el);
      el.style.animationDelay = order++ * 0.09 + 's';
      el.classList.remove('reveal-wait');
      el.classList.add('reveal-in');
      el.addEventListener('animationend', function (event) {
        if (event.target !== el) return;
        el.classList.remove('reveal-in');
        el.style.animationDelay = '';
      });
    });
  }, { rootMargin: '99999px 0px -8% 0px' });

  document.querySelectorAll('.music-photo-wrap, .music-info, .release-bar, .listen-tile, .video-stage, .video-card, .drop-info, .drop-item')
    .forEach(function (el) {
      el.classList.add('reveal-wait');
      revealWatcher.observe(el);
    });
}

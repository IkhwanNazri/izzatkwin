// Nav Wedding 001 - Modal & Dimmer Logic
// Supports reinitialization after design switches

(function() {
  // Element references
  const show = document.getElementById("show");
  const showRsvpFb = document.getElementById("show-rsvp-modal-fb");
  const showCtc = document.getElementById("show-ctc-modal");
  const showLtc = document.getElementById("show-lct-modal");
  const showCld = document.getElementById("show-cld-modal");
  const showCldFb = document.getElementById("show-cld-modal-fb");
  const showMsc = document.getElementById("show-msc-modal");
  const showGif = document.getElementById("show-gift-modal");

  const modalRsvp = document.getElementById("rsvpModal");
  const modalCtc  = document.getElementById("ctcModal");
  const modalLtc  = document.getElementById("lctModal");
  const modalCld  = document.getElementById("cldModal");
  const modalMsc  = document.getElementById("mscModal");
  const modalGif  = document.getElementById("gifModal");

  const allModals = [modalRsvp, modalCtc, modalMsc, modalLtc, modalCld, modalGif];
  const dimmer = document.querySelector(".dimmer");

  // Timeline storage - will be (re)created by initNavModals
  let animateModalRsvp, animateModalCtc, animateModalMsc, animateModalLtc, animateModalCld, animateModalGif;
  let timelines = [];

  // Body class helpers
  function setBodyOpen(name /* rsvp|ctc|msc|ltc|cld|gif */) {
    document.body.classList.add("modal-open");
    document.body.classList.remove(
      "modal-open--rsvp","modal-open--ctc","modal-open--msc",
      "modal-open--ltc","modal-open--cld","modal-open--gif"
    );
    if (name) document.body.classList.add(`modal-open--${name}`);
  }
  function clearBodyOpen() {
    document.body.classList.remove(
      "modal-open",
      "modal-open--rsvp","modal-open--ctc","modal-open--msc",
      "modal-open--ltc","modal-open--cld","modal-open--gif"
    );
  }

  function closeAllModalsExcept(exceptTimeline) {
    timelines.forEach(tl => {
      if (tl && tl !== exceptTimeline && !tl.reversed()) tl.reverse();
    });
    allModals.forEach(m => m?.classList.remove("active"));
  }

  function openModal(timeline, name, modalEl) {
    if (!timeline || !timeline.reversed()) return;
    closeAllModalsExcept(timeline);
    modalEl?.classList.add("active");
    gsap.to(dimmer, { opacity: 1, duration: 0.3 });
    setBodyOpen(name);
    timeline.play();
  }

  function closeAllModals() {
    timelines.forEach(tl => { if (tl && !tl.reversed()) tl.reverse(); });
    allModals.forEach(m => m?.classList.remove("active"));
    setTimeout(() => {
      const stillOpen = timelines.some(tl => tl && !tl.reversed());
      if (!stillOpen) {
        // Use opacity only - CSS handles visibility via modal-open class
        gsap.to(dimmer, { opacity: 0, duration: 0.3 });
        clearBodyOpen();
      }
    }, 350);
  }

  // Initialize/reinitialize GSAP animations
  function initNavModals() {
    // Kill existing timelines if any
    timelines.forEach(tl => { if (tl) tl.kill(); });

    // Initial positioning
    gsap.set('#mscModal', { y: 500 });
    gsap.set([modalRsvp, modalCtc, modalLtc, modalCld, modalGif].filter(Boolean), { y: -150 });
    // Use opacity only - CSS handles visibility via modal-open class
    gsap.set(dimmer, { opacity: 0 });

    // Create timelines
    animateModalRsvp = modalRsvp ? gsap.timeline({ paused: true })
      .to(modalRsvp, { y: -300, autoAlpha: 1, pointerEvents: "auto", duration: 0.3, ease: "power1.out" })
      .reverse() : null;

    animateModalCtc = modalCtc ? gsap.timeline({ paused: true })
      .to(modalCtc, { y: -300, autoAlpha: 1, duration: 0.3, ease: "power1.out" })
      .reverse() : null;

    animateModalMsc = modalMsc ? gsap.timeline({ paused: true })
      .to(modalMsc, { y: 10, autoAlpha: 1, duration: 0.3, ease: "power1.out" })
      .reverse() : null;

    animateModalLtc = modalLtc ? gsap.timeline({ paused: true })
      .to(modalLtc, { y: -600, autoAlpha: 1, duration: 0.3, ease: "power1.out" })
      .reverse() : null;

    animateModalCld = modalCld ? gsap.timeline({ paused: true })
      .to(modalCld, { y: -645, autoAlpha: 1, duration: 0.3, ease: "power1.out" })
      .reverse() : null;

    animateModalGif = modalGif ? gsap.timeline({ paused: true })
      .to(modalGif, { y: -645, autoAlpha: 1, duration: 0.3, ease: "power1.out" })
      .reverse() : null;

    timelines = [animateModalRsvp, animateModalCtc, animateModalMsc, animateModalLtc, animateModalCld, animateModalGif];

    console.log('✅ Nav modals initialized');
  }

  // Expose globally
  window.closeAllModals = closeAllModals;
  window.initNavModals = initNavModals;

  window.openMscModal = function() {
    closeAllModalsExcept(animateModalMsc);
    const mscEl = modalMsc || document.getElementById("mscModal");
    if (mscEl) {
      mscEl.classList.add("active");
    }
    // Use opacity only - CSS handles visibility via modal-open class
    gsap.to(dimmer, { opacity: 1, duration: 0.3 });
    setBodyOpen("msc");
    if (animateModalMsc) {
      animateModalMsc.restart();
    } else if (mscEl) {
      // Fallback: directly animate the modal if timeline doesn't exist
      gsap.fromTo(mscEl, { y: 500, autoAlpha: 0 }, { y: 10, autoAlpha: 1, duration: 0.3, ease: "power1.out" });
    }
  };

  window.closeMscModal = function() {
    if (animateModalMsc && !animateModalMsc.reversed()) {
      animateModalMsc.reverse();
    }
    modalMsc?.classList.remove("active");
    // Use opacity only - CSS handles visibility via modal-open class
    gsap.to(dimmer, { opacity: 0, duration: 0.3 });
    clearBodyOpen();
  };

  /* ---------------------------------------
     OPENERS — prevent default (avoid # jump),
     stop bubbling (don't hit body closer)
  ---------------------------------------- */
  if (show) show.addEventListener("click", e => { e.preventDefault(); e.stopPropagation(); openModal(animateModalRsvp, "rsvp", modalRsvp); });
  if (showRsvpFb) showRsvpFb.addEventListener("click", e => { e.preventDefault(); e.stopPropagation(); openModal(animateModalRsvp, "rsvp", modalRsvp); });
  if (showCtc) showCtc.addEventListener("click", e => { e.preventDefault(); e.stopPropagation(); openModal(animateModalCtc, "ctc", modalCtc); });
  if (showMsc) showMsc.addEventListener("click", e => { e.preventDefault(); e.stopPropagation(); openModal(animateModalMsc, "msc", modalMsc); });
  if (showLtc) showLtc.addEventListener("click", e => { e.preventDefault(); e.stopPropagation(); openModal(animateModalLtc, "ltc", modalLtc); });
  if (showCld) showCld.addEventListener("click", e => { e.preventDefault(); e.stopPropagation(); openModal(animateModalCld, "cld", modalCld); });
  if (showCldFb) showCldFb.addEventListener("click", e => { e.preventDefault(); e.stopPropagation(); openModal(animateModalCld, "cld", modalCld); });
  if (showGif) showGif.addEventListener("click", e => { e.preventDefault(); e.stopPropagation(); openModal(animateModalGif, "gif", modalGif); });

  /* ---------------------------------------
     DIMMER — close; prevent default so it
     never scrolls if it's an <a>
  ---------------------------------------- */
  if (dimmer) {
    dimmer.addEventListener("click", e => {
      e.preventDefault();
      e.stopPropagation();
      closeAllModals();
    });
  }

  /* ---------------------------------------
     INSIDE MODALS — ONLY stopPropagation.
     Do NOT preventDefault; this preserves
     normal link behavior (e.g. <a download>)
  ---------------------------------------- */
  allModals.forEach(m => {
    if (m) {
      m.addEventListener("click", e => {
        e.stopPropagation();
      });
    }
  });

  /* ---------------------------------------
     BODY — click outside closes; don't
     preventDefault so normal page links work
  ---------------------------------------- */
  document.body.addEventListener("click", () => {
    closeAllModals();
  });

  /* Optional: ESC to close */
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeAllModals();
  });

  /* Optional: stop wheel/scroll when any modal is open */
  document.addEventListener("wheel", (e) => {
    if (document.body.classList.contains("modal-open")) {
      e.preventDefault();
    }
  }, { passive: false });

  // ── RESPOND TO EDITOR MESSAGES ───────────────────────────────
  window.addEventListener('message', e => {
    if (e.origin !== window.location.origin) return;
    const msg = e.data;

    switch (msg.type) {
      case 'openRsvp': openModal(animateModalRsvp, "rsvp", modalRsvp); break;
      case 'closeRsvp': if (animateModalRsvp) animateModalRsvp.reverse(); modalRsvp?.classList.remove("active"); closeAllModals(); break;

      case 'openCtc': openModal(animateModalCtc, "ctc", modalCtc); break;
      case 'closeCtc': if (animateModalCtc) animateModalCtc.reverse(); modalCtc?.classList.remove("active"); break;

      case 'openMsc': openModal(animateModalMsc, "msc", modalMsc); break;
      case 'closeMsc': if (animateModalMsc) animateModalMsc.reverse(); modalMsc?.classList.remove("active"); break;

      case 'openLtc': openModal(animateModalLtc, "ltc", modalLtc); break;
      case 'closeLtc': if (animateModalLtc) animateModalLtc.reverse(); modalLtc?.classList.remove("active"); break;

      case 'openCld': openModal(animateModalCld, "cld", modalCld); break;
      case 'closeCld': if (animateModalCld) animateModalCld.reverse(); modalCld?.classList.remove("active"); break;

      case 'openGif':
        if (animateModalMsc && !animateModalMsc.reversed()) {
          animateModalMsc.reverse();
          modalMsc?.classList.remove("active");
        }
        openModal(animateModalGif, "gif", modalGif);
        break;
      case 'closeGif': if (animateModalGif) animateModalGif.reverse(); modalGif?.classList.remove("active"); break;

      case 'closeAll':
        closeAllModals();
        break;

      case 'showMusicPanel':
        if (msg.mode === 'single') {
          closeAllModalsExcept(animateModalMsc);
          modalMsc?.classList.add("active");
          // Use opacity only - CSS handles visibility via modal-open class
          gsap.to(dimmer, { opacity: 1, duration: 0.3 });
          setBodyOpen("msc");
          if (animateModalMsc) animateModalMsc.restart();
        } else if (msg.mode === 'playlist') {
          closeAllModals();
        }
        break;

      case 'closeMusicPanel':
        if (animateModalMsc && !animateModalMsc.reversed()) {
          animateModalMsc.reverse();
        }
        modalMsc?.classList.remove("active");
        // Use opacity only - CSS handles visibility via modal-open class
        gsap.to(dimmer, { opacity: 0, duration: 0.3 });
        clearBodyOpen();
        break;
    }
  });

  // Initialize on load
  initNavModals();
})();

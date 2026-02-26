// public/js/opening-style-runtime.js
;(() => {
  const ORIGIN = location.origin;

  const defaults = {
    overlay:  '.start-overlay',
    startBtn: '#start-btn',
    mainCard: '.main-card',
    mainDiv:  '.container',
    header:   'header',
    initialStyle: 'tingkap_a',
    onDone: null,
  };

  let state = {
    openingStyle: 'tingkap_a',
    animating: false,
    tl: null,
    els: {},
  };

  const $ = (sel, root=document) => root.querySelector(sel);

  function ensureDoors(overlay) {
    if (!overlay) return;
    if (overlay.querySelector('.door-left') && overlay.querySelector('.door-right')) return;
    const left = document.createElement('div');
    const right = document.createElement('div');
    left.className = 'door door-left';
    right.className = 'door door-right';
    overlay.appendChild(left);
    overlay.appendChild(right);
  }
  function removeDoors(overlay) {
    overlay?.querySelectorAll('.door').forEach(el => el.remove());
  }

  function applyOpeningStyle(style) {
    state.openingStyle = style || 'tingkap_a';
    const { overlay } = state.els;
    if (!overlay) return;
    overlay.setAttribute('data-opening', state.openingStyle);
    if (state.openingStyle === 'tingkap_b') ensureDoors(overlay);
    else removeDoors(overlay);

    // Reset everything when style changes
    resetForNextRun();

    // Re-setup envelope flip if switching to tingkap_c
    if (state.openingStyle === 'tingkap_c') {
      setupEnvelopeFlip();
    }
  }

  function killTweens(el, includeChildren = false) {
    if (!window.gsap || !el) return;
    gsap.killTweensOf(el);
    if (includeChildren) el.querySelectorAll('*').forEach(ch => gsap.killTweensOf(ch));
  }

  // Hard reset before each show / run
  function resetForNextRun() {
    const { overlay, startBtn } = state.els;
    if (!overlay) return;

    try { state.tl && state.tl.kill(); } catch {}
    state.tl = null;

    killTweens(overlay, true);

    // Preserve overlay background settings before clearing
    const overlayBgColor = overlay.style.backgroundColor;
    const overlayHasDesignBg = overlay.dataset.hasDesignBg;

    // Clear *everything* that can move it
    gsap?.set(overlay, {
      clearProps: 'transform,opacity,will-change',
      x: 0, y: 0, z: 0, xPercent: 0, yPercent: 0,
      scale: 1, rotate: 0, rotateY: 0,
      transformOrigin: '50% 50%'
    });

    // Restore overlay background settings
    if (overlayHasDesignBg) overlay.dataset.hasDesignBg = overlayHasDesignBg;

    // tingkap_c: ensure solid background on overlay (envelope container is transparent for 3D flip)
    // Preserve custom color if set, otherwise default to white
    if (state.openingStyle === 'tingkap_c') {
      const currentBg = overlay.style.background || overlay.style.backgroundColor;
      // Only set white if no custom color is set
      if (!currentBg || currentBg === 'rgb(255, 255, 255)' || currentBg === '') {
        overlay.style.background = '#ffffff';
      }
      const envContainer = overlay.querySelector('.envelope-container');
      if (envContainer) {
        envContainer.style.backgroundColor = 'transparent';
      }
    }
    // Other opening styles - let CSS handle it (can be transparent/blur)

    overlay.querySelectorAll('.door').forEach(d => {
      gsap?.set(d, {
        clearProps: 'transform,opacity',
        x: 0, y: 0, z: 0, rotateY: 0,
        transformOrigin: (d.classList.contains('door-left') ? 'left center' : 'right center')
      });
    });

    // Reset envelope elements ONLY if NOT tingkap_c (tingkap_c handles its own setup)
    if (state.openingStyle !== 'tingkap_c') {
      const envelopeContainer = overlay.querySelector('.envelope-container');
      const envelope = overlay.querySelector('.envelope');
      const flap = overlay.querySelector('.envelope-flap');
      const front = overlay.querySelector('.envelope-front');
      const backText = overlay.querySelector('.envelope-back-text');
      const mainDiv = document.querySelector('.main-div');

      if (envelopeContainer) {
        // Preserve background-color before clearing (set by design background detection script)
        const savedBgColor = envelopeContainer.style.backgroundColor;
        const savedHasDesignBg = envelopeContainer.dataset.hasDesignBg;
        // Clear any inline styles or GSAP properties on container
        gsap?.set(envelopeContainer, {
          clearProps: 'all'
        });
        // Remove any inline display style to let CSS rule handle visibility
        envelopeContainer.style.display = '';
        // Restore background-color after clearing
        if (savedBgColor) envelopeContainer.style.backgroundColor = savedBgColor;
        if (savedHasDesignBg) envelopeContainer.dataset.hasDesignBg = savedHasDesignBg;
      }

      if (envelope) {
        gsap?.set(envelope, {
          clearProps: 'transform',
          rotateY: 0
        });
      }

      if (flap) {
        gsap?.set(flap, {
          clearProps: 'transform,opacity',
          rotateX: 0,
          opacity: 1
        });
      }

      if (front) {
        front.style.opacity = '1';
      }

      if (backText) {
        backText.style.opacity = '0';
        backText.style.display = 'none';
      }

      // Reset main-div if it was moved into envelope
      if (mainDiv) {
        gsap?.set(mainDiv, {
          clearProps: 'position,top,left,xPercent,yPercent,zIndex,scale,width,height,overflow,clipPath,boxShadow,willChange,opacity,transform'
        });
      }
    }

    // Reset start button
    if (startBtn) {
      startBtn.style.opacity = '1';
      startBtn.style.pointerEvents = 'auto';
      startBtn.style.display = '';
    }
  }

  function show(forceStyle) {
    const { overlay, mainCard, mainDiv, header, startBtn } = state.els;
    if (!overlay) return;

    resetForNextRun();

    // 🔒 Pin overlay to viewport to avoid flex reflow jumps
    Object.assign(overlay.style, {
      position: 'fixed',
      inset: '0',
      width: '100vw',
      height: '100vh',
      display: 'block',
      pointerEvents: 'auto',
      opacity: '1',
      transform: 'none',
      zIndex: '999'
    });

    // Make sure the host is visible (if you hide it after open)
    if (mainCard && getComputedStyle(mainCard).display === 'none') {
      mainCard.style.display = 'flex';
    }

    header?.classList.remove('visible');
    mainDiv?.classList.add('hide-others');

    if (forceStyle) applyOpeningStyle(forceStyle);

    // DON'T enable button here - let YouTube player's onReady callback handle it
    // This ensures button is only clickable when music player is ready
    // startBtn?.removeAttribute('disabled');

    // only one floaty tween
    if (window.gsap && startBtn && !startBtn.__floatyTween) {
      startBtn.__floatyTween = gsap.to(startBtn, {
        y: -20, duration: 0.5, repeat: -1, yoyo: true, ease: 'power1.inOut'
      });
    }

    state.animating = false;
  }

  function hide() {
    const { overlay, mainCard } = state.els;
    if (overlay) overlay.style.display = 'none';
    if (mainCard) mainCard.style.display = 'none';
  }

  async function runOpeningAnimation() {
    console.log('🎬 runOpeningAnimation called');
    const { overlay, mainCard, mainDiv, header } = state.els;

    // Debug: log background states before animation
    const envelopeContainer = overlay?.querySelector('.envelope-container');
    console.log('🎨 [Before Animation] overlay.dataset.hasDesignBg:', overlay?.dataset?.hasDesignBg);
    console.log('🎨 [Before Animation] overlay.style.backgroundColor:', overlay?.style?.backgroundColor);
    console.log('🎨 [Before Animation] envelopeContainer.dataset.hasDesignBg:', envelopeContainer?.dataset?.hasDesignBg);
    console.log('🎨 [Before Animation] envelopeContainer.style.backgroundColor:', envelopeContainer?.style?.backgroundColor);
    if (!overlay) {
      console.log('❌ No overlay found');
      return;
    }

    // Fallback if GSAP not loaded - just hide overlay without animation
    if (!window.gsap) {
      console.log('⚠️ GSAP not loaded - hiding overlay without animation');
      overlay.style.display = 'none';
      if (mainCard) mainCard.style.display = 'none';
      if (mainDiv) mainDiv.classList.remove("hide-others");
      if (header) header.classList.add("visible");
      if (typeof state.onDone === 'function') state.onDone();
      return;
    }

    if (state.animating) {
      console.log('⏳ Animation already running, skipping');
      return;
    }
    state.animating = true;

    // Make sure we start from the clean baseline
    resetForNextRun();

    // Debug: log background states AFTER reset
    const envContainerAfterReset = overlay?.querySelector('.envelope-container');
    console.log('🎨 [After Reset] overlay.dataset.hasDesignBg:', overlay?.dataset?.hasDesignBg);
    console.log('🎨 [After Reset] overlay.style.backgroundColor:', overlay?.style?.backgroundColor);
    console.log('🎨 [After Reset] envelopeContainer.dataset.hasDesignBg:', envContainerAfterReset?.dataset?.hasDesignBg);
    console.log('🎨 [After Reset] envelopeContainer.style.backgroundColor:', envContainerAfterReset?.style?.backgroundColor);

    // Let the browser commit styles to prevent first-run jumps
    await new Promise(r => requestAnimationFrame(r));

    try { state.tl && state.tl.kill(); } catch {}
    state.tl = gsap.timeline({
      defaults: { duration: 1, ease: "power2.inOut" },
      onStart: () => console.log('🎬 Timeline started playing'),
      onComplete: () => {
        overlay.style.display = 'none';
        if (mainCard) mainCard.style.display = 'none';
        if (mainDiv)  mainDiv.classList.remove("hide-others");
        if (header)   header.classList.add("visible");
        gsap.set(overlay, { clearProps: 'will-change' });
        state.animating = false;

        // Trigger gallery animations for tingkap_c AFTER envelope animation completes
        if (state.openingStyle === 'tingkap_c' && typeof window.doSomething === 'function') {
          window.doSomething();
          // Recalculate ScrollTrigger positions after DOM changes from envelope animation
          if (window.ScrollTrigger) {
            window.ScrollTrigger.refresh();
          }
        }

        if (typeof state.onDone === 'function') state.onDone();
      }
    });

    // Smoothness during the run
    gsap.set(overlay, { willChange: 'transform,opacity', force3D: true });

    // Style-specific clean starting states + animation
    switch (state.openingStyle) {
      case 'tingkap_b': {
        ensureDoors(overlay);
        const left  = overlay.querySelector('.door-left');
        const right = overlay.querySelector('.door-right');

        // start overlay fixed and not moving
        gsap.set(overlay, { x: 0, y: 0, xPercent: 0, yPercent: 0, opacity: 1 });

        // reset door planes
        gsap.set([left, right], { rotateY: 0, x: 0, y: 0, z: 0 });
        gsap.set(left,  { transformOrigin: 'left center'  });
        gsap.set(right, { transformOrigin: 'right center' });

        state.tl
          .to(left,  { rotateY: -100, duration: 1.0 }, 0)
          .to(right, { rotateY:  100, duration: 1.0 }, 0)
          .to(overlay, { opacity: 0, duration: 0.5 }, 0.7);
        break;
      }
      case 'tingkap_c': {
        // Envelope opening animation - entire card comes out
        const envelopeContainer = overlay.querySelector('.envelope-container');
        const envelope = overlay.querySelector('.envelope');
        const flap = overlay.querySelector('.envelope-flap');
        const front = overlay.querySelector('.envelope-front');
        const mainDiv = document.querySelector('.main-div');

        console.log('🎬 tingkap_c elements check:', {
          envelopeContainer: !!envelopeContainer,
          envelope: !!envelope,
          flap: !!flap,
          front: !!front,
          mainDiv: !!mainDiv
        });

        if (envelopeContainer && envelope && flap && mainDiv) {
          // Move card into envelope DOM temporarily (before animation)
          const originalParent = mainDiv.parentElement;
          const originalNextSibling = mainDiv.nextSibling;

          // Insert card into envelope (after front element)
          const frontEl = envelope.querySelector('.envelope-front');
          if (frontEl && frontEl.nextSibling) {
            envelope.insertBefore(mainDiv, frontEl.nextSibling);
          } else {
            envelope.appendChild(mainDiv);
          }

          // Start: envelope is closed, mainDiv hidden behind envelope-front
          gsap.set(overlay, {
            x: 0, y: 0, xPercent: 0, yPercent: 0, opacity: 1
          });

          gsap.set(flap, {
            transformOrigin: 'top center',
            rotateX: 0,
            zIndex: 15,
            opacity: 1
          });

          // Set flap faces initial state - front visible, back hidden
          const flapFront = flap.querySelector('.envelope-flap-front');
          const flapBack = flap.querySelector('.envelope-flap-back');
          if (flapFront) gsap.set(flapFront, { opacity: 1 });
          if (flapBack) gsap.set(flapBack, { opacity: 0 });

          gsap.set(front, {
            opacity: 1
          });

          // Get liner element for animation
          const liner = envelope.querySelector('.envelope-liner');

          // Liner starts hidden, will fade in as flap opens
          if (liner) {
            gsap.set(liner, { opacity: 0 });
          }

          // Position card centered in viewport, scaled down
          // z-index 1500 puts card above V-notch liner (1000) but below pocket clone (2000)
          // This makes the card appear INSIDE the envelope during the opening animation
          gsap.set(mainDiv, {
            position: 'fixed',
            top: '50%',
            left: '50%',
            xPercent: -50,
            yPercent: -40,
            scale: 0.5,
            opacity: 0,
            zIndex: 1500,
            transformOrigin: 'center center',
            width: 'min(100vw, 430px)',
            maxWidth: '430px',
            height: '100vh',
            overflow: 'hidden',
            clipPath: 'inset(20% 0 45% 0)',
            boxShadow: '0 20px 60px rgba(0, 0, 0, 0.3), 0 10px 30px rgba(0, 0, 0, 0.2)',
            willChange: 'transform, opacity, clip-path',
            force3D: true,
            backfaceVisibility: 'hidden'
          });

          // Envelope setup
          gsap.set(envelope, {
            position: 'relative',
            transformStyle: 'preserve-3d'
          });

          gsap.set(envelopeContainer, {
            willChange: 'opacity',
            force3D: true
          });

          console.log('🎬 tingkap_c animation setup - flap:', !!flap, 'front:', !!front, 'liner:', !!liner);

          // Animation sequence
          state.tl
            // 0. Setup - create V-notch liner on body and move card
            .call(() => {
              envelope.classList.add('flap-open');

              // Remove any existing liner clone
              const existingLiner = document.getElementById('vnotch-liner');
              if (existingLiner) existingLiner.remove();

              // Get envelope position for liner placement
              const envRect = envelope.getBoundingClientRect();

              // Get liner image URL from data attribute (set by EJS template)
              const linerUrl = liner?.dataset?.linerUrl || liner?.style?.backgroundImage || 'none';
              const linerPattern = linerUrl.startsWith('url(') ? linerUrl : (linerUrl !== 'none' ? `url('${linerUrl}')` : 'none');

              // Create V-notch liner on document.body (flap liner is on the actual flap element)
              // Calculate sizes for continuous image alignment (with reduced compression)
              const flapLinerHeight = envRect.height * 0.5 * 0.9; // 45% of envelope (90% of flap height)
              const vnotchHeight = envRect.height * 0.5; // 50% of envelope
              const totalHeight = (flapLinerHeight + vnotchHeight) * 1.33; // Increased by 33% to reduce compression

              const vnotchLiner = document.createElement('div');
              vnotchLiner.id = 'vnotch-liner';
              vnotchLiner.style.cssText = `
                position: fixed;
                top: ${envRect.top}px;
                left: ${envRect.left}px;
                width: ${envRect.width}px;
                height: ${vnotchHeight}px;
                background-color: white;
                background-image: ${linerPattern};
                background-size: ${envRect.width}px ${totalHeight}px;
                background-position: center ${-flapLinerHeight}px;
                clip-path: polygon(0 0, 50% 100%, 100% 0);
                opacity: 0;
                z-index: 1000;
                pointer-events: none;
              `;
              document.body.appendChild(vnotchLiner);

              envelope._vnotchLiner = vnotchLiner;

              // Clone the envelope-front to create a pocket overlay that covers the card
              // This makes the card appear inside the envelope pocket
              const existingPocket = document.getElementById('pocket-clone');
              if (existingPocket) existingPocket.remove();

              const frontEl = envelope.querySelector('.envelope-front');
              if (frontEl) {
                const frontRect = frontEl.getBoundingClientRect();
                const pocketClone = frontEl.cloneNode(true);
                pocketClone.id = 'pocket-clone';

                // Copy computed styles
                const frontStyle = window.getComputedStyle(frontEl);
                pocketClone.style.cssText = `
                  position: fixed;
                  top: ${frontRect.top}px;
                  left: ${frontRect.left}px;
                  width: ${frontRect.width}px;
                  height: ${frontRect.height}px;
                  z-index: 2000;
                  pointer-events: none;
                  background: ${frontStyle.background};
                  border: ${frontStyle.border};
                  clip-path: ${frontStyle.clipPath};
                  opacity: 0;
                `;
                // Copy CSS custom properties
                const envBg = frontEl.style.getPropertyValue('--env-bg');
                const envBorder = frontEl.style.getPropertyValue('--env-border');
                if (envBg) pocketClone.style.setProperty('--env-bg', envBg);
                if (envBorder) pocketClone.style.setProperty('--env-border', envBorder);

                document.body.appendChild(pocketClone);
                envelope._pocketClone = pocketClone;
              }

              // Move card to document.body so it appears above envelope when emerging
              document.body.appendChild(mainDiv);
            }, 0)
            // 1. Lift the flap up and back (opens outward, away from viewer)
            .to(flap, {
              rotateX: 160,
              duration: 1.5,
              ease: "power1.inOut",
              force3D: true,
              onStart: () => {
                console.log('🎬 Flap animation started');
                flap.classList.add('flap-open'); // Reduce shadow when open
                const flapFront = flap.querySelector('.envelope-flap-front');
                const flapBack = flap.querySelector('.envelope-flap-back');
                if (flapFront) flapFront.style.opacity = '1';
                if (flapBack) flapBack.style.opacity = '0';
              },
              onUpdate: function() {
                const rotation = Math.abs(gsap.getProperty(flap, 'rotateX'));
                const flapFront = flap.querySelector('.envelope-flap-front');
                const flapBack = flap.querySelector('.envelope-flap-back');
                const vnotchLiner = envelope._vnotchLiner;

                // Instant face swap at 90° - no transparency
                if (rotation > 90) {
                  if (flapFront) flapFront.style.opacity = '0';
                  if (flapBack) flapBack.style.opacity = '1';
                } else {
                  if (flapFront) flapFront.style.opacity = '1';
                  if (flapBack) flapBack.style.opacity = '0';
                }

                // V-notch liner fades in as flap lifts - starts after flap has opened a bit
                // Starts at 40°, fully visible at 100°
                if (vnotchLiner) {
                  const linerOpacity = Math.min(1, Math.max(0, (rotation - 40) / 60));
                  vnotchLiner.style.opacity = linerOpacity;
                }

                // Pocket clone fades in after button starts fading (at ~50°)
                // This ensures button is visible when user clicks
                const pocketClone = envelope._pocketClone;
                if (pocketClone) {
                  const pocketOpacity = Math.min(1, Math.max(0, (rotation - 50) / 40));
                  pocketClone.style.opacity = pocketOpacity;
                }
              },
              onComplete: () => {
                console.log('🎬 Flap animation complete');
                const vnotchLiner = envelope._vnotchLiner;
                if (vnotchLiner) vnotchLiner.style.opacity = '1';
                const pocketClone = envelope._pocketClone;
                if (pocketClone) pocketClone.style.opacity = '1';
              }
            }, 0)
            // 1b. Fade out the start button
            .to(state.els.startBtn, {
              opacity: 0,
              scale: 0.8,
              duration: 0.5,
              ease: "power2.in"
            }, 0)
            // 2. Card becomes visible (still behind envelope-front)
            .to(mainDiv, {
              opacity: 1,
              duration: 0.3
            }, 0.6)
            // 3. Card slides up - emerges from pocket, gradually reveal bottom
            .to(mainDiv, {
              yPercent: -80,
              scale: 0.55,
              clipPath: 'inset(20% 0 30% 0)',
              duration: 0.8,
              ease: "power1.out",
              force3D: true
            }, 0.9)
            // 4. Restore DOM - preserve visual position across containing-block change
            .call(() => {
              const rect = mainDiv.getBoundingClientRect();
              const vizCenterX = rect.left + rect.width / 2;
              const vizCenterY = rect.top + rect.height / 2;

              if (originalParent) {
                originalParent.insertBefore(mainDiv, originalNextSibling);
              }

              // Reposition using viewport-relative px so card stays visually identical
              gsap.set(mainDiv, {
                top: vizCenterY + 'px',
                left: vizCenterX + 'px',
                xPercent: -50,
                yPercent: -50,
                zIndex: 10000
              });
            }, null, 1.9)
            // 5. Fade envelope away (after DOM restoration at 1.9s so card isn't faded with it)
            .to(envelopeContainer, {
              opacity: 0,
              duration: 0.6,
              ease: "power1.inOut",
              force3D: true
            }, 2.0)
            // 5b. Fade out the V-notch liner and pocket clone
            .call(() => {
              const vnotchLiner = envelope._vnotchLiner;
              if (vnotchLiner) {
                gsap.to(vnotchLiner, {
                  opacity: 0,
                  duration: 0.6,
                  ease: "power1.inOut"
                });
              }
              const pocketClone = envelope._pocketClone;
              if (pocketClone) {
                gsap.to(pocketClone, {
                  opacity: 0,
                  duration: 0.6,
                  ease: "power1.inOut"
                });
              }
            }, null, 2.0)
            // 6a. Gradually remove crop
            .to(mainDiv, {
              clipPath: 'inset(0% 0 0% 0)',
              duration: 0.6,
              ease: "power1.inOut"
            }, 2.0)
            // 6b. Scale to full size and center on viewport
            .to(mainDiv, {
              top: '50%',
              left: '50%',
              scale: 1,
              xPercent: -50,
              yPercent: -50,
              duration: 0.8,
              ease: "power2.inOut",
              force3D: true
            }, 2.0)
            // 6c. Settle card vertically to its natural resting position (top of viewport)
            //     Only vertical — horizontal stays centered so desktop doesn't shift left
            .to(mainDiv, {
              top: 0,
              yPercent: 0,
              duration: 0.35,
              ease: "power1.inOut"
            }, 2.8)
            // 7. Fade overlay out and restore normal state
            .to(overlay, {
              opacity: 0,
              duration: 0.4,
              onComplete: () => {
                gsap.set(mainDiv, {
                  clearProps: 'position,top,left,right,xPercent,yPercent,zIndex,scale,width,height,maxWidth,overflow,clipPath,boxShadow,willChange,transform,opacity'
                });
                mainDiv.style.position = '';
                mainDiv.style.top = '';
                mainDiv.style.left = '';
                mainDiv.style.right = '';
                mainDiv.style.transform = '';
                mainDiv.style.width = '';
                mainDiv.style.maxWidth = '';
                mainDiv.style.margin = '';

                // Cleanup: remove the V-notch liner and pocket clone from body
                const vnotchLiner = document.getElementById('vnotch-liner');
                if (vnotchLiner) vnotchLiner.remove();
                const pocketClone = document.getElementById('pocket-clone');
                if (pocketClone) pocketClone.remove();
              }
            }, 3.1);
        } else {
          // Fallback: simple scale/fade if envelope elements not found
          console.warn('⚠️ tingkap_c: Missing required elements, using fallback animation');
          gsap.set(overlay, {
            x: 0, y: 0, xPercent: 0, yPercent: 0,
            transformOrigin: '50% 50%',
            scale: 1, opacity: 1
          });
          state.tl.to(overlay, { scale: 1.05, opacity: 0, duration: 0.8, ease: "power2.in" });
        }
        break;
      }
      case 'tingkap_d': {
        // Window D - Fade out (same as tingkap_a but fades instead of sliding)
        gsap.set(overlay, { y: 0, x: 0, xPercent: 0, yPercent: 0, opacity: 1 });
        state.tl.to(overlay, { opacity: 0, duration: 1.2, ease: "power2.inOut" });
        break;
      }
      case 'tingkap_a':
      default: {
        gsap.set(overlay, { y: 0, x: 0, xPercent: 0, yPercent: 0, opacity: 1 });
        state.tl.to(overlay, { y: "-100%", opacity: 0 });
        break;
      }
    }
  }

  // Store envelope flip handlers so we can remove them later
  let envelopeFlipHandlers = null;

  function setupEnvelopeFlip() {
    // Setup flip gesture for envelope (tingkap_c) - runs on page load
    const overlay = state.els.overlay;
    if (!overlay) return;

    // Only setup if tingkap_c is active
    const openingStyle = overlay.getAttribute('data-opening');
    if (openingStyle !== 'tingkap_c') {
      //console.log('Not tingkap_c mode, skipping envelope flip setup');
      // Remove old handlers if switching away from tingkap_c
      if (envelopeFlipHandlers) {
        cleanupEnvelopeFlip();
      }
      return;
    }

    const envelopeContainer = overlay.querySelector('.envelope-container');
    const envelope = overlay.querySelector('.envelope');
    const flipBtn = overlay.querySelector('#envelope-flip-btn');

    if (!envelopeContainer || !envelope) {
      //console.log('Envelope elements not found for flip setup');
      return;
    }

    if (!window.gsap) {
      console.warn('GSAP not loaded, cannot setup envelope flip');
      return;
    }

    // Clean up old handlers if already set up
    if (envelopeFlipHandlers) {
      cleanupEnvelopeFlip();
    }

    //console.log('Setting up envelope flip gesture for tingkap_c...');

    // Flip gesture state
    let isDragging = false;
    let startX = 0;
    let startY = 0;
    let currentRotation = 180; // Always start flipped to show back
    let baseRotation = 180;
    let isFlipped = true; // Always start in flipped state

    // Enable 3D flip for envelope
    // Clear previous properties and reset to back side to show animation
    // Don't use clearProps:'all' - it clears the rotation we're about to set
    // Instead, just override the specific properties we need
    gsap.set(envelope, {
      transformStyle: 'preserve-3d',
      transformOrigin: 'center center',
      backfaceVisibility: 'visible',
      rotateY: 180,  // Always start showing the back
      rotateX: 0,
      rotateZ: 0,
      x: 0,
      y: 0,
      z: 0,
      scale: 1,
      opacity: 1,
      force3D: true
    });
    //console.log('Envelope initial rotation set to:', gsap.getProperty(envelope, 'rotateY'));

    // Ensure container has perspective and set initial fade-in state
    // Always start hidden for animation
    // Preserve background-color before clearing (set by design background detection script)
    const savedBgColor = envelopeContainer.style.backgroundColor;
    const savedHasDesignBg = envelopeContainer.dataset.hasDesignBg;
    gsap.set(envelopeContainer, { clearProps: 'all' });
    gsap.set(envelopeContainer, {
      perspective: 1000,
      transformStyle: 'preserve-3d',
      opacity: 0,
      y: 30  // Start slightly lower for animation
    });
    // Restore data attribute
    if (savedHasDesignBg) envelopeContainer.dataset.hasDesignBg = savedHasDesignBg;

    // Container transparent for 3D flip
    envelopeContainer.style.backgroundColor = 'transparent';

    // Set initial visibility for back elements
    const envelopeBack = envelope.querySelector('.envelope-back');
    const backText = envelope.querySelector('.envelope-back-text');
    const backSubtitle = envelope.querySelector('.envelope-back-subtitle');
    const stamp = envelope.querySelector('.envelope-stamp');
    const flap = envelope.querySelector('.envelope-flap');
    const front = envelope.querySelector('.envelope-front');
    const startBtn = state.els.startBtn;

    /*

    console.log('Elements found during setup:', {
      envelopeBack: !!envelopeBack,
      backText: !!backText,
      backSubtitle: !!backSubtitle,
      stamp: !!stamp,
      flap: !!flap,
      front: !!front,
      startBtn: !!startBtn
    });
    */

    // Force reset all element states - always show back side for animation
    // Clear any previous GSAP properties AND inline styles first to avoid conflicts
    // IMPORTANT: Must clear transform on back elements because CSS has rotateY(180deg) that conflicts with container rotation
    // IMPORTANT: Must set display:block BEFORE setting opacity, otherwise GSAP animations won't work smoothly
    // CRITICAL: Do NOT touch rotateY at all - let CSS handle it completely
    // The CSS has rotateY(180deg) which counter-rotates elements to appear correct when envelope is at 180°

    // Setup the parent envelope-back div first
    if (envelopeBack) {
      envelopeBack.style.display = 'block';
      envelopeBack.style.opacity = '1';
      envelopeBack.style.transformStyle = 'preserve-3d';
      envelopeBack.style.backfaceVisibility = 'visible';
      //console.log('EnvelopeBack initial state set: display block, opacity 1');
    }

    if (backText) {
      // Don't use clearProps or removeAttribute - they clear the CSS transform!
      // Just set what we need via direct style manipulation
      backText.style.display = 'block';
      backText.style.opacity = '0';
      backText.style.transformStyle = 'preserve-3d';
      backText.style.backfaceVisibility = 'visible';
      //console.log('BackText initial state set: display block, opacity 0 (CSS rotateY preserved)');
    }
    if (backSubtitle) {
      backSubtitle.style.display = 'block';
      backSubtitle.style.opacity = '1';
      backSubtitle.style.transformStyle = 'preserve-3d';
      backSubtitle.style.backfaceVisibility = 'visible';
      //console.log('BackSubtitle initial state set: display block, opacity 1 (CSS rotateY preserved)');
    }
    if (stamp) {
      stamp.style.display = 'block';
      stamp.style.opacity = '1';
      stamp.style.transformStyle = 'preserve-3d';
      stamp.style.backfaceVisibility = 'visible';
      //console.log('Stamp initial state set: display block, opacity 1 (CSS rotateY preserved)');
    }
    if (flap) {
      // Preserve CSS custom properties before clearing (theme colors from EJS)
      const flapBg = flap.style.getPropertyValue('--flap-bg');
      const flapBorder = flap.style.getPropertyValue('--flap-border');

      gsap.set(flap, { clearProps: 'all' });
      flap.removeAttribute('style');
      // Flap starts hidden since envelope starts showing back (rotateY: 180)
      // Flap becomes visible when envelope flips to front (rotateY: 0)
      gsap.set(flap, { opacity: 0, display: 'block' });

      // Restore CSS custom properties for theme colors
      if (flapBg) flap.style.setProperty('--flap-bg', flapBg);
      if (flapBorder) flap.style.setProperty('--flap-border', flapBorder);
      //console.log('Flap initial state set: opacity 0 - CSS vars preserved');
    }
    if (front) {
      // Preserve CSS custom properties before clearing (theme colors from EJS)
      const envBg = front.style.getPropertyValue('--env-bg');
      const envBorder = front.style.getPropertyValue('--env-border');

      gsap.set(front, { clearProps: 'all' });
      front.removeAttribute('style');
      gsap.set(front, { opacity: 0, display: 'block' });

      // Restore CSS custom properties for theme colors
      if (envBg) front.style.setProperty('--env-bg', envBg);
      if (envBorder) front.style.setProperty('--env-border', envBorder);
      //console.log('Front initial state set: opacity 0, display block - CSS vars preserved');
    }
    if (startBtn) {
      gsap.set(startBtn, { clearProps: 'all' });
      startBtn.removeAttribute('style');
      startBtn.style.opacity = 0;
      startBtn.style.display = '';
      startBtn.style.pointerEvents = 'none';
     // console.log('StartBtn initial state set: opacity 0 - all styles cleared');
    }

    // Hide liner initially - only show when flap opens
    const liner = envelope.querySelector('.envelope-liner');
    if (liner) {
      liner.style.opacity = '0';
    }

    // Flap-back visibility is handled by CSS backface-visibility
    // Don't set opacity - let 3D transforms handle it

    // Always run intro animation
    // Delay timeline start slightly to ensure it runs even after design changes
    // This ensures the envelope container opacity reset takes effect before animation starts
    setTimeout(() => {
      //console.log('========================================');
      //console.log('Starting tingkap_c envelope intro animation...');
      //console.log('Initial envelope rotation:', currentRotation, 'isFlipped:', isFlipped);
      //console.log('========================================');

      // Animation sequence timeline
      const introTimeline = gsap.timeline();

      //console.log('Adding animations to timeline. envelopeContainer:', !!envelopeContainer, 'backText:', !!backText);

      // 1. Fade in and move up envelope container
      introTimeline.to(envelopeContainer, {
        opacity: 1,
        y: 0,
        duration: 0.8,
        ease: "power2.out",
        immediateRender: false,
        force3D: true,
        onStart: () => {
          //console.log('Envelope container fade-in started');
          // Keep flap liner hidden - will be shown via onUpdate during flips
        },
        onUpdate: () => {
          const progress = introTimeline.progress();
          //console.log('Timeline progress:', progress.toFixed(2), 'Container opacity:', gsap.getProperty(envelopeContainer, 'opacity'));
        },
        onComplete: () => {
          /*
          console.log('Envelope container fade-in complete');
          console.log('Container final state:', {
            opacity: gsap.getProperty(envelopeContainer, 'opacity'),
            y: gsap.getProperty(envelopeContainer, 'y')
          });*/
        }
      });

      // 2. Fade in "You are invited" text (stamp and subtitle are already visible)
      if (backText) {
        // Use simple opacity animation without touching transform
        const startOpacity = parseFloat(backText.style.opacity) || 0;
        introTimeline.fromTo(backText,
          { opacity: startOpacity },
          {
            opacity: 1,
            duration: 0.6,
            ease: "power2.out",
            immediateRender: false,
            // Ensure GSAP doesn't add transform properties
            force3D: false,
            onStart: () => {
              //console.log('BackText fade-in started');
              //console.log('BackText computed transform:', window.getComputedStyle(backText).transform);
            },
            onUpdate: () => {
              //console.log('BackText opacity during animation:', gsap.getProperty(backText, 'opacity'));
            },
            onComplete: () => {
              //console.log('BackText fade-in complete');
              //console.log('BackText final transform:', window.getComputedStyle(backText).transform);
            }
          },
          "+=0.2"
        );
      } else {
       // console.warn('backText not found, skipping text fade-in animation');
      }

      // 3. After animation completes, trigger auto-flip
      introTimeline.call(() => {
        //console.log('Intro animation complete, triggering auto-flip after 1s delay');
        // Auto-flip to front after 1 second
        setTimeout(() => {
          //console.log('Auto-flipping envelope to front');

          isFlipped = false;
          currentRotation = 0;
          baseRotation = 0;

          gsap.to(envelope, {
            rotateY: 0,
            duration: 0.8,
            ease: "power2.inOut",
            force3D: true,
            onUpdate: () => {
              const progress = Math.abs(gsap.getProperty(envelope, 'rotateY'));
              const isShowingBack = progress > 90;

              // Re-query elements to ensure fresh references
              const _backText = envelope.querySelector('.envelope-back-text');
              const _backSubtitle = envelope.querySelector('.envelope-back-subtitle');
              const _stamp = envelope.querySelector('.envelope-stamp');
              const _flap = envelope.querySelector('.envelope-flap');
              const _front = envelope.querySelector('.envelope-front');
              const _startBtn = state.els.startBtn;

              if (_backText) {
                _backText.style.opacity = isShowingBack ? 1 : 0;
                _backText.style.display = isShowingBack ? 'block' : 'none';
              }

              if (_backSubtitle) {
                _backSubtitle.style.opacity = isShowingBack ? 1 : 0;
                _backSubtitle.style.display = isShowingBack ? 'block' : 'none';
              }

              if (_stamp) {
                _stamp.style.opacity = isShowingBack ? 1 : 0;
                _stamp.style.display = isShowingBack ? 'block' : 'none';
              }

              // Hide flap when showing back of envelope
              if (_flap) {
                _flap.style.opacity = isShowingBack ? 0 : 1;
              }

              if (_front) {
                _front.style.opacity = isShowingBack ? 0 : 1;
              }

              if (_startBtn) {
                _startBtn.style.opacity = isShowingBack ? 0 : 1;
                _startBtn.style.pointerEvents = isShowingBack ? 'none' : 'auto';
              }
            },
            onComplete: () => {
              // Re-query elements to ensure fresh references for final state
              const _backText = envelope.querySelector('.envelope-back-text');
              const _backSubtitle = envelope.querySelector('.envelope-back-subtitle');
              const _stamp = envelope.querySelector('.envelope-stamp');
              const _flap = envelope.querySelector('.envelope-flap');
              const _front = envelope.querySelector('.envelope-front');
              const _startBtn = state.els.startBtn;

              /*

              console.log('Auto-flip complete - setting final state. Elements found:', {
                backText: !!_backText,
                backSubtitle: !!_backSubtitle,
                stamp: !!_stamp,
                flap: !!_flap,
                front: !!_front,
                startBtn: !!_startBtn
              }); */

              //console.log('Setting backText/subtitle/stamp to hidden, flap/front/startBtn to visible');

              // Ensure final state is correct
              if (_backText) {
                _backText.style.opacity = 0;
                _backText.style.display = 'none';
              }

              if (_backSubtitle) {
                _backSubtitle.style.opacity = 0;
                _backSubtitle.style.display = 'none';
              }

              if (_stamp) {
                _stamp.style.opacity = 0;
                _stamp.style.display = 'none';
              }

              if (_flap) {
                _flap.style.opacity = 1;
                _flap.style.display = '';
              }

              // Hide liner on front view - flap-back uses CSS backface-visibility
              const _liner = envelope.querySelector('.envelope-liner');
              if (_liner) {
                _liner.style.opacity = 0;
              }

              if (_front) {
                _front.style.opacity = 1;
                _front.style.display = '';
              }

              if (_startBtn) {
                _startBtn.style.opacity = 1;
                _startBtn.style.display = '';
                _startBtn.style.pointerEvents = 'auto';
              }
            }
          });
        }, 1000);
      });

    }, 100); // 100ms delay to ensure setup completes before animation starts

    const handleStart = (e) => {
     // console.log('handleStart triggered! Event type:', e.type);
      e.preventDefault();
      e.stopPropagation();
      const touch = e.touches ? e.touches[0] : e;
      isDragging = true;
      startX = touch.clientX;
      startY = touch.clientY;
      baseRotation = currentRotation; // Remember where we started
      //console.log('Envelope drag started at:', startX, startY, 'baseRotation:', baseRotation);
    };

    const handleMove = (e) => {
      if (!isDragging) return;
      e.preventDefault();
      e.stopPropagation();
      const touch = e.touches ? e.touches[0] : e;
      const deltaX = touch.clientX - startX;
      const deltaY = touch.clientY - startY;

      // Increase sensitivity: multiply by 2 so less drag distance needed
      const deltaDegrees = (deltaX / window.innerWidth) * 360;
      currentRotation = Math.max(-180, Math.min(180, baseRotation + deltaDegrees));

      // Calculate position offset with dampening (multiply by 0.3 to make movement subtle)
      const offsetX = deltaX * 0.3;
      const offsetY = deltaY * 0.3;

      //console.log('Rotating envelope to:', currentRotation, 'Moving by:', offsetX, offsetY);

      gsap.set(envelope, {
        rotateY: currentRotation,
        x: offsetX,
        y: offsetY,
        force3D: true
      });

      const isShowingBack = Math.abs(currentRotation) > 90;

      // Show/hide elements based on rotation
      const backText = envelope.querySelector('.envelope-back-text');
      const backSubtitle = envelope.querySelector('.envelope-back-subtitle');
      const stamp = envelope.querySelector('.envelope-stamp');
      const flap = envelope.querySelector('.envelope-flap');
      const front = envelope.querySelector('.envelope-front');
      const startBtn = state.els.startBtn;

      if (backText) {
        backText.style.opacity = isShowingBack ? 1 : 0;
        backText.style.display = isShowingBack ? 'block' : 'none';
      }

      if (backSubtitle) {
        backSubtitle.style.opacity = isShowingBack ? 1 : 0;
        backSubtitle.style.display = isShowingBack ? 'block' : 'none';
      }

      if (stamp) {
        stamp.style.opacity = isShowingBack ? 1 : 0;
        stamp.style.display = isShowingBack ? 'block' : 'none';
      }

      // Hide flap when showing back of envelope
      if (flap) {
        flap.style.opacity = isShowingBack ? 0 : 1;
      }

      if (front) {
        front.style.opacity = isShowingBack ? 0 : 1;
        front.style.display = isShowingBack ? 'none' : 'block';
      }

      if (startBtn) {
        startBtn.style.opacity = isShowingBack ? 0 : 1;
        startBtn.style.display = isShowingBack ? 'none' : '';
        startBtn.style.pointerEvents = isShowingBack ? 'none' : 'auto';
      }
    };

    const handleEnd = (e) => {
      if (!isDragging) return;
      isDragging = false;
      if (e) {
        e.preventDefault();
        e.stopPropagation();
      }
      //console.log('Envelope drag ended, rotation:', currentRotation);

      // Snap to 0 or 180
      const targetRotation = Math.abs(currentRotation) > 90 ? (currentRotation > 0 ? 180 : -180) : 0;
      isFlipped = targetRotation !== 0;

      // Update currentRotation to the target so next drag starts from correct position
      currentRotation = targetRotation;

      //console.log('Snapping to:', targetRotation, 'isFlipped:', isFlipped);

      gsap.to(envelope, {
        rotateY: targetRotation,
        x: 0,
        y: 0,
        duration: 0.4,
        ease: "power2.out",
        force3D: true,
        onUpdate: function() {
          // Update visibility during animation based on current rotation
          const currentRot = Math.abs(gsap.getProperty(envelope, 'rotateY'));
          const isShowingBack = currentRot > 90;

          // Liner stays hidden during flip
          const liner = envelope.querySelector('.envelope-liner');
          if (liner) {
            liner.style.opacity = 0;
          }

          const front = envelope.querySelector('.envelope-front');
          if (front) {
            front.style.opacity = isShowingBack ? 0 : 1;
          }
        },
        onComplete: () => {
          const backText = envelope.querySelector('.envelope-back-text');
          const backSubtitle = envelope.querySelector('.envelope-back-subtitle');
          const stamp = envelope.querySelector('.envelope-stamp');
          const flap = envelope.querySelector('.envelope-flap');
          const front = envelope.querySelector('.envelope-front');
          const startBtn = state.els.startBtn;

          // Show back text when flipped
          if (backText) {
            backText.style.opacity = isFlipped ? 1 : 0;
            backText.style.display = isFlipped ? 'block' : 'none';
          }

          // Show subtitle when flipped
          if (backSubtitle) {
            backSubtitle.style.opacity = isFlipped ? 1 : 0;
            backSubtitle.style.display = isFlipped ? 'block' : 'none';
          }

          // Show stamp when flipped
          if (stamp) {
            stamp.style.opacity = isFlipped ? 1 : 0;
            stamp.style.display = isFlipped ? 'block' : 'none';
          }

          // Hide flap when flipped (showing back)
          const _flap = envelope.querySelector('.envelope-flap');
          if (_flap) {
            _flap.style.opacity = isFlipped ? 0 : 1;
          }

          // Hide front when flipped
          if (front) {
            front.style.opacity = isFlipped ? 0 : 1;
            front.style.display = isFlipped ? 'none' : 'block';
          }

          // Hide start button when flipped
          if (startBtn) {
            startBtn.style.opacity = isFlipped ? 0 : 1;
            startBtn.style.display = isFlipped ? 'none' : '';
            startBtn.style.pointerEvents = isFlipped ? 'none' : 'auto';
          }
        }
      });
    };

    // Flip button click handler
    const handleFlipBtnClick = (e) => {
      e.preventDefault();
      e.stopPropagation();

      // Toggle flip state
      const targetRotation = isFlipped ? 0 : 180;
      isFlipped = !isFlipped;
      currentRotation = targetRotation;

      //console.log('Flip button clicked, flipping to:', targetRotation);

      // Add spinning animation to button icon
      if (flipBtn) {
        flipBtn.classList.add('flipping');
        // Remove class after animation completes
        setTimeout(() => {
          flipBtn.classList.remove('flipping');
        }, 600);
      }

      gsap.to(envelope, {
        rotateY: targetRotation,
        duration: 0.6,
        ease: "power2.inOut",
        force3D: true,
        onUpdate: () => {
          // Update elements during flip animation
          const progress = Math.abs(gsap.getProperty(envelope, 'rotateY'));
          const isShowingBack = progress > 90;

          const backText = envelope.querySelector('.envelope-back-text');
          const backSubtitle = envelope.querySelector('.envelope-back-subtitle');
          const stamp = envelope.querySelector('.envelope-stamp');
          const flap = envelope.querySelector('.envelope-flap');
          const front = envelope.querySelector('.envelope-front');
          const startBtn = state.els.startBtn;

          if (backText) {
            backText.style.opacity = isShowingBack ? 1 : 0;
            backText.style.display = isShowingBack ? 'block' : 'none';
          }

          if (backSubtitle) {
            backSubtitle.style.opacity = isShowingBack ? 1 : 0;
            backSubtitle.style.display = isShowingBack ? 'block' : 'none';
          }

          if (stamp) {
            stamp.style.opacity = isShowingBack ? 1 : 0;
            stamp.style.display = isShowingBack ? 'block' : 'none';
          }

          // Hide flap when showing back of envelope
          if (flap) {
            flap.style.opacity = isShowingBack ? 0 : 1;
          }

          if (front) {
            front.style.opacity = isShowingBack ? 0 : 1;
            front.style.display = isShowingBack ? 'none' : 'block';
          }

          if (startBtn) {
            startBtn.style.opacity = isShowingBack ? 0 : 1;
            startBtn.style.display = isShowingBack ? 'none' : '';
            startBtn.style.pointerEvents = isShowingBack ? 'none' : 'auto';
          }
        },
        onComplete: () => {
          const backText = envelope.querySelector('.envelope-back-text');
          const backSubtitle = envelope.querySelector('.envelope-back-subtitle');
          const stamp = envelope.querySelector('.envelope-stamp');
          const front = envelope.querySelector('.envelope-front');
          const startBtn = state.els.startBtn;

          // Ensure final states are correct
          if (backText) {
            backText.style.opacity = isFlipped ? 1 : 0;
            backText.style.display = isFlipped ? 'block' : 'none';
          }

          if (backSubtitle) {
            backSubtitle.style.opacity = isFlipped ? 1 : 0;
            backSubtitle.style.display = isFlipped ? 'block' : 'none';
          }

          if (stamp) {
            stamp.style.opacity = isFlipped ? 1 : 0;
            stamp.style.display = isFlipped ? 'block' : 'none';
          }

          // Hide flap when flipped (showing back)
          const _flap = envelope.querySelector('.envelope-flap');
          if (_flap) {
            _flap.style.opacity = isFlipped ? 0 : 1;
          }

          if (front) {
            front.style.opacity = isFlipped ? 0 : 1;
            front.style.display = isFlipped ? 'none' : 'block';
          }

          if (startBtn) {
            startBtn.style.opacity = isFlipped ? 0 : 1;
            startBtn.style.display = isFlipped ? 'none' : '';
            startBtn.style.pointerEvents = isFlipped ? 'none' : 'auto';
          }
        }
      });
    };

    // Attach flip button click handler
    if (flipBtn) {
      flipBtn.addEventListener('click', handleFlipBtnClick);
      flipBtn.addEventListener('touchend', handleFlipBtnClick, { passive: false });
      //console.log('Flip button handler attached');
    }

    // Attach start events only to envelope container
    envelopeContainer.addEventListener('touchstart', handleStart, { passive: false });
    envelopeContainer.addEventListener('mousedown', handleStart);

    // Attach move/end events to document to track drag even outside envelope
    document.addEventListener('touchmove', handleMove, { passive: false });
    document.addEventListener('mousemove', handleMove);
    document.addEventListener('touchend', handleEnd, { passive: false });
    document.addEventListener('mouseup', handleEnd);
    document.addEventListener('touchcancel', handleEnd, { passive: false });
    envelopeContainer.addEventListener('mouseleave', handleEnd);

    // Store handlers and elements for cleanup
    envelopeFlipHandlers = {
      envelopeContainer,
      flipBtn,
      handleStart,
      handleMove,
      handleEnd,
      handleFlipBtnClick
    };

    //console.log('Envelope flip listeners attached to:', envelopeContainer);
  }

  function cleanupEnvelopeFlip() {
    if (!envelopeFlipHandlers) return;

    const { envelopeContainer, flipBtn, handleStart, handleMove, handleEnd, handleFlipBtnClick } = envelopeFlipHandlers;

    // Remove all event listeners
    envelopeContainer.removeEventListener('touchstart', handleStart);
    envelopeContainer.removeEventListener('mousedown', handleStart);
    document.removeEventListener('touchmove', handleMove);
    document.removeEventListener('mousemove', handleMove);
    document.removeEventListener('touchend', handleEnd);
    document.removeEventListener('mouseup', handleEnd);
    document.removeEventListener('touchcancel', handleEnd);
    envelopeContainer.removeEventListener('mouseleave', handleEnd);

    // Remove flip button listeners
    if (flipBtn && handleFlipBtnClick) {
      flipBtn.removeEventListener('click', handleFlipBtnClick);
      flipBtn.removeEventListener('touchend', handleFlipBtnClick);
    }

    envelopeFlipHandlers = null;
    //console.log('Envelope flip listeners removed');
  }

  function wireStartButton() {
    const { startBtn } = state.els;
    if (!startBtn) return;

    // If GSAP not loaded yet, retry in 100ms
    if (!window.gsap) {
      setTimeout(wireStartButton, 100);
      return;
    }

    if (startBtn.__wired) return;
    startBtn.__wired = true;

    startBtn.addEventListener('click', async () => {
      // Trigger design bundle loading & animations IMMEDIATELY
      if (window.__pendingDesign && window.reinitDesignAfterOpen) {
        // Start loading design bundle in parallel with envelope animation
        window.reinitDesignAfterOpen().catch(err => {
          console.warn('Design init failed:', err);
        });
      }

      // Trigger page-level animations - DELAY for tingkap_c until envelope animation completes
      if (state.openingStyle !== 'tingkap_c') {
        // For tingkap_a and tingkap_b, trigger animations immediately
        if (typeof window.doSomething === 'function') {
          window.doSomething();
        }
      }
      // For tingkap_c, doSomething will be called in the timeline's onComplete

      // Play music if player is ready (only if YouTube loaded successfully)
      if (window.player && window.playerReady && typeof window.player.playVideo === 'function') {
        try {
          window.player.unMute?.();
          window.player.playVideo();
          console.log('🎵 Music playing');
        } catch (e) {
          console.warn('⚠️ Failed to play music:', e);
        }
      } else {
        console.log('ℹ️ No music - YouTube not available');
      }
      console.log('🔘 Button clicked, running animation...');
      runOpeningAnimation();
    });
  }

  function onMessage(e) {
    if (e.origin !== ORIGIN) return;
    const { type, value } = e.data || {};
    if (type === 'setOpeningStyle') applyOpeningStyle(value);
  }

  function init(opts = {}) {
    const cfg = { ...defaults, ...opts };

    state.els.overlay = $(cfg.overlay);
    state.els.startBtn = $(cfg.startBtn);
    state.els.mainCard = $(cfg.mainCard);
    state.els.mainDiv  = $(cfg.mainDiv) || document.body;
    state.els.header   = $(cfg.header);
    state.onDone       = cfg.onDone;

    const domStyle = state.els.overlay?.getAttribute('data-opening');
    applyOpeningStyle(domStyle || cfg.initialStyle);

    show();          // paint overlay + floaty
    setupEnvelopeFlip();  // Setup flip gesture (only works for tingkap_c)
    wireStartButton();
    window.addEventListener('message', onMessage);
  }

  window.OpeningStyleRuntime = {
    init,
    applyOpeningStyle,
    show,
    hide
  };
})();

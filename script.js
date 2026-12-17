// ==========================================================================
// PORTFOLIO JAVASCRIPT — ALBERT RAFAEL SINAGA
// 3D Physics Lanyard Badge (Three.js + Rapier) + Lenis Smooth Scroll
// ==========================================================================

import { createBadgeScene } from './assets/badge/badge-scene.js';

(() => {
    'use strict';

    // Force scroll to top on page load and refresh (disable browser scroll restoration)
    if ('scrollRestoration' in history) {
        history.scrollRestoration = 'manual';
    }
    window.scrollTo(0, 0);

    window.addEventListener('beforeunload', () => {
        window.scrollTo(0, 0);
    });

    // ==========================================================================
    // 1. LENIS SMOOTH SCROLL & NAVBAR SMOOTH NAVIGATION
    // ==========================================================================
    let lenis = null;
    try {
        if (typeof Lenis !== 'undefined') {
            lenis = new Lenis({
                duration: 1.2,
                easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
                smoothWheel: true,
                touchMultiplier: 1.5,
            });

            // Ensure Lenis starts at top
            lenis.scrollTo(0, { immediate: true });

            function raf(time) {
                lenis.raf(time);
                requestAnimationFrame(raf);
            }
            requestAnimationFrame(raf);
        }
    } catch (e) {
        console.warn('Lenis scroll error:', e);
    }

    // Double ensure scroll to top on DOMContentLoaded and load
    window.addEventListener('load', () => {
        window.scrollTo(0, 0);
        if (lenis) {
            lenis.scrollTo(0, { immediate: true });
        }
    });

    // Smooth scroll for navbar buttons & hash anchor links
    document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
        anchor.addEventListener('click', (e) => {
            const href = anchor.getAttribute('href');
            if (!href || href === '#') return;

            const target = document.querySelector(href);
            if (target) {
                e.preventDefault();

                const offset = href === '#home' ? 0 : -64;

                if (lenis) {
                    lenis.scrollTo(href === '#home' ? 0 : target, {
                        offset: offset,
                        duration: 1.2,
                    });
                } else {
                    const targetTop = href === '#home'
                        ? 0
                        : target.getBoundingClientRect().top + window.scrollY - 64;
                    window.scrollTo({
                        top: Math.max(0, targetTop),
                        behavior: 'smooth',
                    });
                }

                if (history.pushState) {
                    history.pushState(null, '', href);
                }
            }
        });
    });

    // ==========================================================================
    // 2. RECENT.DESIGN 3D PIXEL-PARTICLE THEME TOGGLE SWITCH ENGINE
    // ==========================================================================
    const toggleBtn = document.getElementById('theme-toggle');
    const toggleCanvas = document.getElementById('toggle-canvas');
    const storedTheme = localStorage.getItem('theme');
    const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    let isDarkMode = storedTheme === 'dark' || (!storedTheme && prefersDark);

    // Apply initial body theme & toggle state
    if (isDarkMode) {
        document.body.classList.add('dark');
        if (toggleBtn) toggleBtn.setAttribute('aria-checked', 'true');
    } else {
        document.body.classList.remove('dark');
        if (toggleBtn) toggleBtn.setAttribute('aria-checked', 'false');
    }

    if (toggleCanvas) {
        const ctx = toggleCanvas.getContext('2d');
        const SUN_PIXELS = [
            [7,2],[3,3],[7,3],[11,3],[4,4],[10,4],[6,5],[7,5],[8,5],
            [5,6],[6,6],[7,6],[8,6],[9,6],[2,7],[3,7],[5,7],[6,7],
            [7,7],[8,7],[9,7],[11,7],[12,7],[5,8],[6,8],[7,8],[8,8],
            [9,8],[6,9],[7,9],[8,9],[4,10],[10,10],[3,11],[7,11],[11,11],[7,12]
        ];

        const MOON_STAR_PIXELS = [
            [5,3],[6,3],[7,3],[11,3],[4,4],[5,4],[10,4],[11,4],[12,4],[3,5],[4,5],[5,5],[11,5],
            [3,6],[4,6],[5,6],[3,7],[4,7],[5,7],[3,8],[4,8],[5,8],[3,9],[4,9],[5,9],[6,9],
            [4,10],[5,10],[6,10],[7,10],[8,10],[5,11],[6,11],[7,11],[8,11]
        ];

        const particleCount = SUN_PIXELS.length; // 37
        const particles = [];

        for (let i = 0; i < particleCount; i++) {
            const initialCoords = isDarkMode 
                ? (MOON_STAR_PIXELS[i] || MOON_STAR_PIXELS[i % MOON_STAR_PIXELS.length]) 
                : SUN_PIXELS[i];
            particles.push({
                x: initialCoords[0],
                y: initialCoords[1],
                targetX: initialCoords[0],
                targetY: initialCoords[1],
                originX: initialCoords[0],
                originY: initialCoords[1],
                scatterVx: 0,
                scatterVy: 0,
                alpha: 1,
            });
        }

        let animProgress = 1;
        let isAnimating = false;
        let animStartTime = 0;
        const ANIM_DURATION = 420; // ms

        const renderParticles = () => {
            ctx.clearRect(0, 0, toggleCanvas.width, toggleCanvas.height);
            const scale = toggleCanvas.width / 15; // ~3.2px per grid unit
            const pSize = 2.7;

            const isDarkNow = document.body.classList.contains('dark');
            ctx.fillStyle = isDarkNow ? 'rgba(255, 255, 255, 0.95)' : 'rgba(35, 36, 40, 0.95)';
            ctx.shadowColor = isDarkNow ? 'rgba(165, 180, 252, 0.85)' : 'rgba(245, 158, 11, 0.65)';
            ctx.shadowBlur = isDarkNow ? 4 : 2;

            for (let i = 0; i < particles.length; i++) {
                const p = particles[i];
                if (p.alpha <= 0.02) continue;

                const drawX = p.x * scale;
                const drawY = p.y * scale;

                ctx.globalAlpha = p.alpha;
                ctx.fillRect(Math.round(drawX), Math.round(drawY), pSize, pSize);
            }
            ctx.globalAlpha = 1;
        };

        const updateAnimation = (now) => {
            if (!isAnimating) return;
            const elapsed = now - animStartTime;
            animProgress = Math.min(1, elapsed / ANIM_DURATION);

            // Phase 1 (0 -> 0.45): Dissolve & Scatter explosion
            // Phase 2 (0.45 -> 1.0): Snap to target with spring physics
            for (let i = 0; i < particles.length; i++) {
                const p = particles[i];

                if (animProgress < 0.45) {
                    const scatterT = animProgress / 0.45;
                    p.x = p.originX + p.scatterVx * scatterT;
                    p.y = p.originY + p.scatterVy * scatterT;
                } else {
                    const reassembleT = (animProgress - 0.45) / 0.55;
                    // Smooth spring interpolation
                    const springEase = (t) => Math.sin(t * Math.PI / 2);
                    const tClamped = springEase(reassembleT);
                    const scatterEndX = p.originX + p.scatterVx;
                    const scatterEndY = p.originY + p.scatterVy;

                    p.x = scatterEndX + (p.targetX - scatterEndX) * tClamped;
                    p.y = scatterEndY + (p.targetY - scatterEndY) * tClamped;
                }
            }

            renderParticles();

            if (animProgress < 1) {
                requestAnimationFrame(updateAnimation);
            } else {
                isAnimating = false;
                for (let i = 0; i < particles.length; i++) {
                    const p = particles[i];
                    p.x = p.targetX;
                    p.y = p.targetY;
                    p.originX = p.targetX;
                    p.originY = p.targetY;
                }
                renderParticles();
            }
        };

        const triggerMorph = (toDark) => {
            const targets = toDark ? MOON_STAR_PIXELS : SUN_PIXELS;
            for (let i = 0; i < particles.length; i++) {
                const p = particles[i];
                p.originX = p.x;
                p.originY = p.y;
                const target = targets[i] || targets[i % targets.length];
                p.targetX = target[0];
                p.targetY = target[1];

                // Scatter vector radiating outward with random noise
                const dx = p.originX - 7;
                const dy = p.originY - 7;
                const angle = Math.atan2(dy, dx) + (Math.random() - 0.5) * 1.8;
                const dist = 3.5 + Math.random() * 5.5;
                p.scatterVx = Math.cos(angle) * dist;
                p.scatterVy = Math.sin(angle) * dist;
            }

            isAnimating = true;
            animStartTime = performance.now();
            requestAnimationFrame(updateAnimation);
        };

        // Initial draw
        renderParticles();

        if (toggleBtn) {
            toggleBtn.addEventListener('click', () => {
                isDarkMode = document.body.classList.toggle('dark');
                toggleBtn.setAttribute('aria-checked', isDarkMode ? 'true' : 'false');
                try {
                    localStorage.setItem('theme', isDarkMode ? 'dark' : 'light');
                } catch (e) {}

                triggerMorph(isDarkMode);
            });
        }
    }

    // ==========================================================================
    // 3. ABOUT DRAWER MODAL ([MORE] BUTTON)
    // ==========================================================================
    const aboutDrawer = document.getElementById('about-drawer');
    const openAboutBtns = [
        document.getElementById('btn-open-about'),
        document.getElementById('btn-open-about-nav'),
        document.getElementById('btn-open-about-mobile'),
    ].filter(Boolean);
    const closeAboutBtn = document.getElementById('btn-close-about');

    const openDrawer = () => {
        if (!aboutDrawer) return;
        aboutDrawer.setAttribute('open', '');
        document.body.style.overflow = 'hidden';
        if (lenis) lenis.stop();
    };

    const closeDrawer = () => {
        if (!aboutDrawer) return;
        aboutDrawer.removeAttribute('open');
        document.body.style.overflow = '';
        if (lenis) lenis.start();
    };

    openAboutBtns.forEach(btn => btn.addEventListener('click', openDrawer));
    if (closeAboutBtn) closeAboutBtn.addEventListener('click', closeDrawer);

    if (aboutDrawer) {
        aboutDrawer.addEventListener('click', (e) => {
            if (e.target === aboutDrawer) closeDrawer();
        });
    }

    window.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && aboutDrawer && aboutDrawer.hasAttribute('open')) {
            closeDrawer();
        }
    });

    // ==========================================================================
    // 4. FOOTER YEAR & FORM (AJAX VIA FETCH)
    // ==========================================================================
    const yearEl = document.getElementById('year');
    if (yearEl) yearEl.textContent = new Date().getFullYear();

    const contactForm = document.getElementById('form');
    if (contactForm) {
        const submitBtn = contactForm.querySelector('button[type="submit"]');
        const originalText = submitBtn ? submitBtn.textContent : 'Send ↗';

        contactForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            if (submitBtn) {
                submitBtn.disabled = true;
                submitBtn.textContent = 'Sending... ⏳';
            }

            try {
                const formData = new FormData(contactForm);
                const res = await fetch(contactForm.action, {
                    method: 'POST',
                    body: formData,
                    headers: { 'Accept': 'application/json' }
                });

                if (res.ok) {
                    contactForm.reset();
                    if (submitBtn) submitBtn.textContent = 'Sent! ✓';
                    setTimeout(() => {
                        if (submitBtn) {
                            submitBtn.disabled = false;
                            submitBtn.textContent = originalText;
                        }
                    }, 4000);
                } else {
                    throw new Error('Error sending message');
                }
            } catch (err) {
                if (submitBtn) submitBtn.textContent = 'Failed ✕';
                setTimeout(() => {
                    if (submitBtn) {
                        submitBtn.disabled = false;
                        submitBtn.textContent = originalText;
                    }
                }, 4000);
            }
        });
    }

    // ==========================================================================
    // 5. 3D PHYSICS LANYARD BADGE ENGINE (THREE.JS + RAPIER3D)
    // ==========================================================================
    const canvas = document.getElementById('lanyard-canvas');
    const lanyardContainer = document.getElementById('lanyard-container');
    const stillImg = document.getElementById('badge-still-img');
    const hint = document.getElementById('lanyard-hint');

    const triggerLanyardDrop = () => {
        if (!lanyardContainer) return;
        lanyardContainer.classList.remove('initial-drop');
        void lanyardContainer.offsetWidth;
        lanyardContainer.classList.add('drop-animate');
    };

    const resetLanyardDrop = () => {
        if (!lanyardContainer) return;
        lanyardContainer.classList.remove('drop-animate');
        lanyardContainer.classList.add('initial-drop');
    };

    if (canvas && createBadgeScene) {
        const config = {
            physics: {
                gravity: 9.81,
                mass: 0.72,
                damping: 0.45,
                mouseForce: 1,
                grip: 100,
                strapStiffness: 90,
                antiTwist: 2.2,
                twistProgression: 3,
                swivelDamping: 0.15
            },
            material: {
                unlitArtwork: true,
                wear: 0.0,
                edgeDamage: 0.0,
                roughness: 0.002,
                transmission: 1,
                thickness: 0.006,
                metalRoughness: 0.16,
                strapColor: '#1c1e22'
            },
            lighting: {
                exposure: 1,
                keyLight: 2.5,
                reflections: 0.9,
                shadow: 0.13
            },
            background: {
                color: '#fafafa',
                transparent: true,
                filterBackground: false
            },
            filters: { enabled: false },
            plotter: { enabled: false },
            view: { angle: 0, zoom: 1 },
            paused: false
        };

        let hasInteracted = false;
        const onStateChange = (state) => {
            if (state === 'live') {
                requestAnimationFrame(() => {
                    if (stillImg) stillImg.classList.add('hidden');
                });
            }
            if (state === 'dragging' && !hasInteracted) {
                hasInteracted = true;
                if (hint) {
                    hint.style.opacity = '0';
                    setTimeout(() => hint.remove(), 400);
                }
            }
        };

        createBadgeScene(
            canvas,
            () => config,
            onStateChange,
            'assets/badge/badge-artwork.png'
        ).catch(err => {
            console.warn('3D Badge initialized with fallback:', err);
        });
    }

    // ==========================================================================
    // 6. ASTRA COMPUTER VISION / BOOK RECOGNITION CONTROLLER
    // ==========================================================================
    (() => {
        const astraItems = document.querySelectorAll('.astra-item');
        const modal = document.getElementById('astra-modal');
        const modalBackdrop = document.getElementById('astra-modal-backdrop');
        const btnClose = document.getElementById('btn-astra-close');
        const btnPrev = document.getElementById('modal-prev-btn');
        const btnNext = document.getElementById('modal-next-btn');

        const elItemIndex = document.getElementById('modal-item-index');
        const elTitle = document.getElementById('modal-title');
        const elSubtitle = document.getElementById('modal-subtitle');
        const elCreator = document.getElementById('modal-creator');
        const elDate = document.getElementById('spec-date');
        const elPublisher = document.getElementById('spec-publisher');
        const elFormat = document.getElementById('spec-format');
        const elLanguage = document.getElementById('spec-language');
        const elDescription = document.getElementById('modal-description');
        const linkDemo = document.getElementById('modal-link-demo');
        const linkGithub = document.getElementById('modal-link-github');
        const coverImg = document.getElementById('modal-cover-img');
        const coverFallback = document.getElementById('modal-cover-fallback');
        const fallbackIcon = document.getElementById('modal-fallback-icon');
        const fallbackTitle = document.getElementById('modal-fallback-title');

        if (!modal || astraItems.length === 0) return;

        const astraData = [
            {
                id: 'supernata',
                num: '01',
                indexStr: '01 / 06',
                title: 'Supernata 3D',
                subtitle: '3D parametric custom furniture studio & real-time modular configurator',
                creator: 'Albert Rafael Sinaga (Lead Full-Stack & 3D Dev)',
                date: 'Late 2026',
                publisher: 'Railway Cloud Platform',
                format: 'Interactive 3D Web Application',
                language: 'PHP 8.3, Laravel 11, Three.js, Tailwind CSS',
                desc: 'An interactive 3D parametric custom furniture studio built with Laravel 11 and Three.js. Allows clients to customize cabinet dimensions to the exact millimeter, swap Taco HPL finishes, toggle modular bays, animate door/drawer hardware, and calculate live production pricing with instant order submissions.',
                img: 'assets/previews/furniture3d-showcase.jpg',
                isLabArt: false,
                demoUrl: 'https://web-production-eff5187f.up.railway.app',
                githubUrl: 'https://github.com/albrt789/3d'
            },
            {
                id: 'filmfinder',
                num: '02',
                indexStr: '02 / 06',
                title: 'Film Finder',
                subtitle: 'A movie recommendation engine, open to shared plot themes',
                creator: 'Albert Rafael Sinaga (Lead Engineer)',
                date: 'Summer 2026',
                publisher: 'Vercel Cloud Platform',
                format: 'Full-Stack Web Application',
                language: 'Python 3.12, Flask, Pandas',
                desc: 'A movie recommendation engine built with Python, Flask, and Pandas. Utilizes TF-IDF vectorization and cosine similarity to discover shared plot themes and suggest films, integrated with TMDB API and hosted on Vercel.',
                img: 'assets/previews/filmfinder-showcase.jpg',
                isLabArt: false,
                demoUrl: 'https://film-finder-navy.vercel.app/',
                githubUrl: 'https://github.com/albrt789/film-finder'
            },
            {
                id: 'fountain',
                num: '03',
                indexStr: '03 / 06',
                title: 'Fountain Hide',
                subtitle: 'Artisan coffee profile, interactive reserve & guestbook experience',
                creator: 'Albert Rafael Sinaga (Frontend Architect)',
                date: 'Aug 2026',
                publisher: 'Vercel Platform / Depok, ID',
                format: 'Artisan Web Platform & Reserve',
                language: 'HTML5, CSS3, Vanilla JS',
                desc: 'A modern, responsive company profile and landing page for Fountain Hide coffee shop in Depok. Features interactive categorized food & brew menus, customer guestbook note submissions, table reservation flows, and photo lightboxes.',
                img: 'assets/previews/fountain-showcase.jpg',
                isLabArt: false,
                demoUrl: 'https://fountain-olive.vercel.app/',
                githubUrl: 'https://github.com/albrt789/company-profile-fountain'
            },
            {
                id: 'suap',
                num: '04',
                indexStr: '04 / 06',
                title: 'SUAP. Ordering',
                subtitle: 'Smart QR dine-in ecosystem, real-time KDS & Groq AI assistant',
                creator: 'Albert Rafael Sinaga (Full-Stack Developer)',
                date: 'Oct 2026',
                publisher: 'Localhost / Laragon Ecosystem',
                format: 'Enterprise QR Dine-in & KDS',
                language: 'PHP 8.3, Laravel 11, Blade, MySQL',
                desc: 'An end-to-end dine-in QR ordering system built with Laravel 11, Blade, and MySQL on Laragon. Features table-specific QR ordering, real-time Kitchen Display System (KDS), tent card generator, and integrated Groq AI for allergen inquiries.',
                img: 'assets/previews/suap-showcase.jpg',
                isLabArt: false,
                demoUrl: null,
                githubUrl: 'https://github.com/albrt789/smart-ordering'
            },
            {
                id: 'zentix',
                num: '05',
                indexStr: '05 / 06',
                title: 'Zentix OS',
                subtitle: 'Virtual autonomous desktop OS & multimodal AI workstation assistant',
                creator: 'Albert Rafael Sinaga (Lead AI & Systems Engineer)',
                date: 'Late 2026',
                publisher: 'Local Desktop Daemon / Python OS Core',
                format: 'Desktop AI Operating System & HUD',
                language: 'Python 3.12, Flask, Gemini Pro API, WebSockets',
                desc: 'An autonomous desktop AI assistant and virtual OS powered by Google Gemini and custom multi-agent architecture. Features real-time system hardware telemetry, neural speech recognition with hands-free wake word, automated file indexing, meeting transcription, and a futuristic Quantum Core web HUD.',
                img: 'assets/previews/zentix-showcase.jpg',
                isLabArt: false,
                demoUrl: null,
                githubUrl: 'https://github.com/albrt789/zentix'
            },
            {
                id: 'pio',
                num: '06',
                indexStr: '06 / 06',
                title: 'PIO DISPORA Bogor',
                subtitle: 'Official Sports Information Center & analytics portal for Kabupaten Bogor',
                creator: 'Albert Rafael Sinaga (Full-Stack Web Developer)',
                date: 'Late 2026',
                publisher: 'Dispora Pemerintah Kabupaten Bogor',
                format: 'Government Data Portal & Dashboard',
                language: 'PHP, Laravel, Vite, Tailwind CSS',
                desc: 'Official Pusat Informasi Olahraga (PIO) portal for the Department of Youth and Sports (Dispora) of Bogor Regency. Features an integrated catalog of Festival Olahraga, Olahraga Wisata, and Olahraga Tantangan, participant vs quota analytics charts, and an administrative management dashboard.',
                img: 'assets/previews/pio-showcase.jpg',
                isLabArt: false,
                demoUrl: 'https://dispora.bogorkab.go.id/pio/',
                githubUrl: 'https://github.com/albrt789/PIO'
            }
        ];

        let currentIndex = 0;
        let isModalOpen = false;

        // Subtle procedural scanner chirp audio
        const playScanTone = (freq = 880) => {
            try {
                const AudioCtx = window.AudioContext || window.webkitAudioContext;
                if (!AudioCtx) return;
                const ctx = new AudioCtx();
                const osc = ctx.createOscillator();
                const gain = ctx.createGain();
                osc.type = 'sine';
                osc.frequency.setValueAtTime(freq, ctx.currentTime);
                osc.frequency.exponentialRampToValueAtTime(freq * 1.5, ctx.currentTime + 0.06);
                gain.gain.setValueAtTime(0.04, ctx.currentTime);
                gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.08);
                osc.connect(gain);
                gain.connect(ctx.destination);
                osc.start();
                osc.stop(ctx.currentTime + 0.08);
            } catch (e) {
                // AudioContext blocked or not supported
            }
        };

        const renderItem = (index) => {
            const data = astraData[index] || astraData[0];
            currentIndex = index;

            if (elItemIndex) elItemIndex.textContent = data.indexStr;
            if (elTitle) elTitle.textContent = data.title;
            if (elSubtitle) elSubtitle.textContent = data.subtitle;
            if (elCreator) elCreator.textContent = data.creator;
            if (elDate) elDate.textContent = data.date;
            if (elPublisher) elPublisher.textContent = data.publisher;
            if (elFormat) elFormat.textContent = data.format;
            if (elLanguage) elLanguage.textContent = data.language;
            if (elDescription) elDescription.textContent = data.desc;

            // Artwork / Cover Handling
            if (data.img) {
                if (coverImg) {
                    coverImg.src = data.img;
                    coverImg.alt = `${data.title} cover artwork`;
                    coverImg.style.display = 'block';
                }
                if (coverFallback) coverFallback.style.display = 'none';
            } else {
                if (coverImg) coverImg.style.display = 'none';
                if (coverFallback) {
                    coverFallback.style.display = 'flex';
                    coverFallback.className = `modal-cover-fallback ${data.labClass || ''}`;
                    if (fallbackIcon) fallbackIcon.textContent = data.labIcon || '✦';
                    if (fallbackTitle) fallbackTitle.textContent = data.title;
                }
            }

            // Links handling
            if (linkDemo) {
                if (data.demoUrl) {
                    linkDemo.style.display = 'inline-flex';
                    linkDemo.href = data.demoUrl;
                } else {
                    linkDemo.style.display = 'none';
                }
            }

            if (linkGithub) {
                if (data.githubUrl) {
                    linkGithub.style.display = 'inline-flex';
                    linkGithub.href = data.githubUrl;
                } else {
                    linkGithub.style.display = 'none';
                }
            }

            // Highlight tabletop element
            astraItems.forEach((item, idx) => {
                if (idx === index) {
                    item.classList.add('is-active');
                } else {
                    item.classList.remove('is-active');
                }
            });
        };

        const openModal = (index) => {
            isModalOpen = true;
            renderItem(index);
            modal.classList.add('is-open');
            modal.setAttribute('aria-hidden', 'false');
            document.body.style.overflow = 'hidden';
            playScanTone(740);
        };

        const closeModal = () => {
            isModalOpen = false;
            modal.classList.remove('is-open');
            modal.setAttribute('aria-hidden', 'true');
            document.body.style.overflow = '';
            astraItems.forEach(item => item.classList.remove('is-active'));
        };

        const prevItem = () => {
            const nextIdx = (currentIndex - 1 + astraData.length) % astraData.length;
            renderItem(nextIdx);
            playScanTone(660);
        };

        const nextItem = () => {
            const nextIdx = (currentIndex + 1) % astraData.length;
            renderItem(nextIdx);
            playScanTone(920);
        };

        // Attach item click handlers
        astraItems.forEach((item) => {
            const idx = parseInt(item.getAttribute('data-index'), 10) || 0;
            item.addEventListener('click', () => {
                openModal(idx);
            });

            item.addEventListener('keydown', (e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    openModal(idx);
                }
            });
        });

        // Close triggers
        if (btnClose) {
            btnClose.addEventListener('click', (e) => {
                e.preventDefault();
                closeModal();
            });
        }

        if (modalBackdrop) {
            modalBackdrop.addEventListener('click', closeModal);
        }

        // Pagination buttons
        if (btnPrev) {
            btnPrev.addEventListener('click', (e) => {
                e.preventDefault();
                prevItem();
            });
        }

        if (btnNext) {
            btnNext.addEventListener('click', (e) => {
                e.preventDefault();
                nextItem();
            });
        }

        // Keyboard controls
        window.addEventListener('keydown', (e) => {
            if (!isModalOpen) return;

            if (e.key === 'Escape') {
                e.preventDefault();
                closeModal();
            } else if (e.key === 'ArrowLeft') {
                e.preventDefault();
                prevItem();
            } else if (e.key === 'ArrowRight') {
                e.preventDefault();
                nextItem();
            }
        });
    })();

    // ==========================================================================
    // 7. CERTIFICATES ARCHIVE & IN-PAGE LIGHTBOX (STUDIO SEVEN STYLE)
    // ==========================================================================
    const archiveRows = document.querySelectorAll('.archive-row');
    const archiveList = document.getElementById('archive-list');
    const previewImg = document.getElementById('archive-preview-img');
    const previewDeck = document.querySelector('.preview-deck-stack');

    const certLightbox = document.getElementById('cert-lightbox');
    const lightboxImg = document.getElementById('lightbox-img');
    const lightboxTitle = document.getElementById('lightbox-title');
    const lightboxMeta = document.getElementById('lightbox-meta');
    const btnCloseLightbox = document.getElementById('btn-close-lightbox');
    const lightboxBackdrop = document.getElementById('lightbox-backdrop');

    if (archiveRows.length > 0) {
        let currentImgSrc = archiveRows[0].dataset.img;

        const setPreview = (row) => {
            archiveRows.forEach(r => r.classList.remove('active'));
            row.classList.add('active');

            const newSrc = row.dataset.img;
            if (newSrc && previewImg && newSrc !== currentImgSrc) {
                currentImgSrc = newSrc;
                previewImg.style.opacity = '0';
                previewImg.style.transform = 'scale(0.96)';
                setTimeout(() => {
                    previewImg.src = newSrc;
                    previewImg.style.opacity = '1';
                    previewImg.style.transform = 'scale(1)';
                }, 120);
            }
        };

        const openLightbox = (row) => {
            if (!certLightbox) return;
            const imgSrc = row.dataset.img;
            const title = row.dataset.title;
            const meta = `${row.dataset.meta} · ${row.dataset.date}`;

            if (lightboxImg) lightboxImg.src = imgSrc;
            if (lightboxTitle) lightboxTitle.textContent = title;
            if (lightboxMeta) lightboxMeta.textContent = meta;

            certLightbox.setAttribute('open', '');
            document.body.style.overflow = 'hidden';
            if (lenis) lenis.stop();
        };

        const closeLightbox = () => {
            if (!certLightbox) return;
            certLightbox.removeAttribute('open');
            document.body.style.overflow = '';
            if (lenis) lenis.start();
        };

        archiveRows.forEach(row => {
            row.addEventListener('mouseenter', () => {
                if (archiveList) archiveList.classList.add('is-hovering');
                setPreview(row);
            });

            row.addEventListener('click', () => {
                openLightbox(row);
            });

            row.addEventListener('keydown', (e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    openLightbox(row);
                }
            });
        });

        if (archiveList) {
            archiveList.addEventListener('mouseleave', () => {
                archiveList.classList.remove('is-hovering');
            });
        }

        if (previewDeck) {
            previewDeck.addEventListener('click', () => {
                const activeRow = document.querySelector('.archive-row.active') || archiveRows[0];
                openLightbox(activeRow);
            });
        }

        if (btnCloseLightbox) btnCloseLightbox.addEventListener('click', closeLightbox);
        if (lightboxBackdrop) lightboxBackdrop.addEventListener('click', closeLightbox);

        window.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && certLightbox && certLightbox.hasAttribute('open')) {
                closeLightbox();
            }
        });
    }

    // ==========================================================================
    // 8. MINIMALIST ALPHABET TO 'HI' MORPH LOADING SCREEN
    // ==========================================================================
    const soundLoader = document.getElementById('sound-loader');
    const morphStage = document.getElementById('morph-loader-stage');
    const abjadChars = document.querySelectorAll('.abjad-char');
    const btnReplayLoader = document.getElementById('btn-replay-loader');

    if (soundLoader && morphStage && abjadChars.length > 0) {
        let isLoaderFinished = false;
        let shuffleInterval = null;
        let timer1 = null;
        let timer2 = null;
        let timer3 = null;
        const alphabet = 'abcdefghijklmnopqrstuvwxyz';

        const clearTimers = () => {
            clearInterval(shuffleInterval);
            clearTimeout(timer1);
            clearTimeout(timer2);
            clearTimeout(timer3);
        };

        const finishLoader = () => {
            if (isLoaderFinished) return;
            isLoaderFinished = true;
            clearTimers();

            soundLoader.classList.add('is-exiting');
            setTimeout(triggerLanyardDrop, 100);
            setTimeout(() => {
                soundLoader.style.display = 'none';
            }, 550);
        };

        const startSequence = () => {
            window.scrollTo(0, 0);
            if (lenis) {
                lenis.scrollTo(0, { immediate: true });
            }
            isLoaderFinished = false;
            clearTimers();
            resetLanyardDrop();
            soundLoader.style.display = 'flex';
            soundLoader.classList.remove('is-exiting');

            morphStage.className = 'morph-loader-box initial';

            // Reset abjad letters content
            abjadChars.forEach((c) => {
                c.textContent = alphabet[Math.floor(Math.random() * alphabet.length)];
            });

            // Fast kinetic scramble during initial float
            shuffleInterval = setInterval(() => {
                abjadChars.forEach((c) => {
                    c.textContent = alphabet[Math.floor(Math.random() * alphabet.length)];
                });
            }, 110);

            // Stage 2: 0.9s -> Letters converge and merge into 'h' and 'i'
            timer1 = setTimeout(() => {
                if (isLoaderFinished) return;
                clearInterval(shuffleInterval);
                morphStage.classList.remove('initial');
                morphStage.classList.add('merging');
            }, 900);

            // Stage 3: 1.55s -> Letters fuse into solid 'hi' with bouncy blue dot
            timer2 = setTimeout(() => {
                if (isLoaderFinished) return;
                morphStage.classList.remove('merging');
                morphStage.classList.add('formed');
            }, 1550);

            // Stage 4: 2.65s -> Smooth exit
            timer3 = setTimeout(() => {
                finishLoader();
            }, 2650);
        };

        window.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && !isLoaderFinished) {
                finishLoader();
            }
        });

        if (btnReplayLoader) {
            btnReplayLoader.addEventListener('click', () => {
                startSequence();
            });
        }

        // Start sequence on page load
        if (document.readyState !== 'loading') {
            startSequence();
        } else {
            document.addEventListener('DOMContentLoaded', startSequence);
        }
    } else {
        triggerLanyardDrop();
    }
})();

// ==========================================================================
// EDDY-INSPIRED INTERACTIVE STICKER PACK (TOOLBOX)
// ==========================================================================
(() => {
    const stageContainer = document.getElementById('sticker-stage-container');
    const playground = document.getElementById('sticker-playground');
    const pouch = document.getElementById('sticker-pouch');
    const filterBtns = document.querySelectorAll('.sticker-filter-btn');
    const stickers = document.querySelectorAll('.sticker-item');

    if (!stageContainer || !playground || !pouch) return;

    let isPouchRipped = false;
    let highestZ = 30;
    let autoTriggered = false;
    let orbitRafId = null;

    // Helper: Compute target coordinates responsive to viewport width
    const getTargetPos = (stk, idx) => {
        const isMobile = window.innerWidth <= 700;
        if (isMobile) {
            const col = idx % 2;
            const row = Math.floor(idx / 2);
            const totalRows = Math.ceil(stickers.length / 2);
            const x = col === 0 ? '25%' : '75%';
            const y = `${Math.round(5 + (row / Math.max(1, totalRows - 1)) * 89)}%`;
            return { x, y };
        }
        return {
            x: stk.dataset.targetX || stk.style.getPropertyValue('--x') || '50%',
            y: stk.dataset.targetY || stk.style.getPropertyValue('--y') || '50%',
        };
    };

    // Helper: Spawn micro-confetti particles on rip
    const spawnPouchConfetti = (originX, originY) => {
        const colors = ['#00e5ff', '#ff2a85', '#ffeb3b', '#00e676', '#b388ff', '#ff9100', '#ffffff'];
        const count = 30;

        for (let i = 0; i < count; i++) {
            const dot = document.createElement('span');
            dot.className = 'pouch-confetti-dot';
            dot.style.backgroundColor = colors[i % colors.length];
            dot.style.left = `${originX}%`;
            dot.style.top = `${originY}%`;
            dot.style.opacity = '1';
            dot.style.transform = 'translate(-50%, -50%) scale(0.3)';
            stageContainer.appendChild(dot);

            const angle = (2 * Math.PI * i) / count + (Math.random() - 0.5) * 0.45;
            const dist = 50 + Math.random() * 150;
            const dx = Math.cos(angle) * dist;
            const dy = Math.sin(angle) * dist - (35 + Math.random() * 45); // biased upwards
            const scale = 0.5 + Math.random() * 0.8;

            requestAnimationFrame(() => {
                dot.style.transform = `translate(calc(-50% + ${dx.toFixed(1)}px), calc(-50% + ${dy.toFixed(1)}px)) scale(${scale.toFixed(2)})`;
            });

            setTimeout(() => {
                dot.style.opacity = '0';
                dot.style.transform += ' translateY(15px)';
            }, 550 + Math.random() * 250);

            setTimeout(() => {
                dot.remove();
            }, 1100);
        }
    };

    // Helper: Rip & Burst stickers with Eddy 4-phase choreography
    const ripAndBurst = () => {
        if (isPouchRipped) return;
        isPouchRipped = true;

        // Phase 0: Anticipation wobble
        pouch.classList.add('is-shaking');

        setTimeout(() => {
            pouch.classList.remove('is-shaking');
            pouch.classList.add('is-ripped');
            playground.classList.remove('is-sealed');

            // Spawn micro-confetti at pouch mouth
            spawnPouchConfetti(50, 40);

            const isMobile = window.innerWidth <= 700;
            const pRect = playground.getBoundingClientRect();
            const w = pRect.width || 1000;
            const h = pRect.height || 600;

            // Saturn ring ellipse axes & diagonal tilt (-18.5 deg)
            const rx = isMobile ? Math.min(140, w * 0.40) : Math.min(390, w * 0.36);
            const ry = isMobile ? Math.min(110, h * 0.22) : Math.min(135, h * 0.23);
            const tiltAngle = -0.32; // ~-18.3 degrees in radians
            const cosT = Math.cos(tiltAngle);
            const sinT = Math.sin(tiltAngle);

            const calcTiltedOrbit = (theta) => {
                const ex = rx * Math.cos(theta);
                const ey = ry * Math.sin(theta);
                const tx = ex * cosT - ey * sinT;
                const ty = ex * sinT + ey * cosT;
                const sinTheta = Math.sin(theta);
                const depth = (sinTheta + 1) / 2; // 0 (back) -> 1 (front)
                return {
                    x: 50 + (tx / w) * 100,
                    y: 50 + (ty / h) * 100,
                    zIndex: sinTheta >= -0.05 ? 40 : 15,
                    scale: (0.74 + depth * 0.40).toFixed(3),
                    opacity: (0.82 + depth * 0.18).toFixed(3),
                    rot: (Math.cos(theta) * 16).toFixed(1) + 'deg'
                };
            };

            const applyOrbitFrame = (stk, pos) => {
                stk.style.zIndex = pos.zIndex;
                stk.style.left = `${pos.x.toFixed(2)}%`;
                stk.style.top = `${pos.y.toFixed(2)}%`;
                stk.style.transform = `translate(-50%, -50%) scale(${pos.scale}) rotate(${pos.rot})`;
                stk.style.opacity = pos.opacity;
            };

            // Phase 3 & 4: Pouch dissolves & stickers shockwave disperse outward across the board
            const disperseStickers = () => {
                pouch.classList.add('is-dissolving');

                // Ensure browser commits final orbit frame before activating scatter transitions
                void playground.offsetWidth;

                stickers.forEach((stk, idx) => {
                    const pos = getTargetPos(stk, idx);
                    const rot = stk.style.getPropertyValue('--rot') || '0deg';

                    stk.classList.remove('is-orbiting');
                    stk.style.zIndex = 10;
                    stk.style.opacity = '1';
                    stk.style.transition = 'left 0.85s cubic-bezier(0.18, 1.25, 0.35, 1), top 0.85s cubic-bezier(0.18, 1.25, 0.35, 1), transform 0.75s cubic-bezier(0.18, 1.25, 0.35, 1)';
                    stk.style.left = pos.x;
                    stk.style.top = pos.y;
                    stk.style.transform = `translate(-50%, -50%) scale(1) rotate(${rot})`;
                });

                // Phase 4: Finalize & enable snappy interaction
                setTimeout(() => {
                    pouch.classList.add('is-hidden');
                    stickers.forEach((stk) => {
                        stk.style.transition = 'transform 0.25s cubic-bezier(0.2, 0.9, 0.3, 1.2), box-shadow 0.25s ease, opacity 0.3s ease, filter 0.3s ease';
                    });
                }, 900);
            };

            // Set initial hidden position inside torn mouth
            stickers.forEach((stk) => {
                stk.style.left = '50%';
                stk.style.top = '40%';
                stk.style.transform = 'translate(-50%, -50%) scale(0.18) rotate(0deg)';
                stk.style.opacity = '0';
                stk.style.zIndex = 35;
                stk.style.transition = 'none';
            });

            // Force layout reflow
            void playground.offsetWidth;

            // Phase 1: Upward Fountain Eruption (Popcorn/Fireworks burst out of top mouth)
            stickers.forEach((stk, idx) => {
                const fountainDelay = 15 + idx * 18;
                const apexJitterX = (Math.random() - 0.5) * 14;
                const apexY = 18 + (idx / stickers.length) * 8 + (Math.random() - 0.5) * 4;
                const apexRot = Math.round((Math.random() - 0.5) * 28) + 'deg';
                const apexScale = (0.88 + Math.random() * 0.2).toFixed(2);

                setTimeout(() => {
                    stk.style.transition = 'left 0.42s cubic-bezier(0.18, 0.95, 0.32, 1), top 0.42s cubic-bezier(0.18, 0.95, 0.32, 1), transform 0.42s cubic-bezier(0.18, 0.95, 0.32, 1), opacity 0.22s ease';
                    stk.style.left = `${(50 + apexJitterX).toFixed(2)}%`;
                    stk.style.top = `${apexY.toFixed(2)}%`;
                    stk.style.transform = `translate(-50%, -50%) scale(${apexScale}) rotate(${apexRot})`;
                    stk.style.opacity = '1';
                }, fountainDelay);
            });

            // Phase 2: Settle onto Tilted 3D Saturn Ring around leaning pouch
            setTimeout(() => {
                pouch.classList.add('is-leaning');

                stickers.forEach((stk, idx) => {
                    const theta0 = (2 * Math.PI * idx) / stickers.length - Math.PI / 2;
                    const pos0 = calcTiltedOrbit(theta0);

                    stk.classList.add('is-orbiting');
                    stk.style.transition = 'left 0.6s cubic-bezier(0.2, 0.9, 0.3, 1), top 0.6s cubic-bezier(0.2, 0.9, 0.3, 1), transform 0.6s ease, opacity 0.4s ease';
                    applyOrbitFrame(stk, pos0);
                });
            }, 680);

            // Phase 2B: Smooth 3-revolution 3D orbit around pouch via requestAnimationFrame
            setTimeout(() => {
                const orbitDuration = 4200; // ~4.2s for 3 full rotations
                const totalRadians = Math.PI * 2 * 3; // 3 full revolutions
                const orbitStart = performance.now();

                stickers.forEach((stk) => {
                    stk.style.transition = 'none';
                });

                const orbitTick = (now) => {
                    if (!isPouchRipped) {
                        orbitRafId = null;
                        return;
                    }

                    const elapsed = now - orbitStart;
                    const t = Math.min(1, elapsed / orbitDuration);
                    // Smooth sine ease-in-out across the 3 full loops
                    const eased = -(Math.cos(Math.PI * t) - 1) / 2;
                    const angleOffset = eased * totalRadians;

                    stickers.forEach((stk, idx) => {
                        const theta = (2 * Math.PI * idx) / stickers.length - Math.PI / 2 + angleOffset;
                        applyOrbitFrame(stk, calcTiltedOrbit(theta));
                    });

                    if (t < 1) {
                        orbitRafId = requestAnimationFrame(orbitTick);
                    } else {
                        orbitRafId = null;
                        disperseStickers();
                    }
                };

                orbitRafId = requestAnimationFrame(orbitTick);
            }, 1280);
        }, 300);
    };

    // Helper: Pack stickers back into the pouch
    const packUp = () => {
        isPouchRipped = false;
        if (orbitRafId) {
            cancelAnimationFrame(orbitRafId);
            orbitRafId = null;
        }
        pouch.classList.remove('is-hidden', 'is-ripped', 'is-shaking', 'is-dissolving', 'is-leaning');
        pouch.style.display = 'flex';

        stickers.forEach((stk) => {
            stk.classList.remove('is-orbiting');
            stk.style.transition = 'left 0.5s cubic-bezier(0.4, 0, 0.2, 1), top 0.5s cubic-bezier(0.4, 0, 0.2, 1), transform 0.4s ease, opacity 0.3s ease';
            stk.style.left = '50%';
            stk.style.top = '50%';
            stk.style.transform = 'translate(-50%, -50%) scale(0.05) rotate(0deg)';
            stk.style.opacity = '0';
        });

        setTimeout(() => {
            playground.classList.add('is-sealed');
        }, 550);
    };

    // Helper: Re-scatter stickers randomly across the board
    const reScatter = () => {
        if (!isPouchRipped) {
            ripAndBurst();
            return;
        }

        const isMobile = window.innerWidth <= 700;
        const rect = playground.getBoundingClientRect();
        const padding = isMobile ? 24 : 45;
        const availableW = Math.max(200, rect.width - padding * 2);
        const availableH = Math.max(200, rect.height - padding * 2);

        stickers.forEach((stk, idx) => {
            let targetX, targetY;
            if (isMobile) {
                const col = idx % 2;
                const row = Math.floor(idx / 2);
                const totalRows = Math.ceil(stickers.length / 2);
                const jitterX = Math.round((Math.random() - 0.5) * 20);
                const jitterY = Math.round((Math.random() - 0.5) * 14);
                targetX = `calc(${col === 0 ? '28%' : '72%'} + ${jitterX}px)`;
                targetY = `calc(${Math.round(7 + (row / Math.max(1, totalRows - 1)) * 84)}% + ${jitterY}px)`;
            } else {
                targetX = `${Math.round(padding + Math.random() * availableW)}px`;
                targetY = `${Math.round(padding + Math.random() * availableH)}px`;
            }
            const randomRot = Math.round((Math.random() * 22 - 11)) + 'deg';

            stk.style.transition = 'left 0.6s cubic-bezier(0.18, 1.2, 0.35, 1), top 0.6s cubic-bezier(0.18, 1.2, 0.35, 1), transform 0.5s ease';
            stk.style.left = targetX;
            stk.style.top = targetY;
            stk.style.setProperty('--rot', randomRot);
            stk.style.transform = `translate(-50%, -50%) rotate(${randomRot})`;

            setTimeout(() => {
                stk.style.transition = 'transform 0.25s cubic-bezier(0.2, 0.9, 0.3, 1.2), box-shadow 0.25s ease, opacity 0.3s ease, filter 0.3s ease';
            }, 650);
        });
    };

    // Pouch click
    pouch.addEventListener('click', ripAndBurst);
    pouch.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            ripAndBurst();
        }
    });

    // Category filters
    filterBtns.forEach((btn) => {
        btn.addEventListener('click', () => {
            filterBtns.forEach((b) => b.classList.remove('is-active'));
            btn.classList.add('is-active');

            const filter = btn.dataset.filter;

            stickers.forEach((stk) => {
                const cat = stk.dataset.cat;
                if (filter === 'all' || cat === filter || cat === 'all') {
                    stk.classList.remove('is-dimmed');
                    stk.classList.add('is-highlighted');
                    setTimeout(() => stk.classList.remove('is-highlighted'), 1200);
                } else {
                    stk.classList.add('is-dimmed');
                    stk.classList.remove('is-highlighted');
                }
            });
        });
    });

    // Drag & Drop Physics for all stickers (Pointer events for mouse + touch)
    stickers.forEach((sticker) => {
        let isDragging = false;
        let startX = 0;
        let startY = 0;
        let stickerLeft = 0;
        let stickerTop = 0;

        const onPointerDown = (e) => {
            if (e.button !== 0 && e.pointerType === 'mouse') return;
            isDragging = true;
            sticker.classList.add('is-dragging');
            sticker.style.zIndex = ++highestZ;

            const rect = playground.getBoundingClientRect();
            startX = e.clientX;
            startY = e.clientY;

            // Compute current pixel coords
            const sRect = sticker.getBoundingClientRect();
            stickerLeft = sRect.left - rect.left + sRect.width / 2;
            stickerTop = sRect.top - rect.top + sRect.height / 2;

            sticker.setPointerCapture(e.pointerId);
            e.stopPropagation();
        };

        const onPointerMove = (e) => {
            if (!isDragging) return;
            const deltaX = e.clientX - startX;
            const deltaY = e.clientY - startY;

            const newX = stickerLeft + deltaX;
            const newY = stickerTop + deltaY;

            const pRect = playground.getBoundingClientRect();
            const minX = 24;
            const maxX = pRect.width - 24;
            const minY = 24;
            const maxY = pRect.height - 24;

            const clampedX = Math.max(minX, Math.min(maxX, newX));
            const clampedY = Math.max(minY, Math.min(maxY, newY));

            sticker.style.left = `${clampedX}px`;
            sticker.style.top = `${clampedY}px`;
        };

        const onPointerUp = (e) => {
            if (!isDragging) return;
            isDragging = false;
            sticker.classList.remove('is-dragging');
            try {
                sticker.releasePointerCapture(e.pointerId);
            } catch (_) {}
        };

        sticker.addEventListener('pointerdown', onPointerDown);
        sticker.addEventListener('pointermove', onPointerMove);
        sticker.addEventListener('pointerup', onPointerUp);
        sticker.addEventListener('pointercancel', onPointerUp);
    });
})();

// ==========================================================================
// 8. CUSTOM EDITORIAL CURSOR (DOT + TRAILING RING)
// ==========================================================================
(() => {
    const finePointerMq = window.matchMedia('(hover: hover) and (pointer: fine)');
    if (!finePointerMq.matches) return;

    const cursorEl = document.getElementById('custom-cursor');
    const dotAnchor = document.getElementById('cursor-dot-anchor');
    const ringAnchor = document.getElementById('cursor-ring-anchor');
    const labelEl = document.getElementById('cursor-label');

    if (!cursorEl || !dotAnchor || !ringAnchor || !labelEl) return;

    let isInitialized = false;
    let isVisible = false;
    let targetX = -100;
    let targetY = -100;
    let ringX = -100;
    let ringY = -100;
    let rafId = null;
    let lastTime = performance.now();
    let currentLabel = '';

    const setCursorState = (el) => {
        if (!el || !(el instanceof Element)) {
            cursorEl.classList.remove('is-hover', 'has-label', 'is-text');
            if (currentLabel !== '') {
                currentLabel = '';
                labelEl.textContent = '';
            }
            return;
        }

        // 1. Text inputs
        if (el.closest('input:not([type="button"]):not([type="submit"]), textarea, [contenteditable="true"]')) {
            cursorEl.classList.remove('is-hover', 'has-label');
            cursorEl.classList.add('is-text');
            if (currentLabel !== '') {
                currentLabel = '';
                labelEl.textContent = '';
            }
            return;
        }

        cursorEl.classList.remove('is-text');

        // 2. Context-labeled targets
        let label = '';
        if (el.closest('.astra-item, .archive-row, .preview-deck-stack')) {
            label = 'VIEW';
        } else if (el.closest('.lightbox-image')) {
            label = 'CLOSE';
        } else if (el.closest('#lanyard-container, canvas.badge-canvas, .sticker-item')) {
            label = 'GRAB';
        } else if (el.closest('.sticker-pouch')) {
            const pouch = el.closest('.sticker-pouch');
            label = pouch && pouch.classList.contains('is-ripped') ? 'GRAB' : 'OPEN';
        }

        if (label) {
            cursorEl.classList.remove('is-hover');
            cursorEl.classList.add('has-label');
            if (currentLabel !== label) {
                currentLabel = label;
                labelEl.textContent = label;
            }
            return;
        }

        cursorEl.classList.remove('has-label');
        if (currentLabel !== '') {
            currentLabel = '';
            labelEl.textContent = '';
        }

        // 3. Standard interactive targets
        if (el.closest('a, button, [role="button"], .theme-toggle, .link-pill, .social-pill, .sticker-filter-btn, .modal-arrow-btn, .astra-modal-close-btn, .drawer-close-btn, .lightbox-close-btn')) {
            cursorEl.classList.add('is-hover');
        } else {
            cursorEl.classList.remove('is-hover');
        }
    };

    const tick = (now) => {
        const dt = Math.min((now - lastTime) / 1000, 0.05);
        lastTime = now;

        const alpha = 1 - Math.exp(-16 * dt);
        ringX += (targetX - ringX) * alpha;
        ringY += (targetY - ringY) * alpha;

        const dx = Math.abs(targetX - ringX);
        const dy = Math.abs(targetY - ringY);

        if (dx < 0.05 && dy < 0.05) {
            ringX = targetX;
            ringY = targetY;
            ringAnchor.style.transform = `translate3d(${ringX}px, ${ringY}px, 0)`;
            rafId = null;
            return;
        }

        ringAnchor.style.transform = `translate3d(${ringX}px, ${ringY}px, 0)`;
        rafId = requestAnimationFrame(tick);
    };

    const ensureLoop = () => {
        if (!rafId && isVisible) {
            lastTime = performance.now();
            rafId = requestAnimationFrame(tick);
        }
    };

    const onPointerMove = (e) => {
        if (e.pointerType && e.pointerType !== 'mouse' && e.pointerType !== 'pen') return;

        targetX = e.clientX;
        targetY = e.clientY;

        if (!isInitialized) {
            isInitialized = true;
            ringX = targetX;
            ringY = targetY;
            document.documentElement.classList.add('has-custom-cursor');
            ringAnchor.style.transform = `translate3d(${ringX}px, ${ringY}px, 0)`;
        }

        if (!isVisible) {
            isVisible = true;
            cursorEl.classList.add('is-visible');
        }

        dotAnchor.style.transform = `translate3d(${targetX}px, ${targetY}px, 0)`;
        setCursorState(e.target);
        ensureLoop();
    };

    const hideCursor = () => {
        isVisible = false;
        cursorEl.classList.remove('is-visible', 'is-pressed');
        if (rafId) {
            cancelAnimationFrame(rafId);
            rafId = null;
        }
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerdown', (e) => {
        if (e.pointerType && e.pointerType !== 'mouse' && e.pointerType !== 'pen') return;
        cursorEl.classList.add('is-pressed');
    }, { passive: true });
    window.addEventListener('pointerup', () => {
        cursorEl.classList.remove('is-pressed');
    }, { passive: true });

    document.addEventListener('mouseleave', hideCursor);
    window.addEventListener('blur', hideCursor);

    finePointerMq.addEventListener('change', (mq) => {
        if (!mq.matches) {
            hideCursor();
            document.documentElement.classList.remove('has-custom-cursor');
        }
    });
})();

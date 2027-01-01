const mobileHeroMedia = window.matchMedia("(max-width: 868px)");
const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const heroContent = document.querySelector(".hero-content");
const scrollContainer = heroContent?.closest(".scroll-container");
let heroContentObserver = null;

function setupMobileHeroObserver() {
  if (heroContentObserver) {
    heroContentObserver.disconnect();
    heroContentObserver = null;
  }
  if (!heroContent || !scrollContainer || !("IntersectionObserver" in window)) return;

  if (!mobileHeroMedia.matches) {
    heroContent.classList.remove("hero-content-pending", "hero-content-visible");
    scrollContainer.classList.remove("hero-content-active");
    return;
  }

  if (!prefersReducedMotion && !heroContent.classList.contains("hero-content-visible")) {
    heroContent.classList.add("hero-content-pending");
  }

  heroContentObserver = new IntersectionObserver(
    ([entry]) => {
      if (entry.isIntersecting) {
        heroContent.classList.replace("hero-content-pending", "hero-content-visible");
        scrollContainer.classList.add("hero-content-active");
      } else {
        scrollContainer.classList.remove("hero-content-active");
      }
    },
    { threshold: 0.15 }
  );
  heroContentObserver.observe(heroContent);
}

setupMobileHeroObserver();
const onMobileHeroChange = () => {
  setupMobileHeroObserver();
  if (!mobileHeroMedia.matches) {
    closeMobileNavigation();
  }
};
if (typeof mobileHeroMedia.addEventListener === "function") {
  mobileHeroMedia.addEventListener("change", onMobileHeroChange);
} else {
  mobileHeroMedia.addListener(onMobileHeroChange);
}

function loadOptionalScript(source) {
  return new Promise(resolve => {
    const script = document.createElement("script");
    script.src = source;
    script.async = true;
    script.addEventListener("load", () => resolve(true), { once: true });
    script.addEventListener("error", () => {
      console.warn(`Optional library failed to load: ${source}`);
      resolve(false);
    }, { once: true });
    document.head.appendChild(script);
  });
}

let sweetAlertLoadPromise;
function loadSweetAlert() {
  if (window.Swal) return Promise.resolve(true);
  if (!sweetAlertLoadPromise) {
    sweetAlertLoadPromise = loadOptionalScript(
      "https://cdn.jsdelivr.net/npm/sweetalert2@11.26.28/dist/sweetalert2.all.min.js"
    );
  }
  return sweetAlertLoadPromise;
}

// Mobile Responsive Navigation Toggle
const navToggle = document.getElementById('navToggle');
const navMenu = document.getElementById('navMenu');
const navItems = document.querySelectorAll('.nav-item, .btn-talk');

// Close the mobile menu after choosing a destination.
function closeMobileNavigation() {
  if (!navMenu || !navToggle) return;
  navMenu.classList.remove('active');
  navToggle.setAttribute('aria-expanded', 'false');
}

if (navToggle && navMenu) {
  // Toggle Menu Open/Close
  navToggle.addEventListener('click', () => {
    navMenu.classList.toggle('active');
    navToggle.setAttribute('aria-expanded', String(navMenu.classList.contains('active')));
  });

  navItems.forEach(item => item.addEventListener('click', closeMobileNavigation));

  document.addEventListener('click', event => {
    if (
      navMenu.classList.contains('active') &&
      !navMenu.contains(event.target) &&
      !navToggle.contains(event.target)
    ) {
      closeMobileNavigation();
    }
  });

  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && navMenu.classList.contains('active')) {
      closeMobileNavigation();
      navToggle.focus();
    }
  });
}

function isEditableTarget(target) {
  const element = target instanceof Element ? target : target?.parentElement;
  return Boolean(element?.closest('input, textarea, [contenteditable="true"]'));
}

document.addEventListener('copy', event => {
  if (!isEditableTarget(event.target)) event.preventDefault();
});
document.addEventListener('cut', event => {
  if (!isEditableTarget(event.target)) event.preventDefault();
});
document.addEventListener('contextmenu', event => event.preventDefault());
document.addEventListener('dragstart', event => event.preventDefault());
document.addEventListener('selectstart', event => {
  if (!isEditableTarget(event.target)) {
    event.preventDefault();
  }
});

// Typewriter Effect Configuration
const words = [
  "Vibe Coder & Web Developer",
  "Tech Explorer & Creator",
  "Rapid Prototyper & Web Architect",
  "Modern Frontend Architecture"
];

let wordIndex = 0;
let charIndex = 0;
let isDeleting = false;
const typedTextSpan = document.getElementById("typedText");

function type() {
  const currentWord = words[wordIndex];
  
  if (isDeleting) {
    // Delete character
    typedTextSpan.textContent = currentWord.substring(0, charIndex - 1);
    charIndex--;
  } else {
    // Type character
    typedTextSpan.textContent = currentWord.substring(0, charIndex + 1);
    charIndex++;
  }

  // Speed settings
  let typeSpeed = isDeleting ? 40 : 80;

  // Word complete
  if (!isDeleting && charIndex === currentWord.length) {
    typeSpeed = 2000; // Pause at end of word
    isDeleting = true;
  } else if (isDeleting && charIndex === 0) {
    isDeleting = false;
    wordIndex = (wordIndex + 1) % words.length; // Move to next word
    typeSpeed = 500; // Pause before typing next word
  }

  setTimeout(type, typeSpeed);
}

// Start Animation on DOM Load
document.addEventListener("DOMContentLoaded", () => {
  if (!typedTextSpan) return;
  if (prefersReducedMotion) {
    typedTextSpan.textContent = words[0];
    return;
  }
  setTimeout(type, 1000);
});







// Keep the active navigation item in sync with the visible section without forced reflows.
const navLinks = document.querySelectorAll('.nav-menu-bar a[href^="#"]');
const sections = document.querySelectorAll('#home, section[id]');
const footerEl = document.querySelector('footer.footer');

function setActiveNavLink(sectionId) {
  if (!sectionId) return;
  navLinks.forEach(link => {
    link.classList.toggle('active', link.getAttribute('href') === `#${sectionId}`);
  });
}

if ('IntersectionObserver' in window && sections.length > 0) {
  const visibleSections = new Set();
  let isFooterDominant = false;

  const updateFromObserved = () => {
    if (isFooterDominant) {
      setActiveNavLink(sections[sections.length - 1].id);
      return;
    }
    for (let i = sections.length - 1; i >= 0; i--) {
      if (visibleSections.has(sections[i].id)) {
        setActiveNavLink(sections[i].id);
        return;
      }
    }
  };

  const sectionObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          visibleSections.add(entry.target.id);
        } else {
          visibleSections.delete(entry.target.id);
        }
      });
      updateFromObserved();
    },
    { rootMargin: '-35% 0px -55% 0px', threshold: 0 }
  );

  sections.forEach(section => sectionObserver.observe(section));

  if (footerEl) {
    const footerObserver = new IntersectionObserver(
      ([entry]) => {
        isFooterDominant = entry.isIntersecting;
        updateFromObserved();
      },
      { threshold: 0.45 }
    );
    footerObserver.observe(footerEl);
  }
}

//Form Validation
const contactForm = document.getElementById("contactForm");
if (contactForm) contactForm.addEventListener("input", () => {
  const feedback = document.getElementById("formFeedback");
  if (feedback) feedback.hidden = true;
});

if (contactForm) {
  contactForm.addEventListener("focusin", () => {
    void loadSweetAlert();
  }, { once: true });
}

if (contactForm) contactForm.addEventListener("submit", async function (event) {
  event.preventDefault(); // Default submit/redirect වෙන එක නතර කරයි

  const form = this;
  const name = document.getElementById("name").value.trim().replace(/\s+/g, " ");
  const contactInfo = document.getElementById("contactInfo").value.trim();
  const subject = document.getElementById("subject").value.trim();
  const message = document.getElementById("message").value.trim();
  const formFeedback = document.getElementById("formFeedback");

  const showMessage = (options) => {
    if (window.Swal) {
      window.Swal.fire({
        background: '#181825',
        color: '#ffffff',
        confirmButtonColor: '#c084fc',
        ...options
      });
    } else if (formFeedback) {
      formFeedback.textContent = options.text || options.title;
      formFeedback.classList.toggle("is-error", options.icon === "error");
      formFeedback.hidden = false;
      formFeedback.focus();
    }
  };
  const showError = (msg) => {
    showMessage({
      icon: 'error',
      title: 'Oops...',
      text: msg
    });
  };

  // Name Validation (supports Unicode letters/marks, ZWJ, spaces, apostrophes, hyphens, and initials)
  const nameRegex = /^[\p{L}\p{M}\u200D]+(?:[ '\-.]+[\p{L}\p{M}\u200D]+)*\.?$/u;
  if (!name) {
    showError("Please enter your name!");
    return;
  }
  if (!nameRegex.test(name)) {
    showError("Please enter a valid name using letters, spaces, periods, apostrophes, or hyphens.");
    return;
  }

  // Email / Phone Validation
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  const phoneRegex = /^(\+?\d{9,15})$/;
  const normalizedPhone = contactInfo.replace(/[\s().-]+/g, "");

  if (!contactInfo) {
    showError("Please enter your Email or Phone Number!");
    return;
  }

  if (!emailRegex.test(contactInfo) && !phoneRegex.test(normalizedPhone)) {
    showError("Please enter a valid Email address or Phone number!");
    return;
  }

  if (!subject) {
    showError("Please enter a subject!");
    return;
  }

  if (!message) {
    showError("Please write your message!");
    return;
  }

  void loadSweetAlert();

  const submitButton = form.querySelector('[type="submit"]');
  if (submitButton) submitButton.disabled = true;
  let loadingDialog = false;
  if (formFeedback) formFeedback.hidden = true;
  if (!window.Swal && formFeedback) {
    formFeedback.textContent = "Sending message...";
    formFeedback.classList.remove("is-error");
    formFeedback.hidden = false;
  }

  try {
    if (window.Swal) {
      loadingDialog = true;
      window.Swal.fire({
        title: 'Sending Message...',
        text: 'Please wait a moment.',
        background: '#181825',
        color: '#ffffff',
        allowOutsideClick: false,
        didOpen: () => window.Swal.showLoading()
      });
    }

    let response;
    let result = null;
    try {
      const formData = new FormData(form);
      formData.set("name", name);
      formData.set("subject", subject);
      formData.set("message", message);
      if (emailRegex.test(contactInfo)) {
        formData.set("email", contactInfo);
      } else {
        formData.delete("email");
        formData.set("phone", normalizedPhone);
      }

      response = await fetch("https://api.web3forms.com/submit", {
        method: "POST",
        body: formData
      });
      const responseText = await response.text();
      if (responseText) {
        try {
          result = JSON.parse(responseText);
        } catch {
          result = null;
        }
      }
    } catch {
      if (loadingDialog) {
        window.Swal.close();
        loadingDialog = false;
      }
      showError("Something went wrong. Please check your internet connection.");
      return;
    }

    if (loadingDialog) {
      window.Swal.close();
      loadingDialog = false;
    }

    if (response.ok && result?.success) {
      showMessage({
        icon: 'success',
        title: 'Message Sent!',
        text: 'Thank you for reaching out. I will get back to you soon!'
      });
      form.reset();
    } else {
      showError(result?.message || "Something went wrong. Please try again.");
    }
  } finally {
    if (submitButton) submitButton.disabled = false;
  }
});

// Name input restrict (preserves IME composition and cursor position)
const nameInput = document.getElementById("name");
if (nameInput) nameInput.addEventListener("input", function (event) {
  if (event.isComposing) return;
  const disallowedPattern = /[^\p{L}\p{M}\u200D\s'.-]/gu;
  const cleaned = this.value.replace(disallowedPattern, '');
  if (cleaned === this.value) return;
  const cursorPos = this.selectionStart ?? cleaned.length;
  const removedBeforeCursor = cursorPos - this.value.slice(0, cursorPos).replace(disallowedPattern, '').length;
  this.value = cleaned;
  const nextPos = Math.max(0, cursorPos - removedBeforeCursor);
  this.setSelectionRange(nextPos, nextPos);
});

const currentYear = document.getElementById("currentYear");
if (currentYear) currentYear.textContent = String(new Date().getFullYear());


const cursor = document.getElementById('custom-cursor');
const follower = document.getElementById('custom-cursor-follower');

let mouseX = 0;
let mouseY = 0;
let followerX = 0;
let followerY = 0;
let isCursorVisible = false;
let hasCursorPosition = false;
let followerAnimationFrame = 0;
const reduceCursorMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

if (cursor && follower) {
  const isFinePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  if (isFinePointer) {
    document.body.classList.add('custom-cursor-enabled');
  }

  const animateFollower = () => {
    const deltaX = mouseX - followerX;
    const deltaY = mouseY - followerY;

    if (Math.abs(deltaX) < 0.1 && Math.abs(deltaY) < 0.1) {
      followerX = mouseX;
      followerY = mouseY;
      follower.style.setProperty('--fx', `${followerX}px`);
      follower.style.setProperty('--fy', `${followerY}px`);
      followerAnimationFrame = 0;
      return;
    }

    followerX += deltaX * 0.14;
    followerY += deltaY * 0.14;
    follower.style.setProperty('--fx', `${followerX}px`);
    follower.style.setProperty('--fy', `${followerY}px`);
    followerAnimationFrame = requestAnimationFrame(animateFollower);
  };

  const updateCursorPosition = (clientX, clientY, target) => {
    mouseX = clientX;
    mouseY = clientY;
    cursor.style.setProperty('--cx', `${mouseX}px`);
    cursor.style.setProperty('--cy', `${mouseY}px`);

    if (!hasCursorPosition || reduceCursorMotion) {
      followerX = mouseX;
      followerY = mouseY;
      follower.style.setProperty('--fx', `${followerX}px`);
      follower.style.setProperty('--fy', `${followerY}px`);
      hasCursorPosition = true;
    } else if (!followerAnimationFrame) {
      followerAnimationFrame = requestAnimationFrame(animateFollower);
    }

    if (!isCursorVisible) {
      cursor.classList.add('cursor-visible');
      follower.classList.add('cursor-visible');
      isCursorVisible = true;
    }

    const interactiveTarget = target instanceof Element
      ? target.closest('a, button:not(:disabled), input:not(:disabled), textarea:not(:disabled), select:not(:disabled), .social-card, .btn-universe')
      : null;
    const isInteractive = Boolean(interactiveTarget);
    follower.classList.toggle('cursor-active', isInteractive);
    cursor.classList.toggle('cursor-dot-active', isInteractive);
  };

  document.addEventListener('pointermove', (e) => {
    updateCursorPosition(e.clientX, e.clientY, e.target);
  }, { passive: true });

  document.addEventListener('pointerdown', (e) => {
    updateCursorPosition(e.clientX, e.clientY, e.target);
  }, { passive: true });

  document.addEventListener('touchstart', (e) => {
    const touch = e.touches[0];
    if (touch) updateCursorPosition(touch.clientX, touch.clientY, e.target);
  }, { passive: true });

  document.addEventListener('touchmove', (e) => {
    const touch = e.touches[0];
    if (touch) updateCursorPosition(touch.clientX, touch.clientY, e.target);
  }, { passive: true });

  document.documentElement.addEventListener('mouseleave', () => {
    if (!isFinePointer) return;
    isCursorVisible = false;
    cursor.classList.remove('cursor-visible', 'cursor-dot-active');
    follower.classList.remove('cursor-visible', 'cursor-active');
  });
}


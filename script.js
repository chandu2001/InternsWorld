(function() {
	const navToggle = document.querySelector('.nav-toggle');
	const nav = document.querySelector('#primary-nav');
	if (navToggle && nav) {
		navToggle.addEventListener('click', () => {
			const expanded = navToggle.getAttribute('aria-expanded') === 'true';
			navToggle.setAttribute('aria-expanded', String(!expanded));
			nav.classList.toggle('open');
		});
	}

	// Animated counters for metrics
	function animateCounter(el) {
		const target = Number(el.getAttribute('data-target')) || 0;
		const durationMs = 1200;
		if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
			el.textContent = target.toLocaleString();
			return;
		}
		const start = performance.now();
		function tick(now) {
			const progress = Math.min((now - start) / durationMs, 1);
			const value = Math.floor(progress * target);
			el.textContent = value.toLocaleString();
			if (progress < 1) requestAnimationFrame(tick);
		}
		requestAnimationFrame(tick);
	}

	const counters = document.querySelectorAll('.stat-number');
	let countersAnimated = false;
	function onIntersect(entries, observer) {
		entries.forEach(entry => {
			if (!countersAnimated && entry.isIntersecting) {
				counters.forEach(animateCounter);
				countersAnimated = true;
				observer.disconnect();
			}
		});
	}
	if (counters.length > 0 && 'IntersectionObserver' in window) {
		const io = new IntersectionObserver(onIntersect, { rootMargin: '0px 0px -20% 0px' });
		io.observe(document.querySelector('#metrics'));
	} else {
		counters.forEach(animateCounter);
	}

	// Footer year
	const yearEl = document.getElementById('year');
	if (yearEl) yearEl.textContent = new Date().getFullYear();
})();



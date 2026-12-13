/// streamclean-skip-surveys.js
/// world ISOLATED
(function () {
    'use strict';
    if (!/^(?:(?:www|m)\.)?youtube\.com$/.test(location.hostname)) return;
    const survey = '.ytp-ad-survey, .ytp-ad-survey-questions, .ytp-ad-survey-player-overlay, .ytp-ad-survey-question-player-overlay';
    const surveyClose = 'button.ytp-ad-survey-player-overlay-close-button';
    const preview = '.ytp-ad-survey-player-overlay-skip-or-preview';
    const surveySkip = `${preview} :is(button, [role="button"]), :is(button, [role="button"])[aria-label]`;
    const sharedSkip = '.ytp-ad-skip-ad-slot button, button.ytp-ad-skip-button, button.ytp-ad-skip-button-modern';
    const skipLabels = new Set(["ignorer l'enquête", "passer l'enquête", 'skip survey', 'skip the survey']);
    const shortLabels = new Set(['ignorer', 'passer', 'skip']);
    let player;
    let clickedButton;
    let scheduled = false;
    function isVisible(element) {
        return element.getClientRects().length !== 0 &&
            !element.closest('[hidden], [aria-hidden="true"], [inert]') &&
            getComputedStyle(element).visibility === 'visible' &&
            element.checkVisibility?.({ opacityProperty: true }) !== false;
    }
    function canClick(button) {
        return button instanceof HTMLElement && !button.matches(':disabled, [disabled]') &&
            !button.closest('[aria-disabled="true"], .ytp-ad-survey-answers') &&
            isVisible(button);
    }
    function hasSkipLabel(button) {
        const label = (button.getAttribute('aria-label')?.trim() || button.textContent.trim())
            .replaceAll('’', "'").replace(/\s+/g, ' ').toLowerCase();
        // Le conteneur peut aussi proposer un aperçu. Vérifier le libellé avant de cliquer.
        return skipLabels.has(label) || (shortLabels.has(label) && button.closest(preview) !== null);
    }
    function findSkip(selector) {
        return Array.from(player.querySelectorAll(selector)).find(button => hasSkipLabel(button) && canClick(button));
    }
    function dismissSurvey() {
        scheduled = false;
        if (!player?.isConnected) return;
        const button = Array.from(player.querySelectorAll(surveyClose)).find(canClick) ??
            findSkip(surveySkip) ??
            (Array.from(player.querySelectorAll(survey)).some(isVisible) && findSkip(sharedSkip));
        if (!button) {
            clickedButton = null;
            return;
        }
        if (button === clickedButton) return;
        clickedButton = button;
        button.click();
    }
    function scheduleDismiss() {
        if (scheduled) return;
        scheduled = true;
        requestAnimationFrame(dismissSurvey);
    }
    const playerObserver = new MutationObserver(scheduleDismiss);
    function watchPlayer() {
        if (player?.isConnected && player.id === 'movie_player') return;
        playerObserver.disconnect();
        player = document.getElementById('movie_player');
        clickedButton = null;
        if (!player) return;
        playerObserver.observe(player, {
            subtree: true,
            childList: true,
            characterData: true,
            attributes: true,
            attributeFilter: ['class', 'style', 'hidden', 'aria-hidden', 'aria-disabled', 'aria-label', 'disabled', 'inert', 'role']
        });
        scheduleDismiss();
    }
    new MutationObserver(watchPlayer).observe(document, { childList: true, subtree: true, attributeFilter: ['id'] });
    watchPlayer();
})();

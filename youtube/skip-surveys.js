/// streamclean-skip-surveys.js
/// world ISOLATED
(function () {
    'use strict';
    if (!/^(?:(?:www|m)\.)?youtube\.com$/.test(location.hostname)) return;
    const survey = '.ytp-ad-survey, .ytp-ad-survey-questions, .ytp-ad-survey-player-overlay, .ytp-ad-survey-question-player-overlay';
    const surveySkip = '.ytp-ad-survey-player-overlay-skip-or-preview :is(button, [role="button"]), button.ytp-ad-survey-player-overlay-close-button';
    const sharedSkip = '.ytp-ad-skip-ad-slot button, button.ytp-ad-skip-button, button.ytp-ad-skip-button-modern';
    const skipLabels = new Set(["ignorer l'enquête", "passer l'enquête", 'skip survey', 'skip the survey']);
    let player;
    let clickedButton;
    let scheduled = false;
    function isVisible(element) {
        return element.getClientRects().length !== 0 &&
            !element.closest('[hidden], [aria-hidden="true"], [inert]') &&
            getComputedStyle(element).visibility === 'visible';
    }
    function canClick(button) {
        return button instanceof HTMLElement && !button.matches(':disabled') &&
            !button.closest('[aria-disabled="true"], .ytp-ad-survey-answers') &&
            isVisible(button);
    }
    function hasSkipLabel(button) {
        const label = button.getAttribute('aria-label') || button.textContent;
        return skipLabels.has(label.replaceAll('’', "'").trim().toLowerCase());
    }
    function dismissSurvey() {
        scheduled = false;
        if (!player?.isConnected) return;
        const button = Array.from(player.querySelectorAll(surveySkip)).find(canClick) ??
            Array.from(player.querySelectorAll(':is(button, [role="button"])[aria-label]'))
                .find(button => hasSkipLabel(button) && canClick(button)) ??
            (Array.from(player.querySelectorAll(survey)).some(isVisible) && Array.from(player.querySelectorAll(sharedSkip))
                .find(button => hasSkipLabel(button) && canClick(button)));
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
        if (player?.isConnected) return;
        playerObserver.disconnect();
        player = document.getElementById('movie_player');
        clickedButton = null;
        if (!player) return;
        playerObserver.observe(player, {
            subtree: true,
            childList: true,
            characterData: true,
            attributes: true,
            attributeFilter: ['class', 'style', 'hidden', 'aria-hidden', 'aria-disabled', 'aria-label', 'disabled', 'inert']
        });
        scheduleDismiss();
    }
    new MutationObserver(watchPlayer).observe(document, { childList: true, subtree: true });
    watchPlayer();
})();

import assert from 'node:assert/strict';

// Lecteur simulé pour exécuter la ressource uBO sans navigateur ni accès réseau.
export function checkSurveyClicks(script) {
    const clicks = [];
    const frames = [];
    class Button {
        constructor(textContent, options = {}) { Object.assign(this, { textContent }, options); }
        getAttribute(name) { return name === 'aria-label' ? this.label : null; }
        getClientRects() { return [{}]; }
        checkVisibility(options) { return !(options.opacityProperty && this.transparent); }
        matches(selector) { return this.disabled && selector.includes('[disabled]'); }
        closest(selector) { return this.ancestor && selector.includes(this.ancestor) ? this : null; }
        click() { clicks.push(this.textContent); }
    }

    const player = {
        id: '', isConnected: true, buttons: [],
        querySelectorAll(selector) {
            const classes = selector.match(/\.[\w-]+/g) ?? [];
            return this.buttons.filter(button =>
                (button.label && selector.includes('[aria-label]')) ||
                classes.includes(button.ancestor) ||
                classes.includes('.' + button.className));
        }
    };
    const document = { getElementById: id => player.id === id ? player : null };
    class MutationObserver {
        constructor(callback) { this.callback = callback; }
        observe(node, options) {
            node.changed = attribute => {
                if (!attribute || options.attributeFilter.includes(attribute)) this.callback();
            };
        }
        disconnect() {}
    }
    script.runInNewContext({
        document, location: { hostname: 'www.youtube.com' }, HTMLElement: Button, MutationObserver,
        getComputedStyle: () => ({ visibility: 'visible' }),
        requestAnimationFrame: callback => frames.push(callback)
    });
    function render(...buttons) {
        player.buttons = buttons;
        player.changed();
        player.changed('style');
        assert.equal(frames.length, 1, 'Une seule vérification par image');
        frames.shift()();
        return clicks.splice(0);
    }

    player.id = 'movie_player';
    document.changed('id');
    assert.ok(player.changed, 'Le lecteur peut recevoir son identifiant après son insertion');
    const preview = { ancestor: '.ytp-ad-survey-player-overlay-skip-or-preview' };
    const skip = new Button('Ignorer', preview);
    assert.deepEqual(render(new Button('Aperçu', preview), skip), ['Ignorer']);
    assert.deepEqual(render(skip), [], 'Un seul clic tant que le bouton reste affiché');
    assert.deepEqual(render(new Button('Skip', { label: 'Skip' })), [], 'Aucun saut générique hors enquête');
    assert.deepEqual(render(skip), ['Ignorer'], 'Bouton réutilisé après disparition');
    assert.deepEqual(render(
        new Button('Réponse', { label: 'Skip survey', ancestor: '.ytp-ad-survey-answers' }),
        new Button('Masqué', { label: 'Skip survey', ancestor: '[hidden]' }),
        new Button('Transparent', { label: 'Skip survey', transparent: true }),
        new Button('Désactivé', { label: 'Skip survey', disabled: true }),
        new Button('Continuer', { label: ' IGNORER\u00a0 l’enquête ' })
    ), ['Continuer']);
    const shared = new Button('Skip the survey', { className: 'ytp-ad-skip-button' });
    const survey = new Button('', { className: 'ytp-ad-survey' });
    assert.deepEqual(render(shared), [], 'Le bouton partagé seul ne suffit pas');
    assert.deepEqual(render(survey, shared), ['Skip the survey']);
    assert.deepEqual(render(new Button('Fermer', { className: 'ytp-ad-survey-player-overlay-close-button' })), ['Fermer']);
}

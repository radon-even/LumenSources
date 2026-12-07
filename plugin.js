(function () {
    'use strict';

    if (window.lumen_sources_ready) return;
    window.lumen_sources_ready = true;

    var PROVIDERS = [];
    var STYLE_ID = 'lumen-sources-style';

    function log() {
        var args = Array.prototype.slice.call(arguments);
        args.unshift('[LumenSources]');
        console.log.apply(console, args);
    }

    function addStyles() {
        if (document.getElementById(STYLE_ID)) return;

        var css = [
            '.lumen-sources { padding: 1.5em 2em; color: #fff; }',
            '.lumen-sources__intro { opacity: .7; margin: .5em 0 1.5em; }',
            '.lumen-sources__movie { font-size: 1.35em; font-weight: 600; margin-bottom: .35em; }',
            '.lumen-sources__list { display: flex; flex-direction: column; gap: .7em; max-width: 58em; }',
            '.lumen-sources__item { padding: 1em 1.2em; border: 1px solid rgba(255,255,255,.13); border-radius: .7em; background: rgba(255,255,255,.045); }',
            '.lumen-sources__item-title { font-weight: 600; margin-bottom: .35em; }',
            '.lumen-sources__meta { opacity: .65; font-size: .85em; }',
            '.lumen-sources__empty { padding: 1.2em; border: 1px dashed rgba(255,255,255,.2); border-radius: .7em; opacity: .75; }',
            '.lumen-sources__tag { display: inline-block; margin-right: .5em; padding: .2em .55em; border-radius: .35em; background: rgba(255,255,255,.1); font-size: .8em; }'
        ].join('\n');

        var style = document.createElement('style');
        style.id = STYLE_ID;
        style.textContent = css;
        document.head.appendChild(style);
    }

    function safeText(value) {
        return value == null ? '' : String(value);
    }

    function SourcesScreen(object) {
        var movie = object && (object.movie || object.card) || {};
        var root = $('<div class="lumen-sources"></div>');
        var alive = true;
        var title = safeText(movie.title || movie.name || object.title || 'Выбранный фильм');

        this.create = function () {
            addStyles();
            render();
            return root;
        };

        function render() {
            root.empty();

            $('<div class="lumen-sources__movie"></div>').text(title).appendTo(root);
            $('<div class="lumen-sources__intro"></div>')
                .text('Выберите доступный вариант просмотра. Список формируется подключёнными источниками.')
                .appendTo(root);

            var list = $('<div class="lumen-sources__list"></div>').appendTo(root);

            if (!PROVIDERS.length) {
                $('<div class="lumen-sources__empty"></div>')
                    .text('Источники пока не подключены. Это стартовая версия расширения; следующим этапом добавим совместимые источники и проверку качества/языка.')
                    .appendTo(list);
                return;
            }

            var pending = $('<div class="lumen-sources__empty"></div>')
                .text('Ищем варианты просмотра…').appendTo(list);

            Promise.all(PROVIDERS.map(function (provider) {
                try {
                    return Promise.resolve(provider.search(movie)).then(function (items) {
                        return (items || []).map(function (item) {
                            item.providerName = provider.name;
                            return item;
                        });
                    }).catch(function (error) {
                        log('Provider failed:', provider.name, error);
                        return [];
                    });
                } catch (error) {
                    log('Provider error:', provider.name, error);
                    return Promise.resolve([]);
                }
            })).then(function (groups) {
                if (!alive) return;
                pending.remove();

                var results = [].concat.apply([], groups);
                if (!results.length) {
                    $('<div class="lumen-sources__empty"></div>')
                        .text('Подключённые источники не вернули доступных вариантов.')
                        .appendTo(list);
                    return;
                }

                results.forEach(function (item) {
                    var card = $('<div class="lumen-sources__item"></div>').appendTo(list);
                    $('<div class="lumen-sources__item-title"></div>')
                        .text(safeText(item.title || item.providerName)).appendTo(card);

                    var tags = [];
                    if (item.quality) tags.push(item.quality);
                    if (item.audio) tags.push(item.audio);
                    if (item.language) tags.push(item.language);

                    if (tags.length) {
                        var meta = $('<div class="lumen-sources__meta"></div>').appendTo(card);
                        tags.forEach(function (tag) {
                            $('<span class="lumen-sources__tag"></span>').text(tag).appendTo(meta);
                        });
                    }

                    if (item.url && /^https?:\/\//i.test(item.url)) {
                        card.addClass('selector');
                        card.on('hover:enter', function () {
                            if (window.Lampa && Lampa.Player && typeof Lampa.Player.play === 'function') {
                                Lampa.Player.play({
                                    url: item.url,
                                    title: title,
                                    quality: item.quality || 'auto'
                                });
                            }
                        });
                    }
                });
            });
        }

        this.start = function () {};
        this.stop = function () {};
        this.render = function () { return root; };
        this.destroy = function () {
            alive = false;
            root.remove();
        };
        this.empty = function () {};
    }

    function init() {
        if (!window.Lampa || !Lampa.Component || !Lampa.Manifest) {
            log('Lampa API is not ready; plugin initialization skipped.');
            return;
        }

        addStyles();
        Lampa.Component.add('lumen_sources_screen', SourcesScreen);

        Lampa.Manifest.plugins = {
            type: 'video',
            onContextMenu: function () {
                return { title: 'LUMEN SOURCES — Источники' };
            },
            onContextLauch: function (card) {
                Lampa.Activity.push({
                    url: '',
                    title: 'LUMEN SOURCES',
                    component: 'lumen_sources_screen',
                    movie: card,
                    page: 1
                });
            }
        };

        if (Lampa.SettingsApi && Lampa.SettingsApi.addComponent) {
            Lampa.SettingsApi.addComponent({
                component: 'lumen_sources',
                name: 'LUMEN SOURCES',
                icon: '<svg viewBox="0 0 24 24"><path fill="currentColor" d="M4 4h16v12H4zM8 20h8v-2H8z"/></svg>'
            });
        }

        log('Initialized. Providers:', PROVIDERS.length);
    }

    window.LumenSources = {
        version: '0.1.0',
        registerProvider: function (provider) {
            if (!provider || !provider.name || typeof provider.search !== 'function') {
                throw new Error('Provider must have name and search(movie) function');
            }
            PROVIDERS.push(provider);
        },
        getProviders: function () {
            return PROVIDERS.map(function (provider) { return provider.name; });
        }
    };

    if (window.appready) init();
    else if (window.Lampa && Lampa.Listener) {
        Lampa.Listener.follow('app', function (event) {
            if (event.type === 'ready') init();
        });
    } else {
        var attempts = 0;
        var timer = setInterval(function () {
            attempts++;
            if (window.appready && window.Lampa) {
                clearInterval(timer);
                init();
            } else if (attempts > 100) {
                clearInterval(timer);
                log('Timed out waiting for Lampa.');
            }
        }, 100);
    }
})();

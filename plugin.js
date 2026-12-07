(function () {
    'use strict';

    if (window.lumen_sources_ready) return;
    window.lumen_sources_ready = true;

    var providers = [];

    function log(message) {
        if (window.console && console.log) console.log('[LumenSources] ' + message);
    }

    function text(value) {
        return value == null ? '' : String(value);
    }

    function SourcesScreen(object) {
        var movie = object && object.movie ? object.movie : {};
        var root = $('<div class="lumen-sources"></div>');
        var scroll = new Lampa.Scroll({ mask: true, over: true });
        var alive = true;
        var title = text(movie.title || movie.name || 'Выбранный фильм');

        function row(label, details) {
            var item = $('<div class="lumen-sources__item selector"></div>');
            $('<div class="lumen-sources__title"></div>').text(label).appendTo(item);
            if (details) $('<div class="lumen-sources__meta"></div>').text(details).appendTo(item);
            scroll.append(item);
        }

        function loadSources() {
            if (!providers.length) {
                row('Источники пока не подключены', 'Это стартовая версия. Следующим этапом добавим совместимые сервисы и медиатеки.');
                return;
            }

            row('Поиск вариантов просмотра…', 'Пожалуйста, подождите');

            var jobs = providers.map(function (provider) {
                try {
                    return Promise.resolve(provider.search(movie)).then(function (items) {
                        return (items || []).map(function (item) {
                            item.providerName = provider.name;
                            return item;
                        });
                    }).catch(function (error) {
                        log('Источник ' + provider.name + ' вернул ошибку: ' + error);
                        return [];
                    });
                } catch (error) {
                    log('Ошибка источника ' + provider.name + ': ' + error);
                    return Promise.resolve([]);
                }
            });

            Promise.all(jobs).then(function (groups) {
                if (!alive) return;
                scroll.clear();

                var results = [].concat.apply([], groups);
                if (!results.length) {
                    row('Ничего не найдено', 'Подключённые источники не вернули доступных вариантов.');
                    return;
                }

                results.forEach(function (item) {
                    var details = [];
                    if (item.quality) details.push(item.quality);
                    if (item.audio) details.push(item.audio);
                    else if (item.language) details.push(item.language);
                    if (item.providerName) details.push(item.providerName);

                    var element = $('<div class="lumen-sources__item selector"></div>');
                    $('<div class="lumen-sources__title"></div>')
                        .text(text(item.title || item.providerName || 'Вариант просмотра'))
                        .appendTo(element);
                    $('<div class="lumen-sources__meta"></div>')
                        .text(details.join(' · '))
                        .appendTo(element);

                    if (item.url && /^https?:\/\//i.test(item.url)) {
                        element.on('hover:enter', function () {
                            if (Lampa.Player && typeof Lampa.Player.play === 'function') {
                                Lampa.Player.play({
                                    url: item.url,
                                    title: title,
                                    quality: item.quality || 'auto'
                                });
                            }
                        });
                    }

                    scroll.append(element);
                });
            });
        }

        this.create = function () {
            var header = $('<div class="lumen-sources__header"></div>');
            $('<div class="lumen-sources__movie"></div>').text(title).appendTo(header);
            $('<div class="lumen-sources__hint"></div>')
                .text('Выберите доступный вариант просмотра')
                .appendTo(header);
            root.append(header);
            root.append(scroll.render());
            loadSources();
            return root;
        };

        this.start = function () {};
        this.stop = function () {};
        this.render = function () { return root; };
        this.destroy = function () {
            alive = false;
            scroll.destroy();
            root.remove();
        };
        this.empty = function () {};
    }

    function addStyles() {
        if (document.getElementById('lumen-sources-style')) return;
        var style = document.createElement('style');
        style.id = 'lumen-sources-style';
        style.textContent = [
            '.lumen-sources{padding:1.5em 2em;color:#fff}',
            '.lumen-sources__header{margin-bottom:1.2em}',
            '.lumen-sources__movie{font-size:1.35em;font-weight:600}',
            '.lumen-sources__hint,.lumen-sources__meta{opacity:.65;font-size:.88em;margin-top:.35em}',
            '.lumen-sources__item{padding:1em 1.2em;margin:.5em 0;border:1px solid rgba(255,255,255,.14);border-radius:.7em;background:rgba(255,255,255,.045)}',
            '.lumen-sources__item.focus,.lumen-sources__item:focus{border-color:#fff;background:rgba(255,255,255,.12)}',
            '.lumen-sources__title{font-weight:600}'
        ].join('\n');
        document.head.appendChild(style);
    }

    function addSidebarItem() {
        var list = $('.menu .menu__list').eq(0);
        if (!list.length || list.find('.lumen-sources-menu-item').length) return;

        var button = $('<li class="menu__item selector lumen-sources-menu-item">' +
            '<div class="menu__ico"><span style="font-size:1.2em">▶</span></div>' +
            '<div class="menu__text">LUMEN SOURCES</div>' +
        '</li>');

        button.on('hover:enter', function () {
            Lampa.Activity.push({
                url: '',
                title: 'LUMEN SOURCES',
                component: 'lumen_sources_screen',
                page: 1
            });
        });

        list.append(button);
    }

    function init() {
        if (!window.Lampa || !Lampa.Component || !Lampa.Manifest) {
            log('Lampa API is not ready');
            return;
        }

        addStyles();

        if (!Lampa.Component.get || !Lampa.Component.get('lumen_sources_screen')) {
            Lampa.Component.add('lumen_sources_screen', SourcesScreen);
        }

        Lampa.Manifest.plugins = {
            type: 'video',
            name: 'LUMEN SOURCES',
            version: '0.1.4',
            description: 'Выбор доступных вариантов просмотра',
            component: 'lumen_sources_screen',
            onContextMenu: function () {
                return {
                    title: 'LUMEN SOURCES',
                    name: 'LUMEN SOURCES',
                    description: 'Открыть список источников'
                };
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

        addSidebarItem();

        log('Initialized. Providers: ' + providers.length);
    }

    window.LumenSources = {
        version: '0.1.3',
        registerProvider: function (provider) {
            if (!provider || !provider.name || typeof provider.search !== 'function') {
                throw new Error('Provider must have name and search(movie) function');
            }
            providers.push(provider);
        },
        getProviders: function () {
            return providers.map(function (provider) { return provider.name; });
        }
    };

    if (window.appready) init();
    else if (window.Lampa && Lampa.Listener) {
        Lampa.Listener.follow('app', function (event) {
            if (event.type === 'ready') init();
        });
    }
})();

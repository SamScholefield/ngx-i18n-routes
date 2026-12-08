# Public API of ngx-i18n-routes

Generated from the built type definitions by `tools/api-report.mjs`. Do not edit it by hand.
A change to this file is a change to the public API: review it as one. After an intended
change, run `npx nx run ngx-i18n-routes:api-report:update` and commit the result.

## Exported names

### Values

- `LocalizedLanguage`
- `LocalizedRoutePipe`
- `cookiePersistence`
- `createLocalizedRouting`
- `detectLanguageFromUrl`
- `provideLocalizedRouteAnnouncer`
- `routeParam`

### Types

- `CookiePersistenceOptions`
- `LanguageActivator`
- `LanguageChangeStrategy`
- `LanguagePersistence`
- `LocalizedLinkPart`
- `LocalizedLinks`
- `LocalizedRouteAnnouncement`
- `LocalizedRouteAnnouncerOptions`
- `LocalizedRouteState`
- `LocalizedRouting`
- `LocalizedRoutingConfig`
- `LocalizedRoutingSetup`
- `PersistenceConfig`
- `RouteParam`
- `RouteSegmentDictionary`

## Declarations

Without comments, private members and the statics the Angular compiler generates.

```ts
type LanguageActivator<TLanguage extends string = string> = (language: TLanguage) => unknown;

interface LanguagePersistence {
    read(): string | null;
    write(language: string): void;
}

type PersistenceConfig = false | {
    readonly key?: string;
} | (() => LanguagePersistence);

interface CookiePersistenceOptions {
    readonly name?: string;
    readonly path?: string;
    readonly maxAge?: number;
    readonly sameSite?: 'Lax' | 'Strict' | 'None';
    readonly secure?: boolean;
    readonly domain?: string;
}

declare function cookiePersistence(options?: CookiePersistenceOptions): () => LanguagePersistence;

declare class LocalizedLanguage<TLanguage extends string = string> {
    readonly supported: readonly TLanguage[];
    readonly current: i0.Signal<TLanguage>;
    readonly changes: Observable<TLanguage>;
    constructor();
    set(language: TLanguage): void;
}

type RouteSegmentDictionary<TLanguage extends string = string> = Record<string, Record<TLanguage, string>>;

type LanguageChangeStrategy = 'replace' | 'navigate';

interface LocalizedRoutingConfig<TLanguage extends string = string> {
    readonly supportedLanguages: readonly TLanguage[];
    readonly defaultLanguage: TLanguage;
    readonly dictionary: RouteSegmentDictionary<TLanguage>;
    readonly persistence?: PersistenceConfig;
    readonly browserLanguageFallback?: boolean;
    readonly syncDocumentLang?: boolean;
    readonly languageChangeStrategy?: LanguageChangeStrategy;
}

interface RouteParam {
    readonly value: string | number;
}

declare function routeParam(value: string | number): RouteParam;

type LocalizedLinkPart<TToken extends string = string> = TToken | number | RouteParam | object;

interface LocalizedLinks<TToken extends string = string, TLanguage extends string = string> {
    commands(...parts: readonly LocalizedLinkPart<TToken>[]): unknown[];
    currentUrlIn(language: TLanguage): UrlTree;
}

interface LocalizedRouteState<TToken extends string = string> {
    readonly activeTokens: Signal<readonly TToken[]>;
    isActive(...tokens: readonly TToken[]): boolean;
}

interface LocalizedRoutingSetup<TLanguage extends string, TDictionary extends RouteSegmentDictionary<TLanguage>> {
    readonly supportedLanguages: readonly TLanguage[];
    readonly dictionary: TDictionary;
    readonly defaultLanguage?: TLanguage;
    readonly persistence?: PersistenceConfig;
    readonly browserLanguageFallback?: boolean;
    readonly syncDocumentLang?: boolean;
    readonly languageChangeStrategy?: LanguageChangeStrategy;
}

interface LocalizedRouting<TLanguage extends string, TDictionary extends RouteSegmentDictionary<TLanguage>> {
    readonly config: LocalizedRoutingConfig<TLanguage>;
    route(token: Extract<keyof TDictionary, string>, route?: Route): Route;
    provide(activatorFactory: () => LanguageActivator<TLanguage>): EnvironmentProviders;
    injectLanguage(): LocalizedLanguage<TLanguage>;
    injectLinks(): LocalizedLinks<Extract<keyof TDictionary, string>, TLanguage>;
    injectRouteState(): LocalizedRouteState<Extract<keyof TDictionary, string>>;
}

declare function createLocalizedRouting<TLanguage extends string, TDictionary extends RouteSegmentDictionary<TLanguage>>(setup: LocalizedRoutingSetup<TLanguage, TDictionary>): LocalizedRouting<TLanguage, TDictionary>;

declare class LocalizedRoutePipe implements PipeTransform {
    transform(commands: readonly unknown[]): unknown[];
    transform(commands: readonly unknown[] | null | undefined): unknown[] | null;
}

interface LocalizedRouteAnnouncement {
    readonly title: string;
    readonly language: string;
    readonly reason: 'navigation' | 'language';
}

interface LocalizedRouteAnnouncerOptions {
    readonly message?: (announcement: LocalizedRouteAnnouncement) => string | null | undefined;
}

declare function provideLocalizedRouteAnnouncer(options?: LocalizedRouteAnnouncerOptions): EnvironmentProviders;

declare function detectLanguageFromUrl<TLanguage extends string>(urlPath: string, config: LocalizedRoutingConfig<TLanguage>, fallbackLanguage?: TLanguage): TLanguage;
```

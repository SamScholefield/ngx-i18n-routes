/**
 * config-validation.ts
 * ---------------------------------------------------------------------------
 * Checks a routing config when it is created, so a mistake is reported where it
 * was made instead of surfacing later as a URL that quietly does not match.
 *
 * Two kinds of finding:
 *   - a config the library cannot run on at all throws, in every build;
 *   - a config that runs but is almost certainly wrong logs a warning, in
 *     development builds only.
 *
 * Internal: not part of the public API.
 * ---------------------------------------------------------------------------
 */

import { LocalizedRoutingConfig } from './localized-routing-config';

const PREFIX = '[ngx-i18n-routes]';

/**
 * Characters that end or split a URL segment. A spelling stands for exactly one
 * segment, so it can contain none of them.
 */
const SEGMENT_BREAKING_CHARACTERS = ['/', '?', '#', ';'] as const;

/** Formats a language list for a message: `"en", "de"`. */
function quoteAll(values: readonly string[]): string {
  return values.map((value) => `"${value}"`).join(', ');
}

/**
 * Throws when the config cannot work at all.
 *
 * @param config - The resolved config (defaults already filled in).
 * @throws Error when `supportedLanguages` is empty, or when `defaultLanguage`
 *         is not one of the supported languages.
 */
export function assertUsableRoutingConfig(config: LocalizedRoutingConfig): void {
  const supported = config.supportedLanguages;

  if (!Array.isArray(supported) || supported.length === 0) {
    throw new Error(
      `${PREFIX} supportedLanguages is empty. List every language the app has routes in, ` +
        `for example supportedLanguages: ['en', 'de'].`,
    );
  }

  if (!supported.includes(config.defaultLanguage)) {
    throw new Error(
      `${PREFIX} defaultLanguage "${config.defaultLanguage}" is not in supportedLanguages ` +
        `(${quoteAll(supported)}). Add it to supportedLanguages, or use one of those as the default.`,
    );
  }
}

/**
 * Lists the parts of a usable config that are almost certainly mistakes. Each
 * message names the token and the language it is about.
 *
 * @param config - The resolved config (defaults already filled in).
 * @returns One message per problem, in dictionary order; empty when the config
 *          is fine.
 */
export function findRoutingConfigWarnings(config: LocalizedRoutingConfig): string[] {
  const warnings: string[] = [];

  for (const [token, spellings] of Object.entries(config.dictionary)) {
    for (const language of config.supportedLanguages) {
      const spelling: string | undefined = spellings?.[language];

      if (spelling === undefined || spelling === null) {
        warnings.push(
          `${PREFIX} Token "${token}" has no spelling for "${language}". URLs in "${language}" ` +
            `will show the token name "${token}" instead. Add dictionary.${token}.${language}.`,
        );
        continue;
      }

      if (spelling === '') {
        warnings.push(
          `${PREFIX} Token "${token}" has an empty spelling for "${language}", which can never ` +
            `match a URL segment. Give dictionary.${token}.${language} a value.`,
        );
        continue;
      }

      const breaking = SEGMENT_BREAKING_CHARACTERS.find((character) =>
        spelling.includes(character),
      );
      if (breaking !== undefined) {
        warnings.push(
          `${PREFIX} Token "${token}" is spelled "${spelling}" for "${language}", which contains ` +
            `"${breaking}". A spelling is exactly one URL segment, so it cannot contain ` +
            `${quoteAll(SEGMENT_BREAKING_CHARACTERS)}. Use a hyphen, or split it into two tokens.`,
        );
      }
    }
  }

  if (typeof config.persistence === 'object' && config.persistence.key === '') {
    warnings.push(
      `${PREFIX} persistence.key is an empty string, so the language would be stored under an ` +
        `unnamed localStorage key. Give it a name, or pass persistence: false to store nothing.`,
    );
  }

  return warnings;
}

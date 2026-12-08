/**
 * The copy button of a copy cell (Cells\Copy): copies what it carries,
 * shows a tick for a moment and says so to a screen reader.
 *
 * The copying is sugarcommerce/fields' clipboard module (copyOnClick(),
 * bundled from the sibling package at build time): one listener on the
 * document, so rows drawn after the page loaded -- a list reloaded in
 * place -- copy too, and a click heard by two plugins' copies of the
 * library is copied and announced once.
 */

import { speak } from '@wordpress/a11y';

import { copyOnClick, copyText } from '../../../fields/assets/js/clipboard.js';

export { copyText };

/** How long the tick shows, in milliseconds. */
const SHOWN = 1500;

/**
 * Copy on a click of any copy button.
 *
 * @param {Document} root Where to listen.
 * @return {() => void} Stops listening.
 */
export function watchCopyButtons( root ) {
	return copyOnClick( root, {
		selector: '.sugarcommerce-copy__button',
		value: ( button ) => button.getAttribute( 'data-copy' ) || '',
		copied: ( button ) => button.getAttribute( 'data-copied' ) || 'Copied',
		copiedFor: SHOWN,
		announce: ( words ) => speak( words ),
	} );
}

if ( typeof document !== 'undefined' ) {
	watchCopyButtons( document );
}

/**
 * The copy button of a copy cell (Cells\Copy): copies what it carries,
 * shows a tick for a moment and says so to a screen reader.
 *
 * One listener on the document, so rows drawn after the page loaded --
 * a list reloaded in place -- copy too. Two plugins' copies of the library
 * may both be on a page: the first to hear a click marks it as handled, so
 * it is copied and announced once, with no global between them.
 */

import { speak } from '@wordpress/a11y';

const SHOWN = 1500;

/**
 * Put text on the clipboard: the Clipboard API where the page may use it,
 * a selected textarea where it may not (a site not on HTTPS).
 *
 * @param {string} text What to copy.
 * @return {Promise<boolean>} Whether it was copied.
 */
export async function copyText( text ) {
	try {
		if ( window.navigator?.clipboard && window.isSecureContext ) {
			await window.navigator.clipboard.writeText( text );
			return true;
		}
	} catch {
		// Fall through to the older way.
	}

	const area = document.createElement( 'textarea' );
	area.value = text;
	area.setAttribute( 'readonly', '' );
	area.style.position = 'fixed';
	area.style.opacity = '0';
	document.body.appendChild( area );
	area.select();

	let done = false;

	try {
		done = document.execCommand( 'copy' );
	} catch {
		done = false;
	}

	area.remove();

	return done;
}

/**
 * Copy on a click of any copy button.
 *
 * @param {Document} root Where to listen.
 */
export function watchCopyButtons( root ) {
	root.addEventListener( 'click', async ( event ) => {
		const button = event.target.closest( '.sugarcommerce-copy__button' );

		if ( ! button || event.sugarcommerceCopy ) {
			return;
		}

		event.sugarcommerceCopy = true;
		event.preventDefault();

		if (
			! ( await copyText( button.getAttribute( 'data-copy' ) || '' ) )
		) {
			return;
		}

		button.classList.add( 'is-copied' );
		speak( button.getAttribute( 'data-copied' ) || 'Copied' );

		window.clearTimeout( button._copied );
		button._copied = window.setTimeout(
			() => button.classList.remove( 'is-copied' ),
			SHOWN
		);
	} );
}

if ( typeof document !== 'undefined' ) {
	watchCopyButtons( document );
}

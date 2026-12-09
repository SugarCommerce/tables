/**
 * Asking before a bulk action runs. See bulk-confirm/ask.js.
 */

import domReady from '@wordpress/dom-ready';

import { claim, own } from './lib/config';
import { bindBulkConfirm } from './bulk-confirm/ask';

domReady( () => {
	const mine = claim( document, own() );

	if ( mine ) {
		bindBulkConfirm(
			mine.root,
			mine.config.actions || {},
			mine.config.words || {}
		);
	}
} );

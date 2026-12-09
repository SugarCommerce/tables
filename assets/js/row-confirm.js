/**
 * Row actions that ask first, asked in the page: sugarcommerce/fields'
 * dialog (bundled from the sibling package at build time; its look is
 * Fields\Dialog::style()) in place of the browser's confirm(). One
 * listener on this build's screen, so rows drawn later ask too. See
 * row-confirm/question.js and Support\Confirm.
 */

import domReady from '@wordpress/dom-ready';

import { askOnClick } from '../../../fields/assets/js/dialog/ask.js';

import { claim, own } from './lib/config';
import { questionFor } from './row-confirm/question';

domReady( () => {
	const mine = claim( document, own() );

	if ( mine ) {
		askOnClick( mine.root, 'a[data-sugarcommerce-confirm]', ( link ) =>
			questionFor( link, mine.config.words || {} )
		);
	}
} );

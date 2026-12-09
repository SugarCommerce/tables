/**
 * Row actions that ask first, in a real browser: the question asked in the
 * page (sugarcommerce/fields' dialog) by the row-confirm build, yes in the
 * link's words and red for a Delete; No and Escape go nowhere and leave
 * the link as it was; yes follows it with `confirmed=1`, which the server
 * wants before it acts. The browser's own boxes never show. The rows are
 * drawn by the package (row-actions.php), the script is the build.
 *
 * Run:
 *   npm run test:browser
 *
 * Environment:
 *   PHP_BINARY   The PHP that draws the rows (default `php`).
 *   WP_CORE_DIR  The WordPress whose stylesheets are used.
 *   PW_CHANNEL   The browser channel (default `chrome`).
 */
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';
import { test, expect } from '@playwright/test';
import { built, screen } from './lists.mjs';
import { pkg } from './support.mjs';

const SITE = 'https://example.test/';

const drawn = JSON.parse(
	execFileSync( process.env.PHP_BINARY ?? 'php', [
		join( pkg, 'tests/browser/row-actions.php' ),
	] ).toString()
);

const page = screen(
	`<table class="wp-list-table widefat fixed striped"><tbody id="the-list">
	${ [ 'Kit', 'Pad' ]
		.map(
			( name, index ) =>
				`<tr><td class="name column-name has-row-actions column-primary"><strong><a class="row-title" href="#">${ name }</a></strong>${ drawn.rows[ index ] }</td></tr>`
		)
		.join( '' ) }
	</tbody></table>`,
	built( 'row-confirm', drawn.confirm )
);

/**
 * Open the list, keeping each address a link went to and each box the
 * browser itself shows (there should be none).
 *
 * @param {import('@playwright/test').Page} browser The page.
 * @return {Promise<{went: string[], boxes: string[]}>} What happened.
 */
async function open( browser ) {
	const went = [];
	const boxes = [];

	await browser.route( `${ SITE }**`, ( route ) => {
		const url = route.request().url();

		if ( url.includes( 'action=' ) ) {
			went.push( url );

			return route.fulfill( { contentType: 'text/html', body: 'Done' } );
		}

		return route.fulfill( { contentType: 'text/html', body: page } );
	} );

	browser.on( 'dialog', ( box ) => {
		boxes.push( box.message() );

		return box.dismiss();
	} );

	await browser.goto( SITE );

	return { went, boxes };
}

/**
 * The question asked in the page.
 *
 * @param {import('@playwright/test').Page} browser The page.
 * @return {import('@playwright/test').Locator} The dialog.
 */
const question = ( browser ) =>
	browser.locator( 'dialog.sugarcommerce-dialog[open]' );

test( 'a refund asks in its own words; No and Escape go nowhere', async ( {
	page: browser,
} ) => {
	const { went, boxes } = await open( browser );
	const link = browser.locator( 'span.refund a' ).first();
	const before = await link.getAttribute( 'href' );

	await browser.locator( 'tr' ).first().hover();
	await link.click();

	await expect( question( browser ).locator( 'h2' ) ).toHaveText(
		'Refund Kit in full?'
	);

	const accept = question( browser ).locator(
		'.sugarcommerce-dialog__accept'
	);

	await expect( accept ).toHaveText( 'Refund' );
	await expect( accept ).not.toHaveClass( /is-destructive/ );
	await question( browser )
		.locator( '.sugarcommerce-dialog__cancel' )
		.click();
	await expect( question( browser ) ).toHaveCount( 0 );

	await browser.locator( 'tr' ).first().hover();
	await link.click();
	await expect( question( browser ) ).toHaveCount( 1 );
	await browser.keyboard.press( 'Escape' );
	await expect( question( browser ) ).toHaveCount( 0 );

	await browser.waitForTimeout( 300 );
	expect( went ).toEqual( [] );
	expect( boxes ).toEqual( [] );
	expect( await link.getAttribute( 'href' ) ).toBe( before );
} );

test( 'a Delete is red, starts on Cancel, and yes goes with the answer', async ( {
	page: browser,
} ) => {
	const { went, boxes } = await open( browser );

	await browser.locator( 'tr' ).nth( 1 ).hover();
	await browser.locator( 'span.delete a' ).click();

	const accept = question( browser ).locator(
		'.sugarcommerce-dialog__accept'
	);

	await expect( question( browser ).locator( 'h2' ) ).toHaveText(
		'Delete the test order Pad?'
	);
	await expect( accept ).toHaveText( 'Delete' );
	await expect( accept ).toHaveClass( /is-destructive/ );
	await expect(
		question( browser ).locator( '.sugarcommerce-dialog__cancel' )
	).toBeFocused();
	await accept.click();

	await expect.poll( () => went.length ).toBe( 1 );
	expect( went[ 0 ] ).toContain( 'action=delete' );
	expect( went[ 0 ] ).toContain( 'item=6' );
	expect( went[ 0 ] ).toMatch( /[?&]confirmed=1$/ );
	expect( boxes ).toEqual( [] );
} );
